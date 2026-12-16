/* ==================================================================
   ROCK BOTTOM · rb-models.js
   The 42 Rock Bottom entities, sculpted with the game's own kit (MD.K, see models.js): blended round cones,
   ellipsoids and boxes, carved and painted, then polygonised into one skinned mesh per entity.
   Each builder caches its mesh under a key hashed from this whole file, so any change here re-sculpts them.
   Sources: Kane Pixels' Backrooms (the Green Light, the Growth), the A24 film (the Still Lifes), the Furniture Crab and the
   Backrooms wikidot (entity numbers in the comments).
   ================================================================== */
(function rbModels() {
  'use strict';
  const K = MD.K; if (!K) { console.warn('Rock Bottom: the sculpt kit is missing'); return; }
  const { Sculpt, V, shade, lerpV, human, face, hairCap, teeth, eyeball, hand, fp, groove, welt, rivets, buttons, surfRing, surfLine, rng, boxB, stitches, wear, arc } = K;
  const { clipBox } = K;
  const hs = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const VER = hs(rbModels.toString());
  const KEY = {}; const B = {};
  const PI = Math.PI;

  /* ---------------------------------------------------------------- shared pieces */
  // a flared skirt or coat hem hanging from the hips: stacked ovals widening as they fall, pleats pressed in
  function skirt(S, H, c, len, flare = 1.25, o = {}) {
    const k = H.k, n = 5; for (let i = 0; i <= n; i++) { const t = i / n; S.ell(V(0, H.hipY + 0.02 * k - t * len * k, (o.dz || 0) * k * t), [(0.15 + t * 0.05 * flare) * k * (o.w || 1), 0.05 * k, (0.115 + t * 0.04 * flare) * k], { b: 'hips', c, k: 0.05 * k, r: 0.8, mt: 'cloth' }); }
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const p = S.surf(V(0, H.hipY - len * k * 0.85, 0), V(Math.sin(a), 0, Math.cos(a)), 0.4); if (p) S.cap(p, p.clone().add(V(0, len * k * 0.5, 0)), 0.004 * k, 0.002 * k, { sub: true, b: 'hips', c: shade(c, 0.7), k: 0.004 * k }); }
  }
  // white polyester stuffing bursting out of a split seam (every Still Life is stuffed, not bled)
  function stuffing(S, c, dir, k = 1, b = 'torso', R = rng(5)) {
    const d = dir.clone().normalize();
    S.ell(c, [0.03 * k, 0.05 * k, 0.03 * k], { sub: true, b, c: 0x4a3a30, k: 0.01 * k });
    for (let i = 0; i < 9; i++) S.sph(c.clone().addScaledVector(d, (0.006 + R() * 0.018) * k).add(V((R() - 0.5) * 0.05 * k, (R() - 0.5) * 0.08 * k, (R() - 0.5) * 0.03 * k)), (0.011 + R() * 0.012) * k, { b, c: 0xf2efe8, n: 0.6, k: 0.012 * k, r: 0.95, mt: 'cloth', late: true });
  }
  // the mesher applies every add, then every cut, then the late adds: so take the head off with one cut above the neck
  // and give whatever sits on the stump late: true
  function behead(S, H, c) {
    const k = H.k; S.ops = S.ops.filter((o) => o.b !== 'head');
    const nt = H.hc.clone().sub(V(0, H.hr[1] * 0.78, 0.022 * k));
    S.box(nt.clone().add(V(0, 0.24 * k, 0)), [0.3 * k, 0.2 * k, 0.3 * k], { sub: true, b: 'torso', c, round: 0.01 * k, k: 0.012 * k });
    return nt;
  }
  // a Still Life: a person the Backrooms copied, slightly wrong (waxy skin, misplaced features, stuffing)
  function stillLife(S, o) {
    const H = human(S, o); const k = H.k;
    face(S, H, Object.assign({ skin: o.skin, eyeOff: o.eyeOff || [[0.004, 0.006], [-0.002, -0.004]], iris: o.iris || 0x4a3a2a, socket: shade(o.skin, 0.62), lids: true }, o.face || {}));
    if (o.hair != null) hairCap(S, H, o.hair, o.hairO || {});
    stuffing(S, H.tor(0.06 * k * (o.tearX || 1), H.torsoL * 0.95, 0.06 * k), V(0.4, 0.3, 1), k, 'torso', rng(o.seed || 3));
    return H;
  }
  // a hazmat suit: baggy, taped at the wrists and ankles, a hood with a big dark visor
  function hazmat(S, o) {
    const suitC = o.suit || 0xd4b02a; // Async's mustard-yellow hazmat suits, as in the film
    const H = human(S, Object.assign({ skin: 0x1a1a1a, shirt: suitC, pants: suitC, sleeve: suitC, longSleeve: true, forearm: suitC, shoes: 0x141414, sole: 0x0a0a0a, handC: 0x1c1c1c, chest: 1.15, belly: 1.12, n: 0.25, noNavel: true }, o));
    const k = H.k, hc = H.hc;
    ['armL', 'armR'].forEach((n) => { const fb = n === 'armL' ? 'foreL' : 'foreR'; welt(S, surfRing(S, lerpV(H.el[n], H.wr[n], 0.82), H.wr[n].clone().sub(H.el[n]), 0, PI * 2, 14, 0.004 * k, V(0, 0, 1), 0.1 * k), 0.012 * k, { b: fb, c: 0x2a2a2a, r: 0.5 }); });
    ['legL', 'legR'].forEach((n) => { const sb = n === 'legL' ? 'shinL' : 'shinR'; welt(S, surfRing(S, lerpV(H.kn[n], H.an[n], 0.78), H.kn[n].clone().sub(H.an[n]), 0, PI * 2, 14, 0.004 * k, V(0, 0, 1), 0.12 * k), 0.014 * k, { b: sb, c: 0x2a2a2a, r: 0.5 }); });
    // folds across the suit
    const R = rng(o.seed || 9); for (let i = 0; i < 14; i++) { const y = H.torsoL * (0.1 + R() * 0.8), x = (R() - 0.5) * 0.22 * k; const p = S.surf(H.tor(x, y, 0), V(x * 3, 0, 1), 0.3); if (p) S.cap(p, p.clone().add(V((R() - 0.5) * 0.08 * k, -0.02 * k, 0)), 0.008 * k, 0.006 * k, { b: 'torso', c: shade(suitC, 0.9), k: 0.01 * k }); }
    if (o.headless) { H.nt = behead(S, H, 0x151515); return H; }
    // the hood: a rounded dome over the head with a dark curved visor
    S.ell(hc.clone().add(V(0, 0.01 * k, -0.01 * k)), [0.15 * k, 0.17 * k, 0.15 * k], { b: 'head', c: suitC, k: 0.03 * k, r: 0.6, mt: 'cloth' });
    S.ell(hc.clone().add(V(0, 0.005 * k, 0.1 * k)), [0.105 * k, 0.12 * k, 0.065 * k], { b: 'head', c: 0x08090b, k: 0.01 * k, r: 0.08, mt: 'gloss', late: true });
    S.paint(0x6a8aa0, 'ell', [hc.clone().add(V(-0.04 * k, 0.04 * k, 0.15 * k)), [0.03 * k, 0.012 * k, 0.02 * k]], { r: 0.05 });
    // respirator canisters
    [-1, 1].forEach((s) => { const p = hc.clone().add(V(s * 0.07 * k, -0.11 * k, 0.11 * k)); S.cap(p, p.clone().add(V(s * 0.04 * k, -0.02 * k, 0.03 * k)), 0.028 * k, 0.026 * k, { b: 'head', c: 0x2a2a2a, k: 0.006 * k, r: 0.4 }); });
    S.paint(0x1a1a1a, 'cap', [hc.clone().add(V(-0.06 * k, -0.1 * k, 0.14 * k)), hc.clone().add(V(0.06 * k, -0.1 * k, 0.14 * k)), 0.012 * k, 0.012 * k]);
    S.faceAt = hc.clone().add(V(0, 0, 0.1 * k)); S.faceK = k * 1.1;
    return H;
  }
  // a hat on head bone b: a flat brim and a flat-topped crown, with an optional band
  function hatOn(S, top, o) {
    const { k, b = 'head', c = 0x141418, brim = 0.17, crown = 0.1, h = 0.07, band = null, pinch = false, tilt = 0 } = o;
    S.ell(top.clone().add(V(0, 0.004 * k, 0)), [brim * k, 0.011 * k, brim * 0.94 * k], { b, c, k: 0.004 * k, r: 0.75, mt: 'cloth', rot: [tilt, 0, 0], late: true });
    const cc = top.clone().add(V(0, h * 0.5 * k, 0));
    S.box(cc, [crown * k, h * 0.5 * k, crown * 0.92 * k], { b, c, round: 0.03 * k, k: 0.006 * k, r: 0.75, mt: 'cloth', late: true });
    if (pinch) [-1, 1].forEach((q) => S.ell(cc.clone().add(V(q * crown * 0.8 * k, h * 0.2 * k, crown * 0.55 * k)), [0.02 * k, 0.03 * k, 0.03 * k], { sub: true, b, c, k: 0.008 * k }));
    S.ell(cc.clone().add(V(0, h * 0.5 * k, 0)), [crown * 0.7 * k, 0.012 * k, crown * 0.6 * k], { sub: true, b, c: shade(c, 0.8), k: 0.006 * k }); // the dent in the top
    if (band) { const n = 48; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, col = Array.isArray(band) ? band[Math.floor(i / 3) % band.length] : band; S.paint(col, 'box', [top.clone().add(V(Math.sin(a) * crown * 1.0 * k, 0.024 * k, Math.cos(a) * crown * 0.92 * k)), [0.012 * k, 0.014 * k, 0.03 * k]], { rot: [0, a, 0] }); } }
  }
  // a glossy round eye with no lids, glowing a little
  const glowEye = (S, c, r, col, b, ei = 2) => { S.sph(c, r, { b, c: col, e: col, ei, r: 0.1, mt: 'gloss', late: true, k: 0.002 }); S.paint(0x050505, 'sph', [c.clone().add(V(0, 0, r * 0.8)), r * 0.42], { e: 0 }); };
  // a curved limb from a list of points with tapering radius
  const limb = (S, pts, r0, r1, o) => S.chain(pts, pts.map((_, i) => r0 + (r1 - r0) * (i / (pts.length - 1))), o);

  /* ================================================================ KANE PIXELS */

  // PIRATE CLARK · the towering Still Life of Clark in his Cap'n Clark furniture-commercial costume (Backrooms, A24 2026;
  // played by Robert Bobroczkyi). From film stills: a dark tricorn, a mustard-yellow laced tunic flaring into a skirt below
  // the belt, sea-green shirt sleeves, a wide black belt with a gold buckle, a purple sash knotted at the hip, dark brown
  // breeches, a peg leg; Clark's own face (short black beard) on a body stretched too tall and thin, eyes held wide.
  B.pirateclark = (key) => {
    const S = new Sculpt({ mat: { r: 0.6 } }); const skin = 0x5a3a28, tunic = 0xc9a63c, teal = 0x4c8a80, breeches = 0x3a2a1c, R = rng(71);
    const H = stillLife(S, { h: 2.45, skin, shirt: tunic, sleeve: teal, longSleeve: true, pants: breeches, shoes: 0x1c140e, belt: 0x141210, buckle: 0xc8a040, thin: 0.84, hunch: 0.12, armLen: 1.16, legLen: 1.06, head: [0.86, 1.12, 0.98], n: 0.2, seed: 71, eyeOff: [[0.002, 0.004], [-0.002, -0.003]], face: { eyeR: 1.04, iris: 0x2a1a10, sclera: 0xf2ece0, mouth: 'open', mouthW: 0.9, mouthH: 0.45, lips: 0x4a2a20 } });
    const k = H.k, hc = H.hc, up = H.tor(0, 1, 0).sub(H.tor(0, 0, 0)).normalize(), fwd = H.tor(0, 0, 1).sub(H.tor(0, 0, 0)).normalize();
    // short black beard and moustache
    const beard = { b: 'jaw', c: 0x141010, n: 0.5, k: 0.008 * k, r: 0.85, mt: 'hair' };
    S.ell(fp(H, 0, -0.085 * k, -0.012 * k), [0.04 * k, 0.03 * k, 0.026 * k], beard);
    [-1, 1].forEach((s) => S.cap(fp(H, s * 0.055 * k, -0.035 * k, -0.03 * k), fp(H, s * 0.025 * k, -0.09 * k, -0.012 * k), 0.012 * k, 0.014 * k, beard));
    S.cap(fp(H, -0.024 * k, -0.04 * k, 0.003 * k), fp(H, 0.024 * k, -0.04 * k, 0.003 * k), 0.006 * k, 0.006 * k, Object.assign({}, beard, { b: 'head' }));
    // tricorn: a dark felt brim turned up on three sides around a low crown
    const top = hc.clone().add(V(0, H.hr[1] * 0.78, -0.005 * k));
    S.set({ b: 'head', c: 0x15110d, k: 0.02 * k, r: 0.8, mt: 'cloth' });
    S.ell(top, [0.17 * k, 0.022 * k, 0.15 * k]);
    [[0, 0.13], [0.12, -0.07], [-0.12, -0.07]].forEach(([x, z]) => S.ell(top.clone().add(V(x * k, 0.045 * k, z * k)), [0.095 * k, 0.055 * k, 0.03 * k], { rot: [0.3, Math.atan2(x, z), 0], k: 0.028 * k }));
    S.ell(top.clone().add(V(0, 0.06 * k, 0)), [0.1 * k, 0.07 * k, 0.095 * k], { k: 0.03 * k });
    S.set({ mt: null });
    // laced front: eyelets down both sides of an opening, brown laces criss-crossing it
    const lace = 0x5a3a1c, eye = [];
    for (let i = 0; i < 7; i++) { const y = H.torsoL * (0.82 - i * 0.065); [-1, 1].forEach((s) => { const p = S.surf(H.tor(s * 0.022 * k, y, 0), fwd, 0.3); if (p) eye.push([i, s, p]); }); }
    groove(S, surfLine(S, H.tor(0, H.torsoL * 0.86, 0), H.tor(0, H.torsoL * 0.4, 0), fwd, 8), 0.004 * k, { b: 'torso', c: shade(tunic, 0.45) });
    for (let i = 0; i < 6; i++) { const a = eye.find((e) => e[0] === i && e[1] === -1), b = eye.find((e) => e[0] === i + 1 && e[1] === 1), c = eye.find((e) => e[0] === i && e[1] === 1), d = eye.find((e) => e[0] === i + 1 && e[1] === -1); [[a, b], [c, d]].forEach(([u, w]) => { if (u && w) S.cap(u[2], w[2], 0.0026 * k, 0.0026 * k, { b: 'torso', c: lace, k: 0.002 * k, r: 0.6, late: true }); }); }
    eye.forEach((e) => S.sph(e[2], 0.0045 * k, { b: 'torso', c: 0x2a1a0c, r: 0.4, late: true, k: 0.001 }));
    // the tunic flares into a skirt below the belt, to mid-thigh, split at the sides
    const hipY = H.hipY;
    skirt(S, H, tunic, 0.3, 1.4); // the tunic flares into a skirt to mid-thigh
    // purple sash: round the waist over the belt, knotted at his left hip with two tails hanging
    const sash = 0x55284a, wy = H.tor(0, H.torsoL * 0.06, 0).y;
    welt(S, surfRing(S, V(0, wy, 0), V(0, 1, 0), 0, PI * 2, 20, 0.006 * k, V(0, 0, 1), 0.3), 0.016 * k, { b: 'hips', c: sash, r: 0.75, mt: 'cloth', late: true });
    const knot = S.surf(V(0, wy, 0), V(1, 0, 0.35), 0.3); if (knot) { S.sph(knot.clone().add(V(0.01 * k, 0, 0)), 0.03 * k, { b: 'hips', c: sash, k: 0.01 * k, r: 0.75, mt: 'cloth', late: true }); [-0.02, 0.025].forEach((dz, i) => S.chain([knot.clone().add(V(0.015 * k, -0.02 * k, dz * k)), knot.clone().add(V(0.03 * k, -0.16 * k, (dz + 0.01) * k)), knot.clone().add(V(0.028 * k, -(0.3 + i * 0.06) * k, (dz + 0.02) * k))], [0.018 * k, 0.02 * k, 0.022 * k], { b: 'hips', c: shade(sash, 0.9 + i * 0.15), k: 0.01 * k, r: 0.75, mt: 'cloth', late: true })); }
    // the peg leg: his right shin is gone below the breeches; a turned wooden peg takes its place
    const kn = H.kn.legR, an = H.an.legR; S.ops = S.ops.filter((o) => o.b !== 'shinR');
    const pk = lerpV(kn, an, 0.05), floor = V(an.x, 0.0, an.z + 0.02 * k);
    S.cap(lerpV(H.hp ? H.hp.legR || kn : kn, kn, 0.6), pk, 0.062 * k, 0.07 * k, { b: 'legR', c: breeches, k: 0.02 * k, r: 0.8, mt: 'cloth' }); // breeches end, gathered
    S.cap(pk.clone().add(V(0, -0.02 * k, 0)), lerpV(pk, floor, 0.35), 0.046 * k, 0.03 * k, { b: 'shinR', c: 0x6a4a2a, k: 0.01 * k, r: 0.7, mt: 'leather' });
    S.cap(lerpV(pk, floor, 0.35), floor.clone().add(V(0, 0.02 * k, 0)), 0.028 * k, 0.02 * k, { b: 'shinR', c: 0x6a4a2a, k: 0.01 * k, r: 0.7, mt: 'leather' });
    S.cap(floor.clone().add(V(0, 0.022 * k, 0)), floor.clone().add(V(0, 0.004 * k, 0)), 0.024 * k, 0.024 * k, { b: 'shinR', c: 0x2a1c10, k: 0.004 * k, r: 0.5 }); // iron ferrule
    for (let i = 0; i < 3; i++) welt(S, surfRing(S, lerpV(pk, floor, 0.12 + i * 0.1), pk.clone().sub(floor), 0, PI * 2, 12, 0, V(0, 0, 1), 0.08), 0.004 * k, { b: 'shinR', c: 0x4a3018, k: 0.002 * k }); // turned rings
    // his other leg: pale stocking under the breeches, down into a buckled boot
    { const k2 = H.kn.legL, a2 = H.an.legL; S.cap(lerpV(k2, a2, 0.08), lerpV(k2, a2, 0.62), 0.05 * k, 0.04 * k, { b: 'shinL', c: 0xcfc6b0, k: 0.012 * k, r: 0.85, mt: 'cloth' }); S.cap(lerpV(k2, a2, 0.6), a2.clone().add(V(0, -0.02 * k, 0)), 0.046 * k, 0.04 * k, { b: 'shinL', c: 0x1c140e, k: 0.012 * k, r: 0.45, mt: 'leather' }); }
    wear(S, Array.from({ length: 24 }, () => S.surf(H.tor((R() - 0.5) * 0.3 * k, H.torsoL * R(), 0), V(R() - 0.5, 0, 1), 0.3)), R, shade(tunic, 0.75), 0.02 * k);
    return S.build(key);
  };

  // MARY KLINE STILL LIFE · the copy of Dr. Mary Kline found sitting motionless and silent in a copied Async interrogation
  // room at the end of Backrooms (A24 2026). Mary in the film: long dark brown hair parted in the middle, a pale grey
  // sleeveless top. The copy's face and hands are misshapen; it does not respond to anything.
  B.marykline = (key) => {
    const S = new Sculpt({ mat: { r: 0.55 } }); const skin = 0xe4c8b2, hair = 0x3a2418, top = 0xcfcac2, R = rng(12);
    const H = stillLife(S, { h: 1.68, skin, shirt: top, sleeve: skin, forearm: skin, pants: 0x4a4a4e, shoes: 0x2a2420, thin: 0.88, chest: 0.95, muscle: 0.8, fingers: 1.3, handK: 1.12, seed: 12, eyeOff: [[0.009, 0.016], [-0.006, -0.012]], face: { iris: 0x3a2a1a, mouthW: 0.8, eyeR: 0.9 } });
    const k = H.k, hc = H.hc;
    // misshapen: one cheek swollen and low, the jaw pushed off to one side, the brow sliding
    S.ell(fp(H, -0.05 * k, -0.045 * k, -0.02 * k), [0.03 * k, 0.034 * k, 0.026 * k], { b: 'head', c: skin, k: 0.025 * k });
    S.ell(fp(H, 0.022 * k, -0.095 * k, -0.03 * k), [0.03 * k, 0.022 * k, 0.026 * k], { b: 'jaw', c: skin, k: 0.022 * k });
    S.ell(fp(H, 0.04 * k, 0.02 * k, -0.01 * k), [0.022 * k, 0.012 * k, 0.03 * k], { sub: true, b: 'head', c: shade(skin, 0.75), k: 0.02 * k });
    // the strap top: a sleeveless neckline and thin straps
    [-1, 1].forEach((s) => S.cap(H.tor(s * 0.06 * k, H.torsoL * 0.9, 0.055 * k), H.tor(s * 0.075 * k, H.torsoL * 0.95, -0.06 * k), 0.012 * k, 0.012 * k, { b: 'torso', c: top, k: 0.01 * k, r: 0.85, mt: 'cloth' }));
    // long dark hair parted in the middle, hanging past the shoulders in loose, uneven locks
    hairCap(S, H, hair, { h: 0.95, front: false });
    groove(S, surfLine(S, hc.clone().add(V(0, H.hr[1] * 0.4, H.hr[2] * 0.6)), hc.clone().add(V(0, H.hr[1] * 0.5, -H.hr[2] * 0.4)), V(0, 1, 0), 6), 0.003 * k, { b: 'head', c: shade(hair, 0.5) });
    for (let i = 0; i < 34; i++) {
      const a = PI * (0.2 + 1.6 * (i / 33)), s = Math.sin(a) >= 0 ? 1 : -1, r0 = 1.02;
      const st = hc.clone().add(V(Math.sin(a) * H.hr[0] * r0, H.hr[1] * (0.2 + R() * 0.25), Math.cos(a) * H.hr[2] * r0 - 0.01 * k));
      const len = (0.26 + R() * 0.12) * k, out = V(Math.sin(a) * 0.02 * k, 0, Math.cos(a) * 0.02 * k - 0.01 * k);
      const m1 = st.clone().add(out).add(V(0, -H.hr[1] * 0.9, 0)), m2 = m1.clone().add(V(s * 0.012 * k * R(), -len * 0.5, (Math.cos(a) < -0.2 ? -0.04 : 0.02) * k)), end = m2.clone().add(V((R() - 0.5) * 0.02 * k, -len * 0.5, -0.01 * k));
      S.chain([st, m1, m2, end], [0.013 * k, 0.013 * k, 0.011 * k, 0.004 * k], { b: 'head', c: i % 4 ? hair : shade(hair, 1.3), k: 0.006 * k, n: 0.3, r: 0.6, mt: 'hair' });
    }
    return S.build(key);
  };

  // ASYNC HAZMAT STILL LIFE · stretched far past human height, the suit twisted around a body that is not there
  B.hazmat = (key) => {
    const S = new Sculpt({ mat: { r: 0.6 } });
    const H = hazmat(S, { h: 2.55, thin: 0.9, legLen: 1.22, armLen: 1.5, torsoLen: 1.3, hunch: 0.22, seed: 21 });
    const k = H.k;
    stuffing(S, H.tor(0.1 * k, H.torsoL * 0.4, 0.06 * k), V(1, 0, 0.5), k, 'torso');
    return S.build(key);
  };

  // a seated figure's lap and shins, for a human() built with noLegs and a short legLen (the hips at chair height)
  function seatedLegs(S, H, c, shoe, o = {}) {
    const k = H.k, y = H.hipY - 0.02 * k, kz = (o.kneeZ || 0.42) * k;
    [-1, 1].forEach((s) => {
      const hp = V(s * 0.085 * k, y, 0), kn = V(s * 0.1 * k, y + 0.01 * k, kz), an = V(s * 0.1 * k, 0.09 * k, kz + 0.03 * k);
      S.cap(hp, kn, 0.082 * k, 0.062 * k, { b: 'hips', c, k: 0.03 * k, r: 0.8, mt: 'cloth' });
      if (o.noShins) return;
      S.cap(kn, an, 0.056 * k, 0.042 * k, { b: 'hips', c, k: 0.02 * k, r: 0.8, mt: 'cloth' });
      S.box(V(s * 0.1 * k, 0.04 * k, kz + 0.08 * k), [0.045 * k, 0.04 * k, 0.11 * k], { b: 'hips', c: shoe, round: 0.03 * k, k: 0.02 * k, r: 0.4, mt: 'leather' });
    });
  }

  // ARCHIBALD LELAND SUTTER · the Still Life fused to a wheelchair and a lamp, found by Async (Backrooms, A24 2026).
  // From film stills: slick black hair, glasses on an uneven, lopsided face; a drab olive suit jacket, white shirt and
  // black tie; a standing lamp with a fringed red shade rising out of the chair behind him and hanging over his head.
  B.cameraman = (key) => {
    const S = new Sculpt({ mat: { r: 0.6 } }); const skin = 0xc49a7c, suit = 0x4a4630, R = rng(31);
    const H = stillLife(S, { h: 1.78, skin, shirt: suit, longSleeve: true, pants: suit, shoes: 0x141010, legLen: 0.52, noLegs: true, hunch: 0.16, thin: 0.95, head: [0.9, 1.12, 1.0], hair: 0x0e0c0c, hairO: { h: 1.0 }, seed: 31, eyeOff: [[0.012, 0.02], [-0.008, -0.01]], face: { iris: 0x2a1a10, mouthW: 1.15, mouthH: 0.3, nose: 1.25 } });
    const k = H.k, hc = H.hc, fwd = H.tor(0, 0, 1).sub(H.tor(0, 0, 0)).normalize();
    // lopsided: one cheek dragged down, the jaw wide and skewed
    S.ell(fp(H, 0.045 * k, -0.05 * k, -0.02 * k), [0.03 * k, 0.04 * k, 0.026 * k], { b: 'head', c: skin, k: 0.025 * k });
    S.ell(fp(H, -0.02 * k, -0.1 * k, -0.035 * k), [0.05 * k, 0.025 * k, 0.03 * k], { b: 'jaw', c: skin, k: 0.025 * k });
    // glasses: thin dark rims and a bridge, sitting crooked
    [-1, 1].forEach((s) => { const c = fp(H, s * 0.034 * k, (0.012 + s * 0.004) * k, 0.012 * k), n = 14, pts = []; for (let i = 0; i <= n; i++) { const a = (i / n) * PI * 2; pts.push(c.clone().add(V(Math.cos(a) * 0.024 * k, Math.sin(a) * 0.018 * k, 0))); } welt(S, pts, 0.0028 * k, { b: 'head', c: 0x1a1612, r: 0.3, late: true }); S.cap(c.clone().add(V(s * 0.024 * k, 0, 0)), c.clone().add(V(s * 0.05 * k, 0.004 * k, -0.08 * k)), 0.0025 * k, 0.0025 * k, { b: 'head', c: 0x1a1612, late: true }); });
    S.cap(fp(H, -0.01 * k, 0.012 * k, 0.014 * k), fp(H, 0.01 * k, 0.016 * k, 0.014 * k), 0.0025 * k, 0.0025 * k, { b: 'head', c: 0x1a1612, late: true });
    // white shirt collar and a black tie down the front, lapels either side
    const tieTop = S.surf(H.tor(0, H.torsoL * 0.9, 0), fwd, 0.3) || H.tor(0, H.torsoL * 0.9, 0.1 * k);
    S.ell(H.tor(0, H.torsoL * 0.78, 0.06 * k), [0.05 * k, 0.1 * k, 0.04 * k], { b: 'torso', c: 0xe8e4da, k: 0.01 * k, r: 0.8, mt: 'cloth', late: true, clip: clipBox(H.tor(0, H.torsoL * 0.78, 0.09 * k), [0.05 * k, 0.11 * k, 0.05 * k]) });
    S.chain([tieTop, S.surf(H.tor(0, H.torsoL * 0.6, 0), fwd, 0.3) || tieTop, S.surf(H.tor(0, H.torsoL * 0.36, 0), fwd, 0.3) || tieTop].map((p) => p.clone().add(fwd.clone().multiplyScalar(0.008 * k))), [0.012 * k, 0.018 * k, 0.02 * k], { b: 'torso', c: 0x0c0c0e, k: 0.004 * k, r: 0.5, late: true });
    [-1, 1].forEach((s) => welt(S, surfLine(S, H.tor(s * 0.05 * k, H.torsoL * 0.9, 0), H.tor(s * 0.035 * k, H.torsoL * 0.42, 0), fwd, 6, 0.004 * k), 0.012 * k, { b: 'torso', c: shade(suit, 0.8), r: 0.8, mt: 'cloth' }));
    seatedLegs(S, H, suit, 0x141010, { kneeZ: 0.38, noShins: true }); // the legs end in the chair: the seat has grown over them
    // the wheelchair: seat, back, two big wheels with push rims, footplate, front casters
    const mtl = { b: 'hips', c: 0x8a8c90, r: 0.25, mt: 'metal', k: 0.004 * k }, seatY = H.hipY - 0.1 * k;
    S.box(V(0, seatY, 0.14 * k), [0.24 * k, 0.03 * k, 0.24 * k], { b: 'hips', c: 0x1c1a1a, round: 0.02 * k, r: 0.5, mt: 'leather', k: 0.03 * k }); // seat, flowing into his lap
    S.box(V(0, seatY + 0.28 * k, -0.15 * k), [0.23 * k, 0.24 * k, 0.02 * k], { b: 'hips', c: 0x1c1a1a, round: 0.015 * k, r: 0.5, mt: 'leather', k: 0.01 * k });
    [-1, 1].forEach((s) => {
      const wc = V(s * 0.3 * k, 0.3 * k, 0.04 * k), n = 28, ring = [], rim = [];
      for (let i = 0; i <= n; i++) { const a = (i / n) * PI * 2; ring.push(wc.clone().add(V(0, Math.cos(a) * 0.29 * k, Math.sin(a) * 0.29 * k))); rim.push(wc.clone().add(V(s * 0.03 * k, Math.cos(a) * 0.25 * k, Math.sin(a) * 0.25 * k))); }
      welt(S, ring, 0.018 * k, { b: 'hips', c: 0x161616, r: 0.6 }); welt(S, rim, 0.007 * k, Object.assign({}, mtl));
      for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; S.cap(wc, wc.clone().add(V(0, Math.cos(a) * 0.28 * k, Math.sin(a) * 0.28 * k)), 0.003 * k, 0.003 * k, mtl); }
      S.sph(wc, 0.03 * k, mtl);
      S.cap(V(s * 0.24 * k, seatY, -0.12 * k), V(s * 0.24 * k, seatY + 0.55 * k, -0.17 * k), 0.012 * k, 0.012 * k, mtl); // back post + handle
      S.cap(V(s * 0.24 * k, seatY + 0.55 * k, -0.17 * k), V(s * 0.24 * k, seatY + 0.56 * k, -0.28 * k), 0.016 * k, 0.016 * k, { b: 'hips', c: 0x141414, k: 0.004 * k });
      S.cap(V(s * 0.24 * k, seatY, 0.36 * k), V(s * 0.2 * k, 0.12 * k, 0.5 * k), 0.011 * k, 0.011 * k, mtl); // front leg down to the footplate
      S.cap(V(s * 0.24 * k, seatY + 0.2 * k, -0.12 * k), V(s * 0.24 * k, seatY + 0.2 * k, 0.3 * k), 0.011 * k, 0.011 * k, mtl); // armrest
      S.cap(V(s * 0.22 * k, 0.12 * k, 0.4 * k), V(s * 0.22 * k, 0.05 * k, 0.42 * k), 0.008 * k, 0.008 * k, mtl);
      S.cap(V(s * 0.22 * k, 0.05 * k, 0.39 * k), V(s * 0.22 * k, 0.05 * k, 0.45 * k), 0.05 * k, 0.05 * k, { b: 'hips', c: 0x161616, k: 0.004 * k }); // caster
    });
    S.box(V(0, 0.12 * k, 0.52 * k), [0.2 * k, 0.012 * k, 0.07 * k], Object.assign({}, mtl, { round: 0.006 * k }));
    // the lamp: a brass pole grown out of the chair back, a red bell shade with a long fringe hanging over his head
    const pole0 = V(0.06 * k, seatY + 0.3 * k, -0.18 * k), pole1 = V(0.04 * k, hc.y + 0.32 * k, -0.12 * k), sc = V(0.02 * k, hc.y + 0.3 * k, 0.02 * k);
    S.cap(pole0, pole1, 0.014 * k, 0.012 * k, { b: 'hips', c: 0x8a6a30, r: 0.3, mt: 'metal', k: 0.006 * k });
    S.cap(pole1, sc.clone().add(V(0, 0.08 * k, 0)), 0.01 * k, 0.01 * k, { b: 'hips', c: 0x8a6a30, r: 0.3, mt: 'metal', k: 0.006 * k });
    S.cap(sc.clone().add(V(0, 0.08 * k, 0)), sc.clone().add(V(0, -0.02 * k, 0)), 0.06 * k, 0.15 * k, { b: 'hips', c: 0x8a1418, k: 0.03 * k, r: 0.8, mt: 'cloth' });
    S.cap(sc.clone().add(V(0, 0.06 * k, 0)), sc.clone().add(V(0, -0.04 * k, 0)), 0.05 * k, 0.13 * k, { sub: true, b: 'hips', c: 0xffd890, k: 0.02 * k });
    S.sph(sc.clone().add(V(0, 0.0, 0)), 0.035 * k, { b: 'hips', c: 0xfff0c0, e: 0xffd890, ei: 3, late: true });
    for (let i = 0; i < 40; i++) { const a = (i / 40) * PI * 2, p = sc.clone().add(V(Math.cos(a) * 0.145 * k, -0.025 * k, Math.sin(a) * 0.145 * k)); S.cap(p, p.clone().add(V(Math.cos(a) * 0.01 * k, -(0.08 + R() * 0.03) * k, Math.sin(a) * 0.01 * k)), 0.006 * k, 0.003 * k, { b: 'hips', c: i % 3 ? 0x7a1016 : 0xa02a20, k: 0.002 * k, r: 0.8, mt: 'hair' }); }
    S.faceAt = hc; S.faceK = k;
    return S.build(key);
  };

  // BEARDED STILL LIFE · the copy of a heavy, grey-bearded man found motionless at a dinner table (Backrooms, A24 2026).
  // From film stills: thick grey-white beard, short grey hair, a light blue work shirt over a big frame, a weathered
  // face with too many eyes; cut open he is white and foamy inside. He comes with his table, plate and chair.
  B.hazmatheadless = (key) => {
    const S = new Sculpt({ mat: { r: 0.6 } }); const skin = 0xd29a80, shirt = 0x8aa4bc, grey = 0xb8b4ac, R = rng(22);
    const H = stillLife(S, { h: 1.84, skin, shirt, longSleeve: true, pants: 0x3a3a40, shoes: 0x2a1e16, legLen: 0.54, noLegs: true, chest: 1.18, belly: 1.4, chestD: 1.15, thin: 1.25, shoulderW: 1.1, head: [0.98, 1.05, 1.02], hair: grey, hairO: { h: 1.0 }, seed: 22, eyeOff: [[0.004, 0.006], [-0.004, -0.004]], face: { iris: 0x3a4a5a, eyeR: 0.9, nose: 1.3, mouthW: 0.9 } });
    const k = H.k, hc = H.hc, fwd = H.tor(0, 0, 1).sub(H.tor(0, 0, 0)).normalize();
    // two more pairs of eyes, one above the brow and one down in the cheeks, all looking at you
    [[0.058, 0.03], [-0.022, 0.026]].forEach(([y, x]) => [-1, 1].forEach((s) => { const p = fp(H, s * x * 2 * k, y * k, -0.006 * k); S.ell(p, [0.019 * k, 0.012 * k, 0.016 * k], { sub: true, b: 'head', c: shade(skin, 0.5), k: 0.004 * k }); eyeball(S, p.clone().add(V(0, 0, -0.001 * k)), 0.0105 * k, { b: 'head', iris: 0x3a4a5a, dir: V(0, 0, 1) }); }));
    // a thick grey-white beard from the cheeks down over the chest, a moustache over the mouth
    const bd = { b: 'jaw', c: 0xd8d4cc, n: 0.55, r: 0.9, mt: 'hair' };
    S.ell(fp(H, 0, -0.11 * k, 0.0), [0.085 * k, 0.095 * k, 0.065 * k], Object.assign({ k: 0.03 * k }, bd));
    S.ell(fp(H, 0, -0.19 * k, 0.0), [0.065 * k, 0.06 * k, 0.05 * k], Object.assign({ k: 0.03 * k }, bd));
    [-1, 1].forEach((s) => S.cap(fp(H, s * 0.07 * k, -0.01 * k, -0.03 * k), fp(H, s * 0.055 * k, -0.11 * k, -0.005 * k), 0.028 * k, 0.04 * k, Object.assign({ k: 0.02 * k }, bd)));
    S.cap(fp(H, -0.032 * k, -0.045 * k, 0.004 * k), fp(H, 0.032 * k, -0.045 * k, 0.004 * k), 0.01 * k, 0.01 * k, Object.assign({}, bd, { b: 'head', c: grey, k: 0.008 * k }));
    for (let i = 0; i < 30; i++) { const p = fp(H, (R() - 0.5) * 0.12 * k, (-0.04 - R() * 0.12) * k, 0.01 * k); S.paint(i % 2 ? 0xeeeae2 : 0x9a968e, 'cap', [p.clone().add(V(0, 0, 0.03 * k)), p.clone().add(V((R() - 0.5) * 0.01 * k, -0.04 * k, 0.03 * k)), 0.004 * k, 0.003 * k]); } // streaks
    // shirt: open collar, button placket, a chest pocket; rolled-up cuffs
    groove(S, surfLine(S, H.tor(0, H.torsoL * 0.82, 0), H.tor(0, H.torsoL * 0.1, 0), fwd, 8), 0.003 * k, { b: 'torso', c: shade(shirt, 0.7) });
    buttons(S, [0.7, 0.52, 0.34, 0.16].map((y) => S.surf(H.tor(0.008 * k, H.torsoL * y, 0), fwd, 0.3)), 0.007 * k, { b: 'torso', c: 0xe8e8e0 });
    { const p = S.surf(H.tor(-0.07 * k, H.torsoL * 0.66, 0), V(-0.2, 0, 1), 0.3); if (p) S.box(p, [0.04 * k, 0.045 * k, 0.006 * k], { b: 'torso', c: shade(shirt, 0.95), round: 0.004 * k, k: 0.004 * k, late: true }); }
    // the foam: where the shirt is torn at the side he is white and foamy inside
    for (let i = 0; i < 16; i++) { const p = S.surf(H.tor(0.13 * k, H.torsoL * (0.3 + R() * 0.25), 0.02 * k), V(1, 0, 0.3), 0.3); if (p) S.sph(p, (0.012 + R() * 0.012) * k, { b: 'torso', c: 0xf4f2ea, n: 0.5, k: 0.008 * k, r: 0.95, late: true }); }
    seatedLegs(S, H, 0x3a3a40, 0x2a1e16, { kneeZ: 0.44 });
    // his chair and the dinner table in front of him: a cloth, a plate, a fork
    const wood = 0x5a3a22, seatY = H.hipY - 0.1 * k;
    S.box(V(0, seatY, 0.1 * k), [0.24 * k, 0.025 * k, 0.24 * k], { b: 'hips', c: wood, round: 0.01 * k, k: 0.004 * k, r: 0.6 });
    S.box(V(0, seatY + 0.35 * k, -0.17 * k), [0.22 * k, 0.32 * k, 0.02 * k], { b: 'hips', c: wood, round: 0.01 * k, k: 0.004 * k, r: 0.6 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => S.cap(V(x * 0.21 * k, seatY, (0.1 + z * 0.21) * k), V(x * 0.21 * k, 0, (0.1 + z * 0.21) * k), 0.016 * k, 0.014 * k, { b: 'hips', c: wood, k: 0.004 * k }));
    const tY = 0.76 * k, tZ = 0.62 * k;
    S.box(V(0, tY, tZ), [0.5 * k, 0.025 * k, 0.32 * k], { b: 'hips', c: 0xe8e2d2, round: 0.01 * k, k: 0.004 * k, r: 0.85, mt: 'cloth' });
    S.box(V(0, tY - 0.06 * k, tZ), [0.51 * k, 0.05 * k, 0.33 * k], { b: 'hips', c: 0xe0d8c6, round: 0.02 * k, k: 0.01 * k, r: 0.85, mt: 'cloth' }); // the cloth's drop
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => S.box(V(x * 0.44 * k, tY * 0.45, tZ + z * 0.26 * k), [0.025 * k, tY * 0.45, 0.025 * k], { b: 'hips', c: wood, round: 0.006 * k, k: 0.004 * k }));
    S.cap(V(0, tY + 0.028 * k, tZ - 0.12 * k), V(0, tY + 0.034 * k, tZ - 0.12 * k), 0.11 * k, 0.11 * k, { b: 'hips', c: 0xf4f4f0, r: 0.15, mt: 'gloss', k: 0.002 * k, late: true });
    S.ell(V(0.01 * k, tY + 0.045 * k, tZ - 0.12 * k), [0.05 * k, 0.015 * k, 0.04 * k], { b: 'hips', c: 0x8a5a3a, n: 0.4, k: 0.01 * k, late: true }); // something on the plate
    S.box(V(0.14 * k, tY + 0.03 * k, tZ - 0.12 * k), [0.008 * k, 0.003 * k, 0.08 * k], { b: 'hips', c: 0xb8bcc0, r: 0.2, mt: 'metal', late: true });
    // one lid bone per pair of eyes (low, main, high), hinged at the top of the eyes; the art pass hangs the lids on them
    [1.2674, 1.3215, 1.3831].forEach((y, i) => S.bone('lid' + i, 'head', 0, y, 0.12));
    S.faceAt = hc; S.faceK = k;
    const g = S.build(key), lids = [0, 1, 2].map((i) => S.B['lid' + i]);
    // open (0 shut .. 1 open) for the low, main and high pair
    g.userData.lids = (a, b = a, c = a) => [a, b, c].forEach((v, i) => { if (lids[i]) lids[i].scale.y = 1 - 0.72 * U.clamp(v, 0, 1); });
    g.userData.anim = () => g.userData.lids(1); // portraits, the lineup and the jumpscare see all six open
    g.userData.lids(1);
    return g;
  };

  // FURNITURE CRAB · a plain oak table at rest. Each square leg folds at a concealed knee.
  B.furniturecrab = (key) => {
    const S = new Sculpt({ mat: { r: 0.62 }, smooth: 0.15 });
    const height = 0.56, half = 0.27;
    S.bone('torso', 'root', 0, height, 0);
    S.set({ b: 'torso', c: 0xb77b47, k: 0.002, r: 0.61 });
    S.box(V(0, 0.6, 0), [0.31, 0.018, 0.24], { round: 0.005 });
    for (const s of [-1, 1]) {
      S.box(V(0, 0.553, s * 0.182), [0.244, 0.03, 0.009], { round: 0.002, c: 0x956037 });
      S.box(V(s * 0.249, 0.553, 0), [0.009, 0.03, 0.18], { round: 0.002, c: 0x956037 });
    }
    for (let i = 0; i < 4; i++) {
      const x = i % 2 ? 0.25 : -0.25, z = i < 2 ? -0.183 : 0.183;
      const up = 'leg' + i, lo = 'shin' + i;
      S.bone(up, 'torso', x, half * 2, z);
      S.bone(lo, up, x, half, z);
      S.box(V(x, 0.425, z), [0.023, 0.157, 0.023], { b: up, round: 0.003, c: 0xa66d3e });
      S.box(V(x, 0.136, z), [0.023, 0.136, 0.023], { b: lo, round: 0.003, c: 0xa66d3e });
    }
    S.faceAt = V(0, 0.55, 0.2); S.faceK = 0.7;
    const g = S.build(key), bones = S.B;
    // Alternate diagonal pairs. Lower the torso by the planted legs' shortening
    // so their feet stay on the floor while the other two lift.
    g.userData.anim = (t, amount = 1) => {
      amount = Math.min(1, amount);
      const phase = t * 8, swing = Math.sin(phase) * 0.19 * amount;
      const lift = Math.cos(phase) * amount;
      bones.torso.position.y = height - 2 * half * (1 - Math.cos(swing)) + 0.023 * Math.abs(Math.sin(swing));
      for (let i = 0; i < 4; i++) {
        const pair = i === 0 || i === 3 ? 1 : -1;
        const bend = Math.max(0, pair * lift) * 0.52;
        bones['leg' + i].rotation.x = pair * swing + bend;
        bones['shin' + i].rotation.x = -2 * bend;
      }
    };
    return g;
  };

  // THE GREEN LIGHT · glowing green cracks that open in walls and floors; motes of light rise out of them
  B.greenlight = (key) => {
    const S = new Sculpt({ mat: { r: 0.6 } }); const R = rng(88);
    S.bone('torso', 'root', 0, 1.2, 0);
    S.set({ b: 'torso', c: 0x0a1a0c, k: 0.006, r: 0.9 });
    // a slab of broken wall the crack runs through
    S.box(V(0, 1.2, -0.05), [0.75, 1.15, 0.05], { round: 0.02, c: 0xb8a860, n: 0.4, r: 0.95 });
    const crack = (x0, y0, n, dx) => { let p = V(x0, y0, 0); const pts = [p]; for (let i = 0; i < n; i++) { p = p.clone().add(V(dx * (0.4 + R()) * 0.12 + (R() - 0.5) * 0.12, -(0.1 + R() * 0.1), 0)); pts.push(p); } return pts; };
    const lines = [crack(0, 2.3, 18, 0), crack(0.05, 1.8, 6, 1), crack(-0.05, 1.4, 7, -1), crack(0.1, 1.0, 5, 1), crack(-0.08, 0.7, 4, -1)];
    lines.forEach((pts, j) => { pts.forEach((p, i) => { if (i) { S.cap(pts[i - 1], p, 0.035 - j * 0.004, 0.03 - j * 0.004, { sub: true, c: 0x0a2a0a, k: 0.004 }); S.cap(pts[i - 1].clone().add(V(0, 0, -0.02)), p.clone().add(V(0, 0, -0.02)), 0.014, 0.012, { c: 0x7aff6a, e: 0x5aff4a, ei: 5, k: 0.003, late: true }); } }); });
    for (let i = 0; i < 26; i++) { const l = lines[i % lines.length], p = l[Math.floor(R() * l.length)]; S.sph(p.clone().add(V((R() - 0.5) * 0.25, R() * 0.4, 0.06 + R() * 0.25)), 0.008 + R() * 0.012, { c: 0xaaff9a, e: 0x8aff7a, ei: 6, k: 0.001, late: true }); }
    S.faceAt = V(0, 1.4, 0.05); S.faceK = 1.6;
    return S.build(key);
  };

  // THE GROWTH · a nest of black mould and red-veined tendrils that swallows rooms whole
  B.growth = (key) => {
    const S = new Sculpt({ mat: { r: 0.7 } }); const R = rng(99), black = 0x120808, red = 0x8a0a0a;
    S.bone('torso', 'root', 0, 0.6, 0); S.bone('head', 'torso', 0, 1.1, 0.2);
    S.set({ b: 'torso', c: black, k: 0.08, n: 0.8, r: 0.5 });
    S.ell(V(0, 0.45, 0), [0.75, 0.5, 0.6]); S.ell(V(0.2, 0.9, 0.1), [0.45, 0.45, 0.4]); S.ell(V(-0.3, 0.75, 0.2), [0.35, 0.35, 0.3]); S.ell(V(0.05, 1.25, 0.15), [0.25, 0.28, 0.22], { b: 'head' });
    for (let i = 0; i < 16; i++) { const a = R() * PI * 2, h = 0.2 + R() * 1.1; const base = V(Math.cos(a) * 0.45, h, Math.sin(a) * 0.38); const pts = [base]; let p = base; for (let j = 0; j < 5; j++) { p = p.clone().add(V(Math.cos(a) * (0.12 + R() * 0.06), (R() - 0.3) * 0.16, Math.sin(a) * (0.12 + R() * 0.06))); pts.push(p); } limb(S, pts, 0.05, 0.008, { b: i % 3 ? 'torso' : 'head', c: black, k: 0.03, n: 0.5 }); }
    for (let i = 0; i < 60; i++) { const p = S.surf(V(0, 0.7, 0.1), V(R() - 0.5, R() - 0.3, R() - 0.4), 1.2); if (p) S.paint(i % 4 ? red : 0xff3a2a, 'cap', [p, p.clone().add(V((R() - 0.5) * 0.12, (R() - 0.5) * 0.12, (R() - 0.5) * 0.12)), 0.006, 0.003], { e: i % 4 ? 0x3a0000 : 0xff2010, ei: i % 4 ? 1 : 3 }); }
    for (let i = 0; i < 12; i++) { const p = S.surf(V(0, 0.8, 0.1), V(R() - 0.5, R() - 0.2, R() * 0.6 + 0.2), 1.2); if (p) S.sph(p, 0.03 + R() * 0.03, { c: 0x3a0606, e: 0x6a0808, ei: 2, k: 0.02, r: 0.2, mt: 'gloss' }); } // swollen pods
    S.faceAt = V(0, 0.9, 0.5); S.faceK = 1.4;
    return S.build(key);
  };

  // RED-HEADED STILL LIFE · from Backrooms (A24 2026; credited "Red-Headed Woman", Rhiannon Roberts), found in a dark room
  // with a lit Christmas tree. From film stills: straight red hair to the shoulders with a fringe, a maroon blazer with
  // padded shoulders and lapels over dark tights; a pale face whose lower half is rows of teeth stacked one above another.
  B.redhead = (key) => {
    const S = new Sculpt({ mat: { r: 0.55 } }); const skin = 0xead6c8, hair = 0x74261a, coat = 0x5a1a1e, R = rng(51);
    const H = stillLife(S, { h: 1.72, skin, shirt: coat, longSleeve: true, pants: 0x231c20, shoes: 0x120e0e, thin: 0.9, shoulderW: 1.12, seed: 51, eyeOff: [[0.002, 0.004], [-0.002, 0.002]], face: { iris: 0x2a2018, eyeR: 0.85, mouth: false, nose: 0.7, cheeks: false } });
    const k = H.k, hc = H.hc, fwd = H.tor(0, 0, 1).sub(H.tor(0, 0, 0)).normalize();
    // the face: from the nose down, four rows of teeth stacked like mouths on top of mouths
    for (let r = 0; r < 4; r++) {
      const y = -0.026 - r * 0.026, w = 0.03 + (r === 1 || r === 2 ? 0.006 : 0);
      S.ell(fp(H, 0, y * k, -0.002 * k), [w * k, 0.0055 * k, 0.02 * k], { sub: true, b: r > 1 ? 'jaw' : 'head', c: 0x2a0a0a, k: 0.003 * k });
      teeth(S, arc(V(0, 0, 0), w * 0.92 * k, 0.001, PI * 0.95, PI * 0.05, 9).map((p) => fp(H, p.x, (y + 0.006) * k, -0.006 * k)), [0.008 * k, 0.0095 * k, 0.007 * k], 0.0028 * k, { b: r > 1 ? 'jaw' : 'head', dir: V(0, -1, 0.15), c: 0xe2dcc8 });
      teeth(S, arc(V(0, 0, 0), w * 0.9 * k, 0.001, PI * 0.92, PI * 0.08, 8).map((p) => fp(H, p.x, (y - 0.006) * k, -0.006 * k)), [0.007 * k, 0.008 * k], 0.0026 * k, { b: r > 1 ? 'jaw' : 'head', dir: V(0, 1, 0.15), c: 0xd8d0b8 });
    }
    // straight red hair to the shoulders, a blunt fringe across the brow
    hairCap(S, H, hair, { h: 1.0, front: false });
    S.ell(fp(H, 0, 0.07 * k, -0.006 * k), [0.072 * k, 0.026 * k, 0.03 * k], { b: 'head', c: hair, k: 0.01 * k, n: 0.3, r: 0.6, mt: 'hair' }); // fringe
    for (let i = 0; i < 30; i++) {
      const a = PI * (0.3 + 1.4 * (i / 29)), st = hc.clone().add(V(Math.sin(a) * H.hr[0] * 1.03, H.hr[1] * 0.3, Math.cos(a) * H.hr[2] * 1.03 - 0.008 * k));
      const end = st.clone().add(V(Math.sin(a) * 0.035 * k, -(0.24 + R() * 0.03) * k, Math.cos(a) * 0.03 * k - 0.02 * k));
      S.chain([st, lerpV(st, end, 0.5).add(V(Math.sin(a) * 0.015 * k, 0, Math.cos(a) * 0.01 * k)), end], [0.016 * k, 0.015 * k, 0.008 * k], { b: 'head', c: i % 5 ? hair : shade(hair, 1.25), k: 0.007 * k, n: 0.3, r: 0.6, mt: 'hair' });
    }
    // the blazer: padded shoulders, notched lapels, two rows of buttons, hem to the upper thigh
    [-1, 1].forEach((s) => S.ell(H.tor(s * 0.17 * k, H.torsoL * 0.88, -0.005 * k), [0.06 * k, 0.03 * k, 0.06 * k], { b: 'torso', c: coat, k: 0.025 * k, r: 0.8, mt: 'cloth' }));
    [-1, 1].forEach((s) => { const pts = surfLine(S, H.tor(s * 0.045 * k, H.torsoL * 0.9, 0), H.tor(s * 0.015 * k, H.torsoL * 0.5, 0), fwd, 6, 0.004 * k); welt(S, pts, 0.008 * k, { b: 'torso', c: shade(coat, 0.85), r: 0.8, mt: 'cloth' }); });
    [-1, 1].forEach((s) => buttons(S, [0.5, 0.38, 0.26].map((y) => S.surf(H.tor(s * 0.045 * k, H.torsoL * y, 0), fwd, 0.3)), 0.008 * k, { b: 'torso', c: 0x2a1410 }));
    skirt(S, H, coat, 0.2, 0.9);
    return S.build(key);
  };

  /* ================================================================ WIKIDOT */

  // TRANSPORTERS (Entity 13) · a floating black coat and pork-pie hat, one eye under the brim, arms far too long
  B.transporter = (key) => {
    // Entity 13: a light-swallowing black silhouette hovering 1.5 m up, no legs, one big black eye, arms ~3 m long
    // with extra joints and spindly fingers, a long fraying coat and a pork-pie hat with a yellow-and-black check band
    const S = new Sculpt({ mat: { r: 0.85 } }); const coat = 0x0b0b0e, skin = 0x050506, R = rng(13);
    const H = human(S, { h: 2.0, skin, shirt: coat, pants: coat, sleeve: coat, longSleeve: true, forearm: coat, lift: 0.35, armLen: 1.75, thin: 0.8, legLen: 0.7, collar: true, collarC: 0x121216, handC: skin, fingers: 1.6, n: 0.15, plain: true, barefoot: true });
    const k = H.k, hc = H.hc, hipY = H.hipY;
    // the coat: from the chest it falls past where legs would be, wider at the bottom, the hem torn into strips
    const hemY = 0.3 * k;
    S.cap(V(0, hipY + 0.25 * k, 0), V(0, hipY, -0.01 * k), 0.17 * k, 0.17 * k, { b: 'hips', c: coat, k: 0.04 * k, mt: 'cloth' });
    S.cap(V(0, hipY, -0.01 * k), V(0, hemY + 0.06 * k, -0.04 * k), 0.17 * k, 0.24 * k, { b: 'hips', c: coat, k: 0.05 * k, mt: 'cloth' });
    for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2, rr = 0.23 * k, b0 = V(Math.sin(a) * rr, hemY + 0.08 * k, Math.cos(a) * rr * 0.85 - 0.04 * k), len = (0.1 + R() * 0.2) * k; limb(S, [b0, b0.clone().add(V(Math.sin(a) * 0.02 * k, -len * 0.55, Math.cos(a) * 0.02 * k)), b0.clone().add(V(Math.sin(a) * 0.035 * k + (R() - 0.5) * 0.03 * k, -len, Math.cos(a) * 0.03 * k))], 0.034 * k, 0.003 * k, { b: 'hips', c: coat, k: 0.012 * k, mt: 'cloth' }); }
    // lapels down the front
    [-1, 1].forEach((q) => S.cap(H.tor(q * 0.03 * k, H.torsoL * 0.95, 0.1 * k), V(q * 0.06 * k, hipY - 0.05 * k, 0.17 * k), 0.012 * k, 0.008 * k, { b: 'torso', c: 0x16161c, k: 0.006 * k, mt: 'cloth', late: true }));
    // extra elbow joints on the overlong arms
    ['armL', 'armR'].forEach((n) => { const fb = n === 'armL' ? 'foreL' : 'foreR'; [0.33, 0.66].forEach((t) => S.sph(lerpV(H.el[n], H.wr[n], t), 0.026 * k, { b: fb, c: skin, k: 0.008 * k })); });
    // the head: smooth and black, one large glossy black eye with a dim red rim so it reads in the dark
    S.ell(hc, [0.085 * k, 0.11 * k, 0.09 * k], { b: 'head', c: skin, k: 0.02 * k, r: 0.9 });
    const eye = hc.clone().add(V(0, 0.005 * k, 0.07 * k));
    S.ell(eye, [0.052 * k, 0.046 * k, 0.03 * k], { b: 'head', c: 0x3a0606, e: 0x8a1010, ei: 2.6, k: 0.004 * k, late: true });
    S.ell(eye.clone().add(V(0, 0, 0.006 * k)), [0.038 * k, 0.034 * k, 0.03 * k], { b: 'head', c: 0x010101, r: 0.04, mt: 'gloss', k: 0.002 * k, late: true });
    S.paint(0x9a9aa0, 'sph', [eye.clone().add(V(-0.012 * k, 0.012 * k, 0.033 * k)), 0.006 * k], { r: 0.05 });
    hatOn(S, hc.clone().add(V(0, 0.062 * k, -0.005 * k)), { k, c: 0x0e0e12, brim: 0.16, crown: 0.095, h: 0.065, band: [0xe0b818, 0x0a0a0a] });
    S.faceAt = hc.clone().add(V(0, 0, 0.08 * k)); S.faceK = k;
    return S.build(key);
  };

  // ANNA (Entity 21) · a porcelain woman in a Victorian dress; the glaze is cracked, and tendrils spill out of her mouth
  B.anna = (key) => {
    const S = new Sculpt({ mat: { r: 0.25 } }); const por = 0xf2efe8, R = rng(21);
    const H = human(S, { h: 1.62, skin: por, shirt: 0x3a1a2a, pants: 0x3a1a2a, shoes: 0x0c0a0a, dress: true, longSleeve: true, cuff: 0xe8e0d0, collar: true, collarC: 0xe8e0d0, thin: 0.85, handC: por });
    face(S, H, { skin: por, iris: 0x2a4a8a, irisR: 0.7, mouth: 'open', mouthW: 0.8, mouthH: 1.1, mouthC: 0x200808, lips: 0xb02a3a, ears: false, nose: 0.7 });
    hairCap(S, H, 0x14100e, { h: 1.0 });
    const k = H.k, hc = H.hc;
    [-1, 1].forEach((s) => { S.paint(0xe89aa0, 'ell', [fp(H, s * 0.05 * k, -0.02 * k), [0.02 * k, 0.014 * k, 0.02 * k]]); S.ell(hc.clone().add(V(s * 0.08 * k, 0.03 * k, -0.04 * k)), [0.03 * k, 0.05 * k, 0.03 * k], { b: 'head', c: 0x14100e, k: 0.02 * k, r: 0.3, mt: 'gloss' }); });
    // cracks in the glaze across her face and chest
    for (let i = 0; i < 6; i++) { let p = fp(H, (R() - 0.5) * 0.12 * k, (R() - 0.2) * 0.12 * k, 0.002 * k); const pts = [p]; for (let j = 0; j < 4; j++) { p = p.clone().add(V((R() - 0.5) * 0.03 * k, -0.02 * k, 0)); const q = S.surf(p.clone().add(V(0, 0, -0.05 * k)), V(0, 0, 1), 0.1); if (q) { p = q; pts.push(q); } } if (pts.length > 1) groove(S, pts, 0.0018 * k, { b: 'head', c: 0x2a2020 }); }
    // black tendrils from the mouth
    for (let i = 0; i < 6; i++) { let p = fp(H, (i - 2.5) * 0.008 * k, -0.056 * k, -0.01 * k); const pts = [p]; for (let j = 0; j < 6; j++) { p = p.clone().add(V((i - 2.5) * 0.01 * k + Math.sin(i + j) * 0.01 * k, -0.03 * k, 0.015 * k)); pts.push(p); } limb(S, pts, 0.008 * k, 0.002 * k, { b: 'jaw', c: 0x1a0a10, k: 0.004 * k, r: 0.2, mt: 'gloss' }); }
    // the dress: a full skirt, lace at the hem
    S.ell(H.tor(0, -0.35 * k, 0), [0.24 * k, 0.42 * k, 0.24 * k], { b: 'hips', c: 0x3a1a2a, k: 0.05 * k, r: 0.85, mt: 'cloth' });
    welt(S, surfRing(S, V(0, 0.12 * k, 0), V(0, 1, 0), 0, PI * 2, 26, 0, V(0, 0, 1), 0.4), 0.012 * k, { b: 'hips', c: 0xe8e0d0 });
    return S.build(key);
  };

  // ATHENIAN DUCKS (Entity 27) · a white duck in a little bronze crested helmet; they come in flocks
  B.ducks = (key) => {
    // Entity 27: small white ducks wearing bronze Athenian (Corinthian) helmets with a horsehair crest
    const S = new Sculpt({ mat: { r: 0.8 }, smooth: 0.3 }); const white = 0xf4f2ea, bill = 0xe8902a, bronze = 0xa8742a;
    S.bone('torso', 'root', 0, 0.16, 0); S.bone('head', 'torso', 0, 0.3, 0.12);
    S.set({ b: 'torso', c: white, k: 0.04, n: 0.15, mt: 'cloth' });
    // a long low duck body, breast forward, tail swept up
    S.ell(V(0, 0.16, 0), [0.1, 0.085, 0.165]); S.ell(V(0, 0.15, 0.09), [0.085, 0.08, 0.08]);
    S.ell(V(0, 0.21, -0.16), [0.05, 0.03, 0.06], { rot: [0.6, 0, 0] });
    S.cap(V(0, 0.2, 0.12), V(0, 0.29, 0.13), 0.042, 0.036); // neck
    S.sph(V(0, 0.33, 0.14), 0.048, { b: 'head' });
    // a broad flat bill
    S.ell(V(0, 0.315, 0.205), [0.03, 0.011, 0.045], { b: 'head', c: bill, r: 0.45, k: 0.012, mt: null });
    S.ell(V(0, 0.307, 0.2), [0.026, 0.006, 0.04], { b: 'head', c: shade(bill, 0.85), r: 0.45, k: 0.004, mt: null });
    [-1, 1].forEach((q) => {
      S.paint(0x101010, 'sph', [V(q * 0.036, 0.342, 0.168), 0.0075]);
      S.ell(V(q * 0.085, 0.18, -0.01), [0.028, 0.055, 0.12], { rot: [0.1, 0, q * 0.3], k: 0.02, c: 0xe6e2d6 }); // folded wings
      S.cap(V(q * 0.04, 0.09, 0.02), V(q * 0.04, 0.0, 0.03), 0.011, 0.009, { c: bill, mt: null, r: 0.5 });
      S.ell(V(q * 0.04, 0.005, 0.06), [0.032, 0.005, 0.038], { c: bill, mt: null, r: 0.5 }); // webbed foot
    });
    // the Corinthian helmet: a bronze shell over the crown and cheeks, a nose guard, eye openings
    S.ell(V(0, 0.352, 0.125), [0.056, 0.048, 0.056], { b: 'head', c: bronze, r: 0.25, mt: 'metal', k: 0.006, late: true });
    [-1, 1].forEach((q) => S.ell(V(q * 0.046, 0.318, 0.14), [0.014, 0.028, 0.03], { b: 'head', c: bronze, r: 0.25, mt: 'metal', k: 0.006, late: true })); // cheek guards
    S.box(V(0, 0.345, 0.182), [0.005, 0.016, 0.005], { b: 'head', c: bronze, r: 0.25, mt: 'metal', round: 0.003, late: true }); // nose guard
    [-1, 1].forEach((q) => S.ell(V(q * 0.036, 0.342, 0.172), [0.014, 0.01, 0.014], { sub: true, b: 'head', c: 0x101010, k: 0.003 }));
    S.paint(0xd8a850, 'ell', [V(0, 0.385, 0.16), [0.03, 0.01, 0.03]], { r: 0.2 }); // a highlight on the bronze
    // the horsehair crest: a stiff dark brush from brow to nape, not a comb
    for (let i = 0; i < 15; i++) { const t = i / 14, z = 0.18 - t * 0.12, y = 0.392 + Math.sin(t * PI) * 0.012; S.cap(V(0, y, z), V(0, y + 0.05 + Math.sin(t * PI) * 0.015, z - 0.012), 0.0055, 0.0035, { b: 'head', c: 0x3a1a10, r: 0.95, n: 0.4, k: 0.004, late: true }); }
    S.box(V(0, 0.395, 0.12), [0.006, 0.006, 0.06], { b: 'head', c: shade(bronze, 0.8), mt: 'metal', round: 0.003, late: true }); // crest holder
    S.faceAt = V(0, 0.33, 0.17); S.faceK = 0.35;
    return S.build(key);
  };

  // SPOKESLADY (Entity 28) · the Hotel's commercial hostess: a frozen grin, a red dress, a wind-up bunny under her arm
  B.spokeslady = (key) => {
    const S = new Sculpt({ mat: { r: 0.4 } }); const skin = 0xf0d4bc;
    const H = human(S, { h: 1.7, skin, shirt: 0xc81a2a, pants: 0xc81a2a, shoes: 0xc81a2a, dress: true, thin: 0.88, collar: true, collarC: 0xffffff, belt: 0xffffff, buckle: 0xd8b040 });
    face(S, H, { skin, iris: 0x3a7ab0, mouth: 'open', mouthW: 1.6, mouthH: 0.55, mouthC: 0xffffff, lips: 0xd01a2a, eyeR: 1.1 });
    const k = H.k, hc = H.hc;
    teeth(S, Array.from({ length: 10 }, (_, i) => fp(H, (i - 4.5) * 0.007 * k, -0.05 * k, -0.004 * k)), 0.008 * k, 0.0038 * k, { dir: V(0, -1, 0), b: 'head' });
    // a big blonde wave
    hairCap(S, H, 0xf0c860, { h: 1.05, up: 1.3 });
    [-1, 1].forEach((s) => S.ell(hc.clone().add(V(s * 0.09 * k, -0.02 * k, -0.02 * k)), [0.045 * k, 0.07 * k, 0.07 * k], { b: 'head', c: 0xf0c860, n: 0.3, k: 0.02 * k, r: 0.5, mt: 'hair' }));
    S.ell(hc.clone().add(V(0.03 * k, 0.1 * k, 0.05 * k)), [0.07 * k, 0.035 * k, 0.05 * k], { b: 'head', c: 0xf0c860, n: 0.3, k: 0.02 * k, r: 0.5, mt: 'hair' });
    S.ell(H.tor(0, -0.32 * k, 0), [0.22 * k, 0.38 * k, 0.22 * k], { b: 'hips', c: 0xc81a2a, k: 0.05 * k, r: 0.7, mt: 'cloth' });
    // the bunny: white, glass eyes, a brass wind-up key in its back
    const bn = lerpV(H.el.armL, H.wr.armL, 0.6).add(V(0.06 * k, -0.02 * k, 0.1 * k));
    S.set({ b: 'foreL', c: 0xf4f4f0, k: 0.015 * k, r: 0.75, mt: 'cloth' });
    S.ell(bn, [0.06 * k, 0.07 * k, 0.08 * k]); S.sph(bn.clone().add(V(0, 0.07 * k, 0.05 * k)), 0.045 * k);
    [-1, 1].forEach((s) => { S.ell(bn.clone().add(V(s * 0.02 * k, 0.14 * k, 0.04 * k)), [0.014 * k, 0.05 * k, 0.01 * k], { rot: [0, 0, s * 0.2] }); S.sph(bn.clone().add(V(s * 0.02 * k, 0.08 * k, 0.09 * k)), 0.008 * k, { c: 0xd01010, r: 0.05, mt: 'gloss', late: true }); });
    S.cap(bn.clone().add(V(0, 0, -0.07 * k)), bn.clone().add(V(0, 0, -0.11 * k)), 0.006 * k, 0.006 * k, { c: 0xd0a040, mt: 'metal', r: 0.2 }); S.box(bn.clone().add(V(0, 0, -0.12 * k)), [0.03 * k, 0.014 * k, 0.004 * k], { c: 0xd0a040, mt: 'metal', r: 0.2, round: 0.004 * k });
    return S.build(key);
  };

  // CHUPAVIDAS (Entity 45) · pale hooded ghosts that gather at a fire that gives off cold instead of heat
  B.chupavidas = (key) => {
    const S = new Sculpt({ mat: { r: 0.8, t: true, o: 0.62 } }); const cloth = 0x9ab8c8, R = rng(45);
    const H = human(S, { h: 1.9, skin: 0x6a8a9a, shirt: cloth, pants: cloth, sleeve: cloth, longSleeve: true, forearm: cloth, dress: true, thin: 0.75, lift: 0.1, armLen: 1.2, handC: 0x7a9aaa, e: 0x203848, ei: 1 });
    const k = H.k, hc = H.hc;
    S.ell(hc.clone().add(V(0, 0.02 * k, -0.02 * k)), [0.14 * k, 0.17 * k, 0.15 * k], { b: 'head', c: cloth, k: 0.03 * k, e: 0x203848, ei: 1 });
    S.ell(hc.clone().add(V(0, -0.01 * k, 0.09 * k)), [0.09 * k, 0.12 * k, 0.07 * k], { sub: true, b: 'head', c: 0x05080a, k: 0.02 * k });
    [-1, 1].forEach((s) => S.sph(hc.clone().add(V(s * 0.03 * k, 0.0, 0.05 * k)), 0.012 * k, { b: 'head', c: 0xcfefff, e: 0xaee8ff, ei: 6, late: true }));
    for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; const b0 = V(Math.cos(a) * 0.2 * k, 0.12 * k, Math.sin(a) * 0.17 * k); limb(S, [b0, b0.clone().add(V(Math.cos(a) * 0.03 * k, -0.06 * k - R() * 0.06 * k, Math.sin(a) * 0.03 * k))], 0.03 * k, 0.005 * k, { b: 'hips', c: cloth, k: 0.02 * k }); }
    S.faceAt = hc.clone().add(V(0, 0, 0.08 * k)); S.faceK = k;
    return S.build(key);
  };

  // LEECH ADDERS (Entity 57) · a coiled snake of heat haze, its scales throwing kaleidoscope colours
  B.leechadders = (key) => {
    const S = new Sculpt({ mat: { r: 0.15, t: true, o: 0.5 } });
    S.bone('torso', 'root', 0, 0.3, 0); S.bone('head', 'torso', 0, 0.75, 0.25);
    const pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30, a = t * PI * 5, r = 0.32 - t * 0.2; pts.push(V(Math.cos(a) * r, 0.08 + t * 0.42 + (t > 0.8 ? (t - 0.8) * 1.2 : 0), Math.sin(a) * r + (t > 0.8 ? (t - 0.8) * 1.0 : 0))); }
    const pal = [0xff7ae0, 0x7af0ff, 0xfff07a, 0x9a7aff, 0x7aff9a];
    S.chain(pts, pts.map((_, i) => 0.075 - i * 0.0016), { b: 'torso', c: 0xd8e8ff, k: 0.03, mt: 'gloss' });
    pts.forEach((p, i) => { if (i % 2) S.paint(pal[i % pal.length], 'sph', [p, 0.06 - i * 0.0012], { e: pal[i % pal.length], ei: 0.6 }); });
    const hd = pts[30].clone().add(V(0, 0.06, 0.06));
    S.ell(hd, [0.07, 0.045, 0.1], { b: 'head', c: 0xd8e8ff, k: 0.03, mt: 'gloss' });
    // Entity 57: small bead eyes on top of the head, and mouths on the flanks instead of the front
    [-1, 1].forEach((q) => glowEye(S, hd.clone().add(V(q * 0.025, 0.042, 0.03)), 0.008, 0x101010, 'head', 0.4));
    [10, 20].forEach((i) => { const p = pts[i], nx = pts[i + 1].clone().sub(pts[i - 1]).normalize(), side = new THREE.Vector3().crossVectors(nx, V(0, 1, 0)).normalize();
      [-1, 1].forEach((q) => { const m = p.clone().addScaledVector(side, q * 0.06); S.ell(m, [0.022, 0.03, 0.022], { sub: true, b: 'torso', c: 0x3a0a20, k: 0.008 });
        for (let t = 0; t < 6; t++) { const a = (t / 6) * PI * 2, tp = m.clone().add(V(0, Math.sin(a) * 0.024, 0)).addScaledVector(nx, Math.cos(a) * 0.018); S.cap(tp, tp.clone().addScaledVector(side, -q * 0.012), 0.004, 0.0008, { b: 'torso', c: 0xffffff, r: 0.1, late: true }); } }); });
    S.faceAt = hd.clone(); S.faceK = 0.5;
    return S.build(key);
  };

  // SCRAMBY (Entity 60) · a black stick figure built like a spider; it crawls along walls and ceilings
  B.scramby = (key) => {
    const S = new Sculpt({ mat: { r: 0.85 } }); const ink = 0x050505;
    S.bone('torso', 'root', 0, 0.5, 0); S.bone('head', 'torso', 0, 0.75, 0.05);
    S.set({ b: 'torso', c: ink, k: 0.015 });
    S.cap(V(0, 0.35, 0), V(0, 0.7, 0.02), 0.035, 0.028);
    S.sph(V(0, 0.85, 0.05), 0.12, { b: 'head' });
    [-1, 1].forEach((s) => { S.sph(V(s * 0.045, 0.88, 0.16), 0.026, { b: 'head', c: 0xf4f4f4, r: 0.4, late: true }); S.paint(0x000000, 'sph', [V(s * 0.045, 0.875, 0.185), 0.01]); });
    S.cap(V(-0.06, 0.79, 0.15), V(0.06, 0.79, 0.15), 0.006, 0.006, { b: 'head', sub: true, c: 0x2a0000, k: 0.004 });
    const legs = [[0.68, 1, 0.9], [0.6, 1, 0.1], [0.5, 1, -0.7], [0.68, -1, 0.9], [0.6, -1, 0.1], [0.5, -1, -0.7]];
    legs.forEach(([y, s, z], i) => { const nm = 'l' + i; const a = V(s * 0.03, y, 0); S.bone(nm, 'torso', a); const b = a.clone().add(V(s * 0.35, 0.28, z * 0.25)), c = b.clone().add(V(s * 0.32, -0.5, z * 0.2)), d = c.clone().add(V(s * 0.06, -c.y + 0.0, z * 0.08)); limb(S, [a, b, c, d], 0.016, 0.005, { b: nm }); });
    S.faceAt = V(0, 0.86, 0.15); S.faceK = 0.55;
    const g = S.build(key); const Bn = S.B; g.userData.anim = (t, k2 = 1) => { for (let i = 0; i < 6; i++) { const b = Bn['l' + i]; if (b) b.rotation.x = Math.sin(t * 14 + i * 2.1) * 0.3 * k2; } };
    return g;
  };

  // ELEVATORS (Entity 81) · brushed-steel elevator doors with a floor dial above them, standing where a window was
  B.elevator = (key) => {
    const S = new Sculpt({ mat: { r: 0.35, m: 0.6 }, smooth: 0.15 }); const steel = 0x8a8e94;
    S.bone('torso', 'root', 0, 1.1, 0); S.bone('head', 'torso', 0, 2.25, 0.05);
    S.set({ b: 'torso', c: steel, k: 0.004, r: 0.3, mt: 'metal' });
    S.box(V(0, 1.15, -0.06), [0.78, 1.18, 0.06], { c: 0x4a4038, round: 0.01, mt: null, r: 0.7 }); // frame
    [-1, 1].forEach((s) => { S.box(V(s * 0.31, 1.07, 0.0), [0.3, 1.04, 0.025], { round: 0.006 }); for (let i = 0; i < 12; i++) S.paint(shade(steel, 0.86 + (i % 3) * 0.06), 'box', [V(s * 0.31, 0.1 + i * 0.17, 0.026), [0.29, 0.002, 0.002]]); });
    groove(S, [V(0, 0.04, 0.03), V(0, 2.1, 0.03)], 0.006, { b: 'torso', c: 0x050505 });
    // the floor dial: a brass half-moon with a needle
    S.cap(V(0, 2.3, 0.0), V(0, 2.3, 0.03), 0.18, 0.18, { b: 'head', c: 0xb08a3a, r: 0.25 });
    S.cap(V(0, 2.3, 0.03), V(0, 2.3, 0.035), 0.15, 0.15, { b: 'head', c: 0x1a140a, r: 0.6, mt: null });
    for (let i = 0; i <= 6; i++) { const a = PI * (i / 6); S.sph(V(Math.cos(a) * 0.12, 2.3 + Math.sin(a) * 0.12, 0.04), 0.012, { b: 'head', c: 0xffb040, e: 0xff9a20, ei: i === 3 ? 6 : 1.2, late: true }); }
    S.cap(V(0, 2.3, 0.045), V(0.0, 2.41, 0.045), 0.006, 0.003, { b: 'head', c: 0x101010 });
    S.box(V(0.86, 1.1, -0.02), [0.05, 0.1, 0.02], { c: 0x6a6a6a, round: 0.01 }); [0, 1].forEach((i) => S.sph(V(0.86, 1.06 + i * 0.08, 0.005), 0.018, { c: 0xfff0c0, e: 0xffd080, ei: 3, late: true }));
    S.faceAt = V(0, 1.6, 0.1); S.faceK = 1.7;
    return S.build(key);
  };

  // HEADLESS HUNTER (Entity 102) · a man in a suit with no head, carrying a bloody crowbar
  B.headlesshunter = (key) => {
    const S = new Sculpt({ mat: { r: 0.55 } }); const suit = 0x24262c, R = rng(102);
    const H = human(S, { h: 1.88, skin: 0xb48e74, shirt: suit, pants: suit, shoes: 0x0a0a0a, longSleeve: true, cuff: 0xe8e4dc, collar: true, collarC: 0xe8e4dc, headR: 0.5, tucked: true, belt: 0x0a0a0a });
    const k = H.k, nt = behead(S, H, 0x5a0a0a);
    // where the head should be: a ragged stump of neck with bone in it
    S.cap(nt.clone().add(V(0, -0.04 * k, 0)), nt.clone().add(V(0, 0.03 * k, 0)), 0.04 * k, 0.045 * k, { b: 'torso', c: 0x7a1a1a, n: 0.5, k: 0.01 * k, r: 0.3, mt: 'gloss', late: true });
    S.sph(nt.clone().add(V(0, 0.045 * k, 0)), 0.018 * k, { b: 'head', c: 0xe8e0c8, k: 0.004 * k, late: true });
    for (let i = 0; i < 14; i++) { const p = S.surf(H.tor((R() - 0.5) * 0.12 * k, H.torsoL * (0.7 + R() * 0.25), 0), V(R() - 0.5, 0, 1), 0.3); if (p) S.paint(0x6a0a0a, 'sph', [p, (0.01 + R() * 0.02) * k], { r: 0.2 }); } // blood down the shirt
    // the crowbar in the right hand
    const w = H.wr.armR, a = w.clone().add(V(-0.02 * k, 0.25 * k, 0.04 * k)), b = w.clone().add(V(0.02 * k, -0.6 * k, 0.04 * k));
    S.cap(a, b, 0.012 * k, 0.012 * k, { b: 'foreR', c: 0x2a2a30, r: 0.35, mt: 'metal' });
    S.cap(b, b.clone().add(V(0.06 * k, -0.02 * k, 0.04 * k)), 0.011 * k, 0.006 * k, { b: 'foreR', c: 0x2a2a30, r: 0.35, mt: 'metal' });
    S.paint(0x7a0a0a, 'cap', [lerpV(a, b, 0.7), b, 0.016 * k, 0.016 * k], { r: 0.2 });
    S.faceAt = nt.clone().add(V(0, 0, 0.05 * k)); S.faceK = 1.1;
    return S.build(key);
  };

  // DENTISTS (Entity 116) · people grown over with gum tissue, studded with teeth; they wait in closets
  B.dentists = (key) => {
    // Entity 116: people turned to gum tissue; the teeth are gone, most of the jaw and lower face dissolved away,
    // a crater eaten into the skull; ridged, glistening gingival skin pitted with empty tooth sockets
    const S = new Sculpt({ mat: { r: 0.3 } }); const gum = 0xd06a78, deep = 0x6a1a26, R = rng(116);
    const H = human(S, { h: 1.75, skin: gum, plain: true, barefoot: true, n: 0.6, hunch: 0.25, thin: 1.05, claw: 0.006 });
    face(S, H, { skin: gum, iris: 0x2a1a1a, mouth: 'open', mouthW: 0.6, mouthH: 0.6, mouthC: deep });
    const k = H.k, hc = H.hc;
    const jc = fp(H, 0, -0.07 * k, -0.02 * k); // the lower face is gone: a ragged hollow where the jaw was
    S.ell(jc, [0.07 * k, 0.05 * k, 0.07 * k], { sub: true, b: 'head', c: deep, k: 0.012 * k });
    S.paint(0x3a0810, 'ell', [jc.clone().add(V(0, 0.01 * k, -0.02 * k)), [0.055 * k, 0.035 * k, 0.05 * k]], { r: 0.1 });
    for (let i = 0; i < 10; i++) { const p = fp(H, (i - 4.5) * 0.011 * k, -0.03 * k, 0.004 * k); S.sph(p, 0.007 * k, { b: 'head', c: shade(gum, 1.08), k: 0.006 * k }); S.sph(p.clone().add(V(0, -0.004 * k, 0.003 * k)), 0.0035 * k, { sub: true, b: 'head', c: deep, k: 0.001 * k }); } // the hanging upper gum, every socket empty
    const cr = hc.clone().add(V(0.03 * k, 0.075 * k, -0.045 * k)); // a crater dissolved into the skull
    S.ell(cr, [0.065 * k, 0.05 * k, 0.06 * k], { sub: true, b: 'head', c: deep, k: 0.015 * k });
    S.paint(0x8a2a36, 'ell', [cr, [0.07 * k, 0.055 * k, 0.065 * k]], { r: 0.15 });
    for (let i = 0; i < 26; i++) { const y = H.torsoL * (0.1 + (i % 13) * 0.065), x = (i < 13 ? -1 : 1) * 0.06 * k; const p = S.surf(H.tor(x, y, 0), V(x * 4, 0, 1), 0.3); if (p) S.paint(shade(gum, 1.15), 'cap', [p.clone().add(V(-0.04 * k, 0, 0)), p.clone().add(V(0.04 * k, 0.004 * k, 0)), 0.006 * k, 0.004 * k], { r: 0.1 }); } // ridges like the roof of a mouth
    for (let i = 0; i < 40; i++) {
      const pick = R(); let c, dir, b;
      if (pick < 0.55) { c = H.tor((R() - 0.5) * 0.3 * k, H.torsoL * R(), 0); dir = V((R() - 0.5) * 2, R() - 0.5, R() > 0.3 ? 1 : -1); b = 'torso'; }
      else if (pick < 0.85) { const n = R() < 0.5 ? 'armL' : 'armR'; c = lerpV(H.el[n], H.wr[n], R()); dir = V(n === 'armL' ? 1 : -1, 0, R() - 0.3); b = n === 'armL' ? 'foreL' : 'foreR'; }
      else { c = hc.clone(); dir = V(R() - 0.5, R() * 0.6, R() - 0.5); b = 'head'; }
      const p = S.surf(c, dir, 0.35); if (!p) continue;
      S.sph(p, (0.007 + R() * 0.005) * k, { sub: true, b, c: deep, k: 0.002 * k }); // empty sockets
    }
    S.faceAt = hc.clone().add(V(0, -0.03 * k, 0.08 * k));
    return S.build(key);
  };

  // THE ONE WITH NO MOUTH (Entity 136) · ball.exe, the cheerful round assistant that lives in screen corners
  B.ballexe = (key) => {
    const S = new Sculpt({ mat: { r: 0.2 } });
    S.bone('torso', 'root', 0, 1.3, 0); S.bone('head', 'torso', 0, 1.3, 0);
    S.sph(V(0, 1.3, 0), 0.3, { b: 'head', c: 0xf4f4f8, r: 0.15, mt: 'gloss', k: 0.01 });
    S.ell(V(0, 1.32, 0.2), [0.2, 0.16, 0.12], { b: 'head', c: 0x0a1424, r: 0.05, mt: 'gloss', late: true });
    [-1, 1].forEach((s) => { S.ell(V(s * 0.07, 1.36, 0.31), [0.03, 0.05, 0.02], { b: 'head', c: 0x7ae0ff, e: 0x4ad0ff, ei: 5, late: true }); });
    // no mouth: a smooth glossy band where one would be, and a tiny antenna
    S.paint(0x0e1a2e, 'cap', [V(-0.06, 1.24, 0.31), V(0.06, 1.24, 0.31), 0.004, 0.004]);
    S.cap(V(0, 1.58, 0), V(0.04, 1.72, 0), 0.008, 0.006, { b: 'head', c: 0x9aa0a8, mt: 'metal', r: 0.3 }); S.sph(V(0.04, 1.74, 0), 0.022, { b: 'head', c: 0x4aff7a, e: 0x2aff5a, ei: 4, late: true });
    [-1, 1].forEach((s) => S.cap(V(s * 0.28, 1.25, 0), V(s * 0.42, 1.12, 0.06), 0.02, 0.03, { b: 'head', c: 0xf4f4f8, mt: 'gloss', r: 0.15 }));
    S.faceAt = V(0, 1.3, 0.25); S.faceK = 0.75;
    return S.build(key);
  };

  // SNATCHER WEEDS (Entity 143) · a crimson plant with a toothed bulb and whip-like vines
  B.snatcher = (key) => {
    // Entity 143: a tight clump of crimson weeds, stalks 5-7 ft tall, thorny stems, razor-edged leaves, sticky;
    // the oldest stalks have dried black and hard as spears
    const S = new Sculpt({ mat: { r: 0.4 } }); const red = 0x8a0e1c, dark = 0x3a060c, R = rng(143);
    S.bone('torso', 'root', 0, 0.4, 0); S.bone('head', 'torso', 0, 1.3, 0.05);
    S.ell(V(0, 0.02, 0), [0.34, 0.07, 0.3], { b: 'torso', c: 0x2a1a10, n: 0.9, r: 0.95, k: 0.04 }); // the churned soil it grows from
    for (let i = 0; i < 6; i++) S.sph(V((R() - 0.5) * 0.5, 0.03, (R() - 0.5) * 0.45), 0.03 + R() * 0.03, { b: 'torso', c: 0x3a2618, n: 0.9, r: 0.95, k: 0.02 });
    const stalks = 11;
    for (let i = 0; i < stalks; i++) {
      const a = (i / stalks) * PI * 2 + R() * 0.4, r0 = 0.03 + R() * 0.13, h = 1.4 + R() * 0.75, lean = 0.06 + R() * 0.16, dead = i % 4 === 0;
      const base = V(Math.cos(a) * r0, 0.04, Math.sin(a) * r0), pts = [];
      for (let j = 0; j <= 6; j++) { const t = j / 6; pts.push(base.clone().add(V(Math.cos(a) * lean * t * t + Math.sin(i * 3 + j) * 0.015, h * t, Math.sin(a) * lean * t * t + Math.cos(i * 2 + j) * 0.015))); }
      const col = dead ? 0x140608 : red, hi = (p) => (p.y > 1.0 ? 'head' : 'torso');
      for (let j = 0; j < 6; j++) S.cap(pts[j], pts[j + 1], 0.024 - j * 0.0032, 0.024 - (j + 1) * 0.0032, { b: hi(pts[j + 1]), c: j < 1 ? dark : col, k: 0.01, n: 0.2, r: dead ? 0.6 : 0.3, mt: dead ? null : 'gloss' });
      const tip = pts[6];
      if (dead) S.cap(tip, tip.clone().add(V(Math.cos(a) * 0.02, 0.12, Math.sin(a) * 0.02)), 0.008, 0.001, { b: 'head', c: 0x0a0204, r: 0.3 }); // a hardened spear point
      else for (let q = 0; q < 5; q++) S.ell(tip.clone().add(V((R() - 0.5) * 0.05, -0.02 - q * 0.03, (R() - 0.5) * 0.05)), [0.014, 0.022, 0.014], { b: 'head', c: shade(red, 1.25), k: 0.006, r: 0.3, mt: 'gloss' }); // a drooping seed head
      for (let j = 0; j < 14; j++) { const t = 0.08 + (j / 14) * 0.85, i0 = Math.floor(t * 6), p = lerpV(pts[i0], pts[Math.min(6, i0 + 1)], (t * 6) % 1), d = V(Math.cos(j * 2.3), 0.35, Math.sin(j * 2.3)).normalize(); S.cap(p, p.clone().addScaledVector(d, 0.03), 0.005, 0.0008, { b: hi(p), c: 0x2a0408, r: 0.4, k: 0.002 }); } // thorns
      for (let j = 0; j < 4; j++) { const t = 0.15 + j * 0.18, i0 = Math.floor(t * 6), p = lerpV(pts[i0], pts[i0 + 1], (t * 6) % 1), la = a + (j % 2 ? 1.2 : -1.2) + R() * 0.5, len = 0.16 + R() * 0.1;
        S.ell(p.clone().add(V(Math.cos(la) * len * 0.5, len * 0.25, Math.sin(la) * len * 0.5)), [len * 0.5, 0.004, 0.026], { b: hi(p), c: dead ? 0x100406 : shade(red, 0.85), k: 0.006, r: 0.35, rot: [0, -la, 0.5], mt: dead ? null : 'gloss' }); } // razor leaves
    }
    for (let i = 0; i < 16; i++) { const a = R() * PI * 2; S.paint(0xd02a3a, 'sph', [V(Math.cos(a) * 0.1, 0.1 + R() * 0.5, Math.sin(a) * 0.1), 0.012], { r: 0.05 }); } // beads of sticky sap
    S.faceAt = V(0, 1.3, 0.12); S.faceK = 0.8;
    return S.build(key);
  };

  // MEN IN BLACK (Entity 190) · shapeshifters wearing the same black suit, sunglasses and a polite face
  B.mib = (key) => {
    // Entity 190: men in brand-new dark suits, sunglasses and fedoras; up close, wrongly smooth and cadaverous
    const S = new Sculpt({ mat: { r: 0.55 } }); const skin = 0xd8c4b4, suit = 0x0a0a0e;
    const H = human(S, { h: 1.86, skin, shirt: suit, pants: suit, shoes: 0x050505, longSleeve: true, cuff: 0xffffff, collar: true, collarC: 0xffffff, tucked: true, shoulderW: 1.08, chest: 1.05 });
    face(S, H, { skin, iris: 0x2a2a2a, mouthW: 0.95 });
    const k = H.k;
    [-1, 1].forEach((q) => S.ell(fp(H, q * 0.034 * k, 0.012 * k, 0.01 * k), [0.026 * k, 0.017 * k, 0.008 * k], { b: 'head', c: 0x050508, r: 0.04, mt: 'gloss', late: true }));
    S.cap(fp(H, -0.01 * k, 0.018 * k, 0.014 * k), fp(H, 0.01 * k, 0.018 * k, 0.014 * k), 0.003 * k, 0.003 * k, { b: 'head', c: 0x101010, late: true });
    { const p = S.surf(H.tor(0, H.torsoL * 0.74, 0), V(0, 0, 1), 0.3); if (p) { S.paint(0xffffff, 'ell', [p.clone().add(V(0, 0.02 * k, 0)), [0.04 * k, 0.11 * k, 0.06 * k]], { r: 0.6 }); S.paint(0x050505, 'ell', [p.clone().add(V(0, -0.005 * k, 0)), [0.012 * k, 0.1 * k, 0.07 * k]], { r: 0.45 }); } }
    { const e = H.hc.clone().add(V(-H.hr[0] * 0.95, -0.01 * k, 0)); S.sph(e, 0.009 * k, { b: 'head', c: 0xd8d0c8, late: true }); groove(S, [e, e.clone().add(V(-0.01 * k, -0.08 * k, -0.02 * k)), e.clone().add(V(-0.02 * k, -0.16 * k, -0.04 * k))], 0.002 * k, { b: 'head', c: 0xd8d0c8, sub: false }); }
    // the fedora, pinched at the front, a black band
    hatOn(S, H.hc.clone().add(V(0, H.hr[1] * 0.42, -0.006 * k)), { k, c: 0x101014, brim: 0.15, crown: 0.095, h: 0.075, band: 0x020202, pinch: true, tilt: -0.08 });
    return S.build(key);
  };

  // REVIOOKS (Entity 14) · a burrower: huge digging arms, three small spork-footed hind legs, a cluster of beady eyes
  B.reviooks = (key) => {
    const S = new Sculpt({ mat: { r: 0.6 } }); const hide = 0x4a3a32, R = rng(14);
    S.bone('torso', 'root', 0, 0.55, 0); S.bone('head', 'torso', 0, 0.75, 0.5); S.bone('armL', 'torso', 0.3, 0.7, 0.35); S.bone('armR', 'torso', -0.3, 0.7, 0.35);
    S.set({ b: 'torso', c: hide, k: 0.08, n: 0.5, r: 0.7 });
    S.ell(V(0, 0.55, -0.1), [0.38, 0.32, 0.6]); S.ell(V(0, 0.72, 0.35), [0.32, 0.3, 0.3]);
    S.ell(V(0, 0.75, 0.62), [0.2, 0.2, 0.2], { b: 'head' });
    for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 1.4 - 0.7; glowEye(S, V(Math.sin(a) * 0.12, 0.84 + Math.cos(a * 2) * 0.04, 0.78), 0.018 + (i % 2) * 0.006, 0x0a0a0a, 'head', 0.2); }
    S.cap(V(0, 0.62, 0.72), V(0, 0.52, 0.8), 0.05, 0.035, { b: 'head', c: shade(hide, 0.8) }); S.sph(V(0, 0.5, 0.81), 0.03, { b: 'head', sub: true, c: 0x150a08, k: 0.01 });
    [-1, 1].forEach((s) => { const nm = s > 0 ? 'armL' : 'armR', a = V(s * 0.3, 0.7, 0.35), b = V(s * 0.52, 0.45, 0.6), c = V(s * 0.45, 0.06, 0.82); limb(S, [a, b], 0.13, 0.1, { b: nm, k: 0.05 }); limb(S, [b, c], 0.09, 0.07, { b: nm, k: 0.04 }); for (let j = -1; j <= 1; j++) S.cap(c, c.clone().add(V(j * 0.06, -0.04, 0.16)), 0.025, 0.004, { b: nm, c: 0xd8ccb0, k: 0.01, r: 0.3 }); });
    for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.18, a = V(x, 0.4, -0.55), b = V(x * 1.4, 0.0, -0.65); limb(S, [a, b], 0.05, 0.03, { k: 0.03 }); S.ell(b.clone().add(V(0, 0.01, 0.04)), [0.05, 0.015, 0.06], { c: 0xd8ccb0, r: 0.3, k: 0.01 }); }
    for (let i = 0; i < 26; i++) { const p = S.surf(V(0, 0.6, 0), V(R() - 0.5, R(), R() - 0.5), 1); if (p) S.paint(0xe8e0d0, 'sph', [p, 0.02 + R() * 0.03]); } // the male's white spots
    S.faceAt = V(0, 0.75, 0.75); S.faceK = 0.9;
    return S.build(key);
  };

  // MOTHER (Entity 30) · never seen, only felt: here, a soft shape of light in the outline of a woman, arms open
  B.mother = (key) => {
    const S = new Sculpt({ mat: { r: 0.9, t: true, o: 0.45 } }); const glow = 0xffd8e8;
    const H = human(S, { h: 1.95, skin: glow, shirt: glow, pants: glow, shoes: glow, dress: true, thin: 0.8, armOut: 0.9, e: 0xffb8d0, ei: 0.9, plain: true, barefoot: true });
    const k = H.k, hc = H.hc;
    S.ell(hc, [0.09 * k, 0.12 * k, 0.1 * k], { b: 'head', c: glow, e: 0xffc8e0, ei: 1.2, k: 0.02 * k });
    [-1, 1].forEach((s) => S.ell(hc.clone().add(V(s * 0.034 * k, 0.012 * k, 0.082 * k)), [0.022 * k, 0.028 * k, 0.012 * k], { b: 'head', c: 0x2a0a1a, late: true })); // hollow eyes
    S.ell(hc.clone().add(V(0, -0.055 * k, 0.088 * k)), [0.018 * k, 0.026 * k, 0.01 * k], { b: 'head', c: 0x3a0a20, late: true }); // an open mouth
    S.ell(H.tor(0, -0.4 * k, 0), [0.3 * k, 0.5 * k, 0.3 * k], { b: 'hips', c: glow, e: 0xffb8d0, ei: 0.8, k: 0.08 * k });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; S.ell(hc.clone().add(V(Math.cos(a) * 0.06 * k, -0.15 * k - i * 0.03 * k, Math.sin(a) * 0.06 * k - 0.06 * k)), [0.04 * k, 0.2 * k, 0.03 * k], { b: 'head', c: glow, e: 0xffc8e0, ei: 0.9, k: 0.03 * k }); } // hair like smoke
    S.faceAt = hc.clone().add(V(0, 0, 0.06 * k)); S.faceK = k;
    return S.build(key);
  };

  // THE KING (Entity 33) · Machination: a corrupted stone statue in a crown, both hands on a sword
  B.king = (key) => {
    const S = new Sculpt({ mat: { r: 0.95 } }); const stone = 0x7a7670, R = rng(33);
    const H = human(S, { h: 2.15, skin: stone, shirt: stone, pants: stone, shoes: stone, dress: true, longSleeve: true, chest: 1.15, shoulderW: 1.12, n: 0.7 });
    face(S, H, { skin: stone, eyes: false, mouthW: 1.1 });
    const k = H.k, hc = H.hc;
    [-1, 1].forEach((s) => { const p = fp(H, s * 0.034 * k, 0.012 * k, -0.005 * k); S.ell(p, [0.02 * k, 0.014 * k, 0.02 * k], { sub: true, b: 'head', c: 0x100808, k: 0.008 * k }); S.sph(p.clone().add(V(0, 0, -0.004 * k)), 0.006 * k, { b: 'head', c: 0xff3a1a, e: 0xff2a0a, ei: 5, late: true }); });
    // the crown
    const top = hc.clone().add(V(0, H.hr[1] * 0.7, 0));
    S.cap(top, top.clone().add(V(0, 0.05 * k, 0)), 0.1 * k, 0.11 * k, { b: 'head', c: 0xc89a30, r: 0.3, mt: 'metal', k: 0.004 * k });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; const p = top.clone().add(V(Math.cos(a) * 0.105 * k, 0.05 * k, Math.sin(a) * 0.105 * k)); S.cap(p, p.clone().add(V(0, 0.05 * k, 0)), 0.014 * k, 0.003 * k, { b: 'head', c: 0xc89a30, r: 0.3, mt: 'metal', k: 0.004 * k }); if (i % 2 === 0) S.sph(p.clone().add(V(0, -0.02 * k, 0.004 * k)), 0.01 * k, { b: 'head', c: 0x8a0a1a, r: 0.1, mt: 'gloss', late: true }); }
    // the sword, point down between the feet, both hands on the pommel
    const sw = H.tor(0, 0.05 * k, 0.2 * k);
    S.box(V(sw.x, 0.5 * k, sw.z), [0.035 * k, 0.5 * k, 0.008 * k], { b: 'torso', c: 0x5a5a58, r: 0.6, round: 0.006 * k });
    S.box(V(sw.x, 1.02 * k, sw.z), [0.13 * k, 0.018 * k, 0.025 * k], { b: 'torso', c: 0x6a6660, round: 0.008 * k });
    S.cap(V(sw.x, 1.04 * k, sw.z), V(sw.x, 1.18 * k, sw.z), 0.018 * k, 0.018 * k, { b: 'torso', c: 0x5a4a3a });
    // a cape, and cracks running through the stone
    S.ell(H.tor(0, 0.2 * k, -0.12 * k), [0.24 * k, 0.6 * k, 0.05 * k], { b: 'torso', c: shade(stone, 0.85), k: 0.06 * k });
    for (let i = 0; i < 12; i++) { let p = S.surf(H.tor((R() - 0.5) * 0.3 * k, H.torsoL * R(), 0), V(R() - 0.5, 0, 1), 0.4); if (!p) continue; const pts = [p]; for (let j = 0; j < 4; j++) { const q = S.surf(p.clone().add(V((R() - 0.5) * 0.06 * k, -0.04 * k, -0.06 * k)), V(0, 0, 1), 0.15); if (q) { p = q; pts.push(q); } } if (pts.length > 1) groove(S, pts, 0.004 * k, { b: 'torso', c: 0x1a1a18 }); }
    return S.build(key);
  };

  // THE MEMORY WYRM (Entity 42) · a colossal blind worm breaking out of the floor, a spiral of razor teeth for a mouth
  B.memorywyrm = (key) => {
    const S = new Sculpt({ mat: { r: 0.75 } }); const skin = 0xc89a8a, R = rng(42);
    S.bone('torso', 'root', 0, 0.8, 0); S.bone('head', 'torso', 0, 1.9, 0.3);
    const pts = [V(0, -0.2, -0.2), V(0, 0.6, -0.1), V(0, 1.3, 0.05), V(0, 1.85, 0.3)];
    S.chain(pts, [0.62, 0.58, 0.52, 0.46], { b: 'torso', c: skin, k: 0.05, n: 0.5 });
    for (let i = 0; i < 9; i++) welt(S, surfRing(S, V(0, 0.1 + i * 0.2, -0.15 + i * 0.05), V(0, 1, 0.05), 0, PI * 2, 28, 0, V(0, 0, 1), 0.9), 0.02, { b: 'torso', c: shade(skin, 0.8) });
    const m = V(0, 1.95, 0.62);
    S.ell(m, [0.38, 0.38, 0.12], { sub: true, b: 'head', c: 0x2a0808, k: 0.04, rot: [0.5, 0, 0] });
    for (let ring = 0; ring < 4; ring++) { const rr = 0.34 - ring * 0.07, n = 18 - ring * 3; teeth(S, Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2 + ring * 0.4; return m.clone().add(V(Math.cos(a) * rr, Math.sin(a) * rr * 0.9, -ring * 0.05)); }), 0.11 - ring * 0.015, 0.022 - ring * 0.003, { dir: V(0, 0, -1).add(V(0, 0, 0)), b: 'head', c: 0xe8e0d0 }); }
    for (let i = 0; i < 40; i++) { const p = S.surf(V(0, 0.4 + R() * 1.4, 0), V(R() - 0.5, 0, R() - 0.3), 1.2); if (p) groove(S, [p, p.clone().add(V((R() - 0.5) * 0.1, (R() - 0.5) * 0.1, 0))], 0.006, { b: 'torso', c: shade(skin, 0.55) }); } // cracked, dry skin
    S.faceAt = m.clone(); S.faceK = 1.6;
    return S.build(key);
  };

  // LIVINGSHEDS (Entity 48) · the shed skin of an orb-weaver spider, hollow and amber, that got up and kept going
  B.livingsheds = (key) => {
    const S = new Sculpt({ mat: { r: 0.3, t: true, o: 0.78 } }); const amb = 0xc8964a;
    S.bone('torso', 'root', 0, 0.22, 0); S.bone('head', 'torso', 0, 0.22, 0.16);
    S.set({ b: 'torso', c: amb, k: 0.015, n: 0.2, mt: 'gloss' });
    S.ell(V(0, 0.26, -0.12), [0.14, 0.12, 0.17]); S.ell(V(0, 0.22, 0.1), [0.08, 0.06, 0.09], { b: 'head' });
    S.ell(V(0, 0.27, -0.12), [0.11, 0.09, 0.14], { sub: true, c: 0x3a2008 }); // hollow inside
    for (let i = 0; i < 8; i++) groove(S, surfLine(S, V(-0.14, 0.3, -0.25 + i * 0.03), V(0.14, 0.3, -0.25 + i * 0.03), V(0, 1, 0), 8, 0, 0.3), 0.003, { b: 'torso', c: 0x5a3a10 });
    [-1, 1].forEach((s) => { for (let j = 0; j < 4; j++) { const nm = 'l' + (s > 0 ? j : j + 4), a = V(s * 0.06, 0.22, 0.12 - j * 0.05); S.bone(nm, 'torso', a); const b = a.clone().add(V(s * 0.18, 0.14, (1.5 - j) * 0.06)), c = b.clone().add(V(s * 0.14, -0.36, (1.5 - j) * 0.04)); limb(S, [a, b], 0.016, 0.012, { b: nm, k: 0.01 }); limb(S, [b, c], 0.012, 0.003, { b: nm, k: 0.01 }); S.sph(b, 0.016, { b: nm, c: shade(amb, 0.8) }); } });
    for (let i = 0; i < 6; i++) glowEye(S, V((i % 3 - 1) * 0.025, 0.25 + Math.floor(i / 3) * 0.02, 0.18), 0.008, 0x1a0a02, 'head', 0.1);
    S.faceAt = V(0, 0.24, 0.16); S.faceK = 0.4;
    const g = S.build(key); const Bn = S.B; g.userData.anim = (t, k2 = 1) => { for (let i = 0; i < 8; i++) { const b = Bn && Bn['l' + i]; if (b) b.rotation.y = Math.sin(t * 12 + i * 1.3) * 0.25 * k2; } };
    return g;
  };

  // THE NUMBED MAN (Entity 50) · he tore out his eyes, broke his nose, burned off his skin, so he feels only vibration
  B.numbed = (key) => {
    const S = new Sculpt({ mat: { r: 0.35 } }); const raw = 0x8a3a30, R = rng(50);
    const H = human(S, { h: 1.78, skin: raw, plain: true, barefoot: true, thin: 0.85, hunch: 0.3, n: 0.7, pants: 0x3a3028, shirt: raw, claw: 0.006 });
    face(S, H, { skin: raw, eyes: false, ears: false, nose: 0.6, mouth: 'open', mouthW: 0.8, mouthH: 0.6 });
    const k = H.k;
    [-1, 1].forEach((s) => { S.ell(fp(H, s * 0.035 * k, 0.012 * k, -0.004 * k), [0.022 * k, 0.018 * k, 0.03 * k], { sub: true, b: 'head', c: 0x1a0404, k: 0.006 * k }); S.paint(0x4a0a08, 'ell', [fp(H, s * 0.035 * k, -0.012 * k, 0), [0.01 * k, 0.03 * k, 0.01 * k]]); });
    for (let i = 0; i < 80; i++) { const p = S.surf(H.tor((R() - 0.5) * 0.3 * k, H.torsoL * (R() * 1.3 - 0.1), 0), V(R() - 0.5, R() - 0.5, R() - 0.3), 0.4); if (p) S.paint(R() < 0.5 ? 0x5a1a14 : 0xc07a60, 'sph', [p, (0.006 + R() * 0.016) * k], { r: R() < 0.5 ? 0.15 : 0.6 }); } // burns and blisters
    return S.build(key);
  };

  // KILLER CHRISTMAS TREES (Entity 56) · it looks exactly like a Christmas tree. It is not one.
  B.xmastree = (key) => {
    const S = new Sculpt({ mat: { r: 0.85 } }); const R = rng(56), pine = 0x1a4a24;
    S.bone('torso', 'root', 0, 0.8, 0); S.bone('head', 'torso', 0, 1.6, 0);
    S.cap(V(0, 0, 0), V(0, 0.22, 0), 0.22, 0.2, { b: 'torso', c: 0x8a1a1a, r: 0.6, k: 0.01 }); // the pot
    S.cap(V(0, 0.2, 0), V(0, 0.4, 0), 0.05, 0.05, { b: 'torso', c: 0x4a2a14 });
    for (let i = 0; i < 6; i++) { const y = 0.38 + i * 0.22, r = 0.62 - i * 0.1; S.cap(V(0, y, 0), V(0, y + 0.3, 0), r, 0.04, { b: i > 3 ? 'head' : 'torso', c: shade(pine, 1 + (i % 2) * 0.12), n: 0.9, k: 0.06 }); }
    for (let i = 0; i < 30; i++) { const y = 0.45 + R() * 1.2, a = R() * PI * 2; const p = S.surf(V(0, y, 0), V(Math.cos(a), 0.15, Math.sin(a)), 0.8); if (p) S.sph(p, 0.03 + R() * 0.015, { b: y > 1.2 ? 'head' : 'torso', c: [0xc81a1a, 0xd8b030, 0x2a6ad8, 0xe8e8f0][i % 4], r: 0.08, mt: 'gloss', late: true }); }
    for (let i = 0; i < 40; i++) { const t = i / 40, y = 0.45 + t * 1.3, a = t * PI * 9; const p = S.surf(V(0, y, 0), V(Math.cos(a), 0.1, Math.sin(a)), 0.8); if (p) S.sph(p, 0.013, { b: y > 1.2 ? 'head' : 'torso', c: 0xfff0a0, e: [0xff4a3a, 0xffe07a, 0x6ab0ff, 0x7aff8a][i % 4], ei: 4, late: true }); }
    // the star, and something looking out of the branches
    S.sph(V(0, 1.85, 0), 0.07, { b: 'head', c: 0xffe070, e: 0xffd040, ei: 5, late: true }); for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2 + PI / 2; S.cap(V(0, 1.85, 0), V(Math.cos(a) * 0.14, 1.85 + Math.sin(a) * 0.14, 0), 0.03, 0.004, { b: 'head', c: 0xffe070, e: 0xffd040, ei: 4, late: true }); }
    [-1, 1].forEach((s) => { const p = V(s * 0.09, 1.05, 0.33); S.ell(p, [0.035, 0.025, 0.08], { sub: true, b: 'torso', c: 0x030303, k: 0.02 }); S.sph(p.clone().add(V(0, 0, -0.03)), 0.012, { b: 'torso', c: 0xfff0f0, e: 0xffffff, ei: 3, late: true }); });
    S.cap(V(-0.12, 0.88, 0.38), V(0.12, 0.88, 0.38), 0.02, 0.02, { sub: true, b: 'torso', c: 0x030303, k: 0.01 });
    S.faceAt = V(0, 1.0, 0.3); S.faceK = 1.1;
    return S.build(key);
  };

  // THE MANGLED (Entity 63) · a pillar of black bark in a shroud of smoke, a body of merged faces, legs like a spider's
  B.mangled = (key) => {
    const S = new Sculpt({ mat: { r: 0.85 } }); const bark = 0x161210, R = rng(63);
    S.bone('torso', 'root', 0, 1.4, 0); S.bone('head', 'torso', 0, 2.3, 0.1);
    S.chain([V(0, 0.6, 0), V(0.05, 1.4, 0.02), V(-0.03, 2.2, 0.05), V(0, 2.7, 0.06)], [0.32, 0.3, 0.26, 0.16], { b: 'torso', c: bark, n: 0.9, k: 0.05 });
    for (let i = 0; i < 16; i++) groove(S, surfLine(S, V(Math.cos(i) * 0.1, 0.7, Math.sin(i) * 0.1), V(Math.cos(i) * 0.1, 2.6, Math.sin(i) * 0.1), V(Math.cos(i * 0.39), 0, Math.sin(i * 0.39)), 12, 0, 0.6), 0.008, { b: 'torso', c: 0x050404 });
    for (let i = 0; i < 14; i++) {
      const y = 0.9 + R() * 1.6, a = (R() - 0.5) * 2.2; const p = S.surf(V(0, y, 0), V(Math.sin(a), 0, Math.cos(a)), 0.6); if (!p) continue;
      const n = S.norm(p), fc = p.clone().addScaledVector(n, 0.02), sd = V(-n.z, 0, n.x).normalize(), up = V(0, 1, 0), sc = 0.7 + R() * 0.5, b = y > 2.1 ? 'head' : 'torso';
      S.ell(fc, [0.07 * sc, 0.09 * sc, 0.05 * sc], { b, c: R() < 0.5 ? 0x8a7a6a : 0x6a5a4a, k: 0.04, n: 0.3, r: 0.5, mt: 'skin' });
      [-1, 1].forEach((s) => S.ell(fc.clone().addScaledVector(sd, s * 0.028 * sc).addScaledVector(up, 0.02 * sc).addScaledVector(n, 0.04 * sc), [0.014 * sc, 0.012 * sc, 0.02 * sc], { sub: true, b, c: 0x050303, k: 0.006 }));
      S.ell(fc.clone().addScaledVector(up, -0.035 * sc).addScaledVector(n, 0.045 * sc), [0.022 * sc, 0.014 * sc * (1 + R()), 0.02 * sc], { sub: true, b, c: 0x1a0606, k: 0.006 });
    }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.3, nm = 'l' + i, b0 = V(Math.cos(a) * 0.2, 0.9, Math.sin(a) * 0.2); S.bone(nm, 'torso', b0); limb(S, [b0, b0.clone().add(V(Math.cos(a) * 0.5, 0.35, Math.sin(a) * 0.5)), V(Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95)], 0.06, 0.012, { b: nm, c: bark, n: 0.6, k: 0.03 }); }
    for (let i = 0; i < 5; i++) { const pts = [V(0, 2.6, 0)]; for (let j = 0; j < 5; j++) pts.push(pts[j].clone().add(V(Math.cos(i * 1.3) * 0.12, 0.1 - j * 0.04, Math.sin(i * 1.3) * 0.12 + 0.05))); limb(S, pts, 0.03, 0.004, { b: 'head', c: bark, k: 0.02 }); }
    S.faceAt = V(0, 2.0, 0.3); S.faceK = 1.6;
    return S.build(key);
  };

  // THE PUZZLE MAKER (Entity 64) · a jester-suited boy made of old puzzle pieces, a twisting cube for a head
  B.puzzlemaker = (key) => {
    const S = new Sculpt({ mat: { r: 0.5 } }); const R = rng(64), cols = [0xd8202a, 0x2a6ad8, 0xf0c020, 0x2aa84a, 0xf07a1a, 0xf4f4f4];
    const H = human(S, { h: 1.42, skin: 0xe8c8a0, shirt: 0x5a2a8a, pants: 0x2a6ad8, shoes: 0x1a1a1a, longSleeve: true, headR: 0.6, thin: 0.95 });
    const k = H.k, hc = H.hc.clone().add(V(0, 0.06 * k, 0));
    S.box(hc, [0.11 * k, 0.11 * k, 0.11 * k], { b: 'head', c: 0x101010, round: 0.02 * k, r: 0.3, mt: 'gloss', k: 0.004 });
    [[0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, 1, 0]].forEach((n) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const u = n[2] ? V(1, 0, 0) : V(0, 0, 1), v = n[1] ? V(0, 0, 1) : V(0, 1, 0); const p = hc.clone().add(V(n[0], n[1], n[2]).multiplyScalar(0.112 * k)).addScaledVector(u, i * 0.07 * k).addScaledVector(v, j * 0.07 * k); S.box(p, [n[0] ? 0.003 * k : 0.03 * k, n[1] ? 0.003 * k : 0.03 * k, n[2] ? 0.003 * k : 0.03 * k], { b: 'head', c: cols[Math.floor(R() * 6)], r: 0.2, mt: 'gloss', round: 0.006 * k, late: true }); } });
    [-1, 1].forEach((s) => S.sph(hc.clone().add(V(s * 0.04 * k, 0.03 * k, 0.118 * k)), 0.016 * k, { b: 'head', c: 0xffffff, e: 0xffffff, ei: 1, late: true }));
    for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; S.ell(H.tor(Math.cos(a) * 0.12 * k, H.torsoL * 0.97, Math.sin(a) * 0.1 * k), [0.04 * k, 0.012 * k, 0.03 * k], { b: 'torso', c: i % 2 ? 0xf0c020 : 0xd8202a, rot: [0, -a, 0], k: 0.01 * k }); }
    [[-1, 0x2a6ad8], [0, 0xd8202a], [1, 0xf0c020]].forEach(([s, c]) => { const a = hc.clone().add(V(s * 0.05 * k, 0.1 * k, 0)), b = a.clone().add(V(s * 0.16 * k, 0.12 * k, -0.04 * k)), t = b.clone().add(V(s * 0.06 * k, -0.08 * k, 0)); limb(S, [a, b, t], 0.04 * k, 0.01 * k, { b: 'head', c, k: 0.02 * k, mt: 'cloth' }); S.sph(t, 0.018 * k, { b: 'head', c: 0xe0c040, r: 0.2, mt: 'metal', late: true }); });
    for (let i = 0; i < 30; i++) { const p = S.surf(H.tor((R() - 0.5) * 0.3 * k, H.torsoL * R(), 0), V(R() - 0.5, 0, 1), 0.3); if (p) { S.paint(cols[i % 6], 'box', [p, [0.022 * k, 0.022 * k, 0.02 * k]], { rot: [0, 0, R()] }); S.paint(cols[(i + 1) % 6], 'sph', [p.clone().add(V(0.024 * k, 0, 0)), 0.009 * k]); } }
    S.faceAt = hc.clone().add(V(0, 0, 0.1 * k)); S.faceK = 0.8;
    return S.build(key);
  };

  // CHRONO-WISPS (Entity 78) · a drifting, almost transparent glow wound with the ghost of a clock face
  B.chronowisp = (key) => {
    const S = new Sculpt({ mat: { r: 0.5, t: true, o: 0.55 } }); const R = rng(78);
    S.bone('torso', 'root', 0, 1.3, 0); S.bone('head', 'torso', 0, 1.4, 0);
    S.ell(V(0, 1.35, 0), [0.22, 0.3, 0.2], { b: 'head', c: 0xb8f0ff, e: 0x7ae0ff, ei: 3, k: 0.08, n: 0.4 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2, r1 = i % 3 ? 0.31 : 0.27; S.cap(V(Math.cos(a) * 0.36, 1.35 + Math.sin(a) * 0.36, 0), V(Math.cos(a) * r1, 1.35 + Math.sin(a) * r1, 0), 0.012, 0.012, { b: 'head', c: 0xeaffff, e: 0xcaffff, ei: 5, k: 0.004, late: true }); }
    S.cap(V(0, 1.35, 0.05), V(0, 1.56, 0.05), 0.012, 0.008, { b: 'head', c: 0xffffff, e: 0xffffff, ei: 6, late: true }); S.cap(V(0, 1.35, 0.05), V(0.12, 1.3, 0.05), 0.012, 0.008, { b: 'head', c: 0xffffff, e: 0xffffff, ei: 6, late: true });
    for (let i = 0; i < 6; i++) { const pts = [V((R() - 0.5) * 0.2, 1.15, 0)]; for (let j = 0; j < 6; j++) pts.push(pts[j].clone().add(V(Math.sin(i + j) * 0.06, -0.12, Math.cos(i * 2 + j) * 0.05))); limb(S, pts, 0.07, 0.005, { b: 'torso', c: 0x9ae8ff, e: 0x5ad0ff, ei: 2, k: 0.04 }); }
    S.faceAt = V(0, 1.35, 0.2); S.faceK = 0.8;
    return S.build(key);
  };

  // THE SNAIL IN YELLOW (Entity 86) · a large yellow snail that is not there. Everyone who sees it agrees that it is.
  B.snail = (key) => {
    const S = new Sculpt({ mat: { r: 0.25 } }); const y = 0xf0d020;
    S.bone('torso', 'root', 0, 0.1, 0); S.bone('head', 'torso', 0, 0.12, 0.18);
    S.set({ b: 'torso', c: y, k: 0.03, mt: 'gloss' });
    S.cap(V(0, 0.04, -0.18), V(0, 0.05, 0.2), 0.05, 0.06); S.ell(V(0, 0.09, 0.22), [0.055, 0.06, 0.06], { b: 'head' });
    [-1, 1].forEach((s) => { limb(S, [V(s * 0.025, 0.13, 0.24), V(s * 0.04, 0.22, 0.27), V(s * 0.05, 0.27, 0.28)], 0.01, 0.007, { b: 'head', k: 0.008 }); glowEye(S, V(s * 0.05, 0.28, 0.285), 0.014, 0x101010, 'head', 0.2); });
    const c = V(0, 0.17, -0.05); S.sph(c, 0.15, { c: 0xd8b020, r: 0.3, k: 0.02 });
    const sp = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * PI * 5, r = 0.15 * (1 - t * 0.85); sp.push(c.clone().add(V(0.152 - t * 0.02, Math.sin(a) * r, Math.cos(a) * r))); } groove(S, sp, 0.008, { b: 'torso', c: 0x8a6a10 });
    S.paint(0xfff8c0, 'ell', [c.clone().add(V(0.05, 0.08, 0.06)), [0.04, 0.02, 0.03]], { r: 0.05 });
    S.faceAt = V(0, 0.15, 0.25); S.faceK = 0.32;
    return S.build(key);
  };

  // REALITY BUGS (Entity 95) · a writhing cloud of tiny creatures that looks like VHS static
  B.realitybugs = (key) => {
    const S = new Sculpt({ mat: { r: 0.6 } }); const R = rng(95), rgb = [0xff2a2a, 0x2aff2a, 0x2a4aff];
    S.bone('torso', 'root', 0, 1.2, 0); S.bone('head', 'torso', 0, 1.3, 0.1);
    for (let i = 0; i < 70; i++) {
      const a = R() * PI * 2, b = (R() - 0.5) * PI, rr = 0.15 + R() * 0.42; const p = V(Math.cos(a) * Math.cos(b) * rr, 1.2 + Math.sin(b) * rr * 1.3, Math.sin(a) * Math.cos(b) * rr * 0.8); const d = V(R() - 0.5, R() - 0.5, R() - 0.5).normalize();
      S.ell(p, [0.035, 0.02, 0.05], { b: i % 2 ? 'head' : 'torso', c: [0x1a1a1a, 0xd8d8d8, 0x3a3a3a][i % 3], k: 0.012, rot: [d.x * 2, d.y * 2, d.z * 2] });
      if (i % 4 === 0) S.paint(rgb[i % 3], 'sph', [p.clone().add(V(0, 0, 0.03)), 0.012], { e: rgb[i % 3], ei: 4 });
    }
    S.faceAt = V(0, 1.25, 0.35); S.faceK = 1.1;
    return S.build(key);
  };

  // tgochi.exe (Entity 106) · a pocket virtual-pet egg; its one-eyed blob insults you and never, ever dies
  B.tgochi = (key) => {
    const S = new Sculpt({ mat: { r: 0.25 } }); const shell = 0xf07ab0;
    S.bone('torso', 'root', 0, 1.2, 0); S.bone('head', 'torso', 0, 1.25, 0);
    S.ell(V(0, 1.2, 0), [0.24, 0.3, 0.1], { b: 'head', c: shell, mt: 'gloss', k: 0.01 });
    S.box(V(0, 1.27, 0.088), [0.15, 0.13, 0.02], { sub: true, b: 'head', c: 0x5a6a50, round: 0.03 });
    S.box(V(0, 1.27, 0.07), [0.13, 0.11, 0.03], { b: 'head', c: 0x9ab888, round: 0.03, r: 0.2, late: true });
    [[-2, -2], [-1, -2], [0, -2], [1, -2], [2, -2], [-3, -1], [3, -1], [-3, 0], [3, 0], [-3, 1], [3, 1], [-2, 2], [-1, 2], [0, 2], [1, 2], [2, 2], [-1, 0], [0, 0], [1, 0], [0, 1]].forEach(([x, yy]) => S.box(V(x * 0.016, 1.25 + yy * 0.016, 0.102), [0.0075, 0.0075, 0.004], { b: 'head', c: 0x1a2418, round: 0.001, late: true }));
    [-1, 0, 1].forEach((i) => S.cap(V(i * 0.08, 1.06, 0.08), V(i * 0.08, 1.06, 0.1), 0.026, 0.024, { b: 'head', c: i ? 0xf4f4f4 : 0x2a2a2a, mt: 'gloss', r: 0.2 }));
    S.cap(V(0, 1.5, 0), V(0, 1.6, 0), 0.03, 0.03, { b: 'head', c: 0xc0c4c8, mt: 'metal' }); S.cap(V(0, 1.68, 0), V(0, 1.69, 0), 0.07, 0.07, { b: 'head', c: 0xc0c4c8, mt: 'metal', r: 0.2 });
    S.faceAt = V(0, 1.25, 0.12); S.faceK = 0.5;
    return S.build(key);
  };

  // THE BONE THIEVES (Entity 121) · a huge, bumpy, potato-shaped body, its eyes inside its mouth, blue mist from its side vents
  B.bonethief = (key) => {
    const S = new Sculpt({ mat: { r: 0.6 } }); const hide = 0xb8a850, R = rng(121);
    S.bone('torso', 'root', 0, 0.9, 0); S.bone('head', 'torso', 0, 1.5, 0.25);
    S.ell(V(0, 0.85, 0), [0.75, 0.85, 0.65], { b: 'torso', c: hide, n: 0.6, k: 0.05 });
    S.cap(V(0, 1.4, 0.15), V(0, 1.75, 0.35), 0.32, 0.3, { b: 'head', c: hide, n: 0.5, k: 0.1 });
    for (let i = 0; i < 40; i++) { const p = S.surf(V(0, 0.9, 0), V(R() - 0.5, R() - 0.3, R() - 0.5), 1.2); if (p) S.sph(p, 0.04 + R() * 0.07, { b: 'torso', c: shade(hide, 0.85 + R() * 0.3), k: 0.04, n: 0.4 }); }
    const m = V(0, 1.75, 0.55);
    S.ell(m, [0.3, 0.24, 0.2], { sub: true, b: 'head', c: 0x080604, k: 0.04 });
    [[-0.1, 0.04], [0.08, 0.06], [0, -0.06], [0.14, -0.04], [-0.15, -0.05]].forEach(([x, y2], i) => glowEye(S, m.clone().add(V(x, y2, -0.05)), 0.04 - i * 0.003, 0xe8e0c0, 'head', 0.3));
    [-1, 1].forEach((s) => { const v = V(s * 0.7, 0.9, 0.1); S.ell(v, [0.05, 0.14, 0.08], { sub: true, b: 'torso', c: 0x101820, k: 0.02 }); for (let i = 0; i < 5; i++) S.sph(v.clone().add(V(s * (0.06 + i * 0.05), i * 0.04, (R() - 0.5) * 0.1)), 0.05 + i * 0.01, { b: 'torso', c: 0x6ab0ff, e: 0x4aa0ff, ei: 1.5, k: 0.03, r: 0.2, late: true }); });
    S.faceAt = m.clone(); S.faceK = 1.1;
    return S.build(key);
  };

  // THE SCARECROWS (Entity 126) · thin scarecrows, a blank white mask for a face; they always face you
  B.scarecrows = (key) => {
    // Entity 126: ordinary straw-stuffed scarecrows (a burlap-sack head, old patched clothes, straw at every opening)
    // wearing a blank white mask whose eye holes are dark pits; a straw hat on top
    const S = new Sculpt({ mat: { r: 0.9 } }); const sack = 0xa89064, straw = 0xd8b85a, R = rng(126);
    const H = human(S, { h: 1.95, skin: sack, shirt: 0x7a3426, pants: 0x4a5a72, shoes: sack, sole: sack, longSleeve: true, thin: 0.68, armOut: 0.62, n: 0.6, noHands: true, barefoot: true, plain: true });
    const k = H.k, hc = H.hc;
    // the sack head: lumpy, cinched at the neck with twine
    S.ell(hc, [0.115 * k, 0.135 * k, 0.115 * k], { b: 'head', c: sack, n: 0.7, k: 0.02 * k, mt: 'cloth' });
    for (let i = 0; i < 6; i++) S.ell(hc.clone().add(V((R() - 0.5) * 0.12 * k, (R() - 0.5) * 0.14 * k, -0.03 * k)), [0.04 * k, 0.04 * k, 0.04 * k], { b: 'head', c: shade(sack, 0.95), n: 0.7, k: 0.03 * k, mt: 'cloth' });
    welt(S, surfRing(S, hc.clone().add(V(0, -0.11 * k, 0)), V(0, 1, 0), 0, PI * 2, 16, 0, V(0, 0, 1), 0.2), 0.008 * k, { b: 'head', c: 0x5a4024 });
    // the mask: smooth and white, two deep black pits for eyes, no mouth
    const mc = hc.clone().add(V(0, 0.01 * k, 0.095 * k));
    S.ell(mc, [0.085 * k, 0.11 * k, 0.04 * k], { b: 'head', c: 0xeeeae0, r: 0.3, mt: 'gloss', k: 0.006 * k, late: true });
    [-1, 1].forEach((q) => { const e = mc.clone().add(V(q * 0.032 * k, 0.018 * k, 0.03 * k)); S.ell(e, [0.017 * k, 0.012 * k, 0.05 * k], { sub: true, b: 'head', c: 0x000000, k: 0.004 * k }); S.paint(0x000000, 'ell', [e, [0.019 * k, 0.014 * k, 0.06 * k]], { r: 1 }); });
    // a crack across the mask
    S.paint(0x8a8478, 'cap', [mc.clone().add(V(0.02 * k, 0.07 * k, 0.04 * k)), mc.clone().add(V(0.045 * k, -0.02 * k, 0.035 * k)), 0.002 * k, 0.0015 * k]);
    // a floppy straw hat
    hatOn(S, hc.clone().add(V(0, 0.105 * k, -0.01 * k)), { k, c: 0xc8a450, brim: 0.2, crown: 0.1, h: 0.06, band: 0x6a2a1a, tilt: 0.1 });
    // patches on the shirt and trousers, a rope belt
    for (let i = 0; i < 6; i++) { const p = S.surf(H.tor((R() - 0.5) * 0.22 * k, H.torsoL * (0.2 + R() * 0.7), 0), V(R() - 0.5, 0, 1), 0.3); if (p) S.paint([0x3a5a3a, 0x8a7a4a, 0x5a3a6a][i % 3], 'box', [p, [0.035 * k, 0.03 * k, 0.03 * k]], { rot: [0, 0, R()] }); }
    welt(S, surfRing(S, V(0, H.hipY + 0.03 * k, 0), V(0, 1, 0), 0, PI * 2, 20, 0.004 * k, V(0, 0, 1), 0.3), 0.009 * k, { b: 'hips', c: 0xb89a5a, r: 0.95 });
    // straw bursting from the cuffs, the trouser legs, the neck and the sleeves' seams
    const tufts = [[H.wr.armL, 'foreL', -0.2, 14], [H.wr.armR, 'foreR', -0.2, 14], [H.an.legL, 'shinL', -1, 14], [H.an.legR, 'shinR', -1, 14], [hc.clone().add(V(0, -0.13 * k, 0)), 'head', -0.5, 16]];
    tufts.forEach(([c0, b, dy, n]) => { for (let i = 0; i < n; i++) { const d = V(R() - 0.5, dy + (R() - 0.5) * 0.5, R() - 0.5).normalize(); S.cap(c0, c0.clone().addScaledVector(d, (0.07 + R() * 0.08) * k), 0.0045 * k, 0.0018 * k, { b, c: R() < 0.5 ? straw : shade(straw, 0.8), r: 0.85, k: 0.003 * k }); } });
    S.faceAt = mc.clone().add(V(0, 0, 0.02 * k));
    return S.build(key);
  };

  // PHOBIC CENTIPEDES (Entity 134) · matte black and hazy, a smiling woman's face for a lure, two clawed arms
  B.centipede = (key) => {
    const S = new Sculpt({ mat: { r: 0.95 } }); const ink = 0x0a0a0c, skin = 0xe8ccb8;
    S.bone('torso', 'root', 0, 0.3, 0); S.bone('head', 'torso', 0, 0.75, 0.5); S.bone('armL', 'torso', 0, 0.3, 0.1); S.bone('armR', 'torso', 0, 0.3, 0.1);
    const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(V(Math.sin(t * 5) * 0.08, 0.12 + Math.max(0, t - 0.6) * 1.4, -0.8 + t * 1.3)); }
    pts.forEach((p, i) => { S.ell(p, [0.1, 0.07, 0.08], { b: i > 8 ? 'head' : 'torso', c: ink, k: 0.04, n: 0.3 }); if (i < 10) [-1, 1].forEach((s) => limb(S, [p, p.clone().add(V(s * 0.16, 0.04, 0)), p.clone().add(V(s * 0.24, -p.y, 0.03))], 0.014, 0.004, { b: 'torso', c: ink, k: 0.008 })); });
    const fc = pts[12].clone().add(V(0, 0.08, 0.08));
    S.ell(fc, [0.085, 0.11, 0.08], { b: 'head', c: skin, k: 0.04, r: 0.5, mt: 'skin' });
    [-1, 1].forEach((s) => { S.ell(fc.clone().add(V(s * 0.032, 0.025, 0.065)), [0.016, 0.01, 0.012], { sub: true, b: 'head', c: 0x101010, k: 0.004 }); S.sph(fc.clone().add(V(s * 0.032, 0.025, 0.062)), 0.008, { b: 'head', c: 0xffffff, e: 0xffffff, ei: 6, late: true }); });
    S.paint(0x9a3a3a, 'cap', [fc.clone().add(V(-0.045, -0.04, 0.07)), fc.clone().add(V(0.045, -0.04, 0.07)), 0.009, 0.009]);
    S.cap(fc.clone().add(V(-0.04, -0.045, 0.075)), fc.clone().add(V(0.04, -0.045, 0.075)), 0.006, 0.006, { sub: true, b: 'head', c: 0x3a0a0a, k: 0.004 });
    S.ell(fc.clone().add(V(0, 0.05, -0.03)), [0.1, 0.09, 0.09], { b: 'head', c: 0x2a1a10, n: 0.4, r: 0.6, mt: 'hair', k: 0.02 });
    for (let i = 0; i < 8; i++) limb(S, [fc.clone().add(V((i - 3.5) * 0.022, 0.0, -0.05)), fc.clone().add(V((i - 3.5) * 0.03, -0.18, -0.08)), fc.clone().add(V((i - 3.5) * 0.034, -0.3, -0.1))], 0.016, 0.004, { b: 'head', c: 0x2a1a10, k: 0.01, mt: 'hair' });
    [-1, 1].forEach((s) => { const nm = s > 0 ? 'armL' : 'armR', a = pts[7].clone(), b = a.clone().add(V(s * 0.3, 0.3, 0.2)), c = b.clone().add(V(s * 0.1, 0.2, 0.35)); limb(S, [a, b, c], 0.03, 0.018, { b: nm, c: ink, k: 0.02 }); for (let j = -1; j <= 1; j++) S.cap(c, c.clone().add(V(j * 0.04, 0.02, 0.14)), 0.012, 0.002, { b: nm, c: 0x2a2a2a, r: 0.3 }); });
    S.faceAt = fc.clone(); S.faceK = 0.55;
    return S.build(key);
  };

  // THE BELLHOPPER (Entity 135) · a hotel bellhop whose face never settles: two faces' worth of features blurred into one
  B.bellhopper = (key) => {
    const S = new Sculpt({ mat: { r: 0.5 } }); const skin = 0xe0bca0, red = 0xa81a22;
    const H = human(S, { h: 1.7, skin, shirt: red, pants: 0x1a1a24, shoes: 0x0a0a0a, longSleeve: true, cuff: 0xd8b040, collar: true, collarC: 0xd8b040, tucked: true });
    face(S, H, { skin, iris: 0x6a4a2a });
    const k = H.k, hc = H.hc;
    [-1, 1].forEach((s) => { const p = fp(H, s * 0.022 * k, 0.03 * k, -0.004 * k); S.ell(p, [0.014 * k, 0.01 * k, 0.012 * k], { sub: true, b: 'head', c: 0x4a3020, k: 0.006 * k }); eyeball(S, p.clone().add(V(0, 0, -0.003 * k)), 0.008 * k, { b: 'head', iris: 0x3a5a7a }); });
    S.ell(fp(H, 0.012 * k, -0.028 * k, 0.002 * k), [0.016 * k, 0.005 * k, 0.01 * k], { b: 'head', c: 0xb06060, k: 0.003 * k });
    const top = hc.clone().add(V(0.02 * k, H.hr[1] * 0.78, 0.01 * k));
    S.cap(top, top.clone().add(V(0, 0.06 * k, 0)), 0.07 * k, 0.07 * k, { b: 'head', c: red, k: 0.006 * k, r: 0.5, mt: 'cloth' }); S.paint(0xd8b040, 'cap', [top.clone().add(V(0, 0.005 * k, 0)), top.clone().add(V(0, 0.015 * k, 0)), 0.072 * k, 0.072 * k], { mt: 'metal', r: 0.25 });
    [-1, 1].forEach((s) => buttons(S, [0.7, 0.55, 0.4, 0.25].map((y) => S.surf(H.tor(s * 0.05 * k, H.torsoL * y, 0), V(s * 0.3, 0, 1), 0.3)), 0.009 * k, { b: 'torso', c: 0xd8b040, mt: 'metal' }));
    const w = H.wr.armL; S.box(w.clone().add(V(0.02 * k, -0.18 * k, 0)), [0.05 * k, 0.14 * k, 0.2 * k], { b: 'foreL', c: 0x6a3a1a, round: 0.02 * k, r: 0.4, mt: 'leather' }); S.cap(w.clone().add(V(0.02 * k, -0.03 * k, -0.05 * k)), w.clone().add(V(0.02 * k, -0.03 * k, 0.05 * k)), 0.008 * k, 0.008 * k, { b: 'foreL', c: 0x2a1a0a });
    return S.build(key);
  };

  // CUDDLEMARES (Entity 326) · the possessed form: a body of absorbed plush toys, crimson veins, button eyes
  B.cuddlemare = (key) => {
    const S = new Sculpt({ mat: { r: 0.85 } }); const R = rng(326), furs = [0xc89a6a, 0xe8a8c0, 0x8ab0d8, 0xd8d0a0, 0x9a6a4a];
    S.bone('torso', 'root', 0, 0.6, 0); S.bone('head', 'torso', 0, 1.15, 0.1); S.bone('armL', 'torso', 0.3, 0.9, 0); S.bone('armR', 'torso', -0.3, 0.9, 0);
    for (let i = 0; i < 9; i++) { const p = V((R() - 0.5) * 0.4, 0.35 + R() * 0.6, (R() - 0.5) * 0.25); S.ell(p, [0.16 + R() * 0.08, 0.14 + R() * 0.08, 0.14], { b: 'torso', c: furs[i % 5], n: 0.45, k: 0.07, mt: 'cloth' }); }
    const hd = V(0, 1.15, 0.08); S.sph(hd, 0.2, { b: 'head', c: furs[0], n: 0.4, k: 0.05, mt: 'cloth' });
    [-1, 1].forEach((s) => { S.sph(hd.clone().add(V(s * 0.15, 0.17, -0.02)), 0.07, { b: 'head', c: furs[1], n: 0.4, k: 0.03, mt: 'cloth' }); const e = hd.clone().add(V(s * 0.07, 0.03, 0.18)), er = 0.03 * (s > 0 ? 1 : 0.7); S.cap(e, e.clone().add(V(0, 0, 0.012)), er, er, { b: 'head', c: 0x101010, r: 0.1, mt: 'gloss', late: true }); });
    S.ell(hd.clone().add(V(0, -0.08, 0.16)), [0.09, 0.04, 0.05], { sub: true, b: 'head', c: 0x2a0004, k: 0.02 }); teeth(S, Array.from({ length: 7 }, (_, i) => hd.clone().add(V((i - 3) * 0.024, -0.06, 0.19))), 0.03, 0.008, { dir: V(0, -1, 0.2), b: 'head', c: 0xf4f0e8 });
    [-1, 1].forEach((s) => { const nm = s > 0 ? 'armL' : 'armR'; limb(S, [V(s * 0.3, 0.9, 0), V(s * 0.5, 0.65, 0.1), V(s * 0.55, 0.35, 0.2)], 0.08, 0.06, { b: nm, c: furs[s > 0 ? 2 : 3], n: 0.4, k: 0.04, mt: 'cloth' }); for (let j = -1; j <= 1; j++) S.cap(V(s * 0.55, 0.33, 0.22), V(s * 0.55 + j * 0.03, 0.22, 0.3), 0.012, 0.002, { b: nm, c: 0x1a1010, r: 0.3 }); });
    for (let i = 0; i < 30; i++) { const p = S.surf(V(0, 0.8, 0), V(R() - 0.5, R() - 0.5, R() - 0.3), 1); if (p) S.paint(0x8a0a1a, 'cap', [p, p.clone().add(V((R() - 0.5) * 0.12, (R() - 0.5) * 0.12, 0)), 0.006, 0.004], { e: 0x4a0008, ei: 1.5 }); }
    for (let i = 0; i < 6; i++) { const p = S.surf(V(0, 0.7, 0), V(R() - 0.5, R() - 0.5, 1), 1); if (p) stitches(S, [p.clone().add(V(-0.05, 0, 0)), p.clone().add(V(0.05, 0.02, 0))], 0.01, 0.003, { b: 'torso', c: 0x2a1a1a }); }
    for (let i = 0; i < 5; i++) { const p = S.surf(V(0, 0.5, 0), V(R() - 0.5, -0.5, R() - 0.5), 1); if (p) S.ell(p, [0.07, 0.03, 0.06], { b: 'torso', c: 0x080808, r: 0.1, mt: 'gloss', k: 0.01, rot: [R(), R(), R()] }); }
    S.faceAt = hd.clone().add(V(0, 0, 0.15)); S.faceK = 0.8;
    return S.build(key);
  };

  // FROST BOARS (Entity 456) · shaggy white boars, pale blue skin, red eyes, tusks like a small elephant's
  B.frostboars = (key) => {
    const S = new Sculpt({ mat: { r: 0.9 } }); const fur = 0xf0f2f4, skin = 0xa8c8e0, R = rng(456);
    S.bone('torso', 'root', 0, 0.45, 0); S.bone('head', 'torso', 0, 0.5, 0.4);
    S.set({ b: 'torso', c: fur, n: 0.9, k: 0.06, mt: 'hair' });
    S.ell(V(0, 0.42, -0.05), [0.28, 0.27, 0.45]); S.ell(V(0, 0.52, 0.28), [0.25, 0.27, 0.22]);
    for (let i = 0; i < 40; i++) { const p = S.surf(V(0, 0.45, 0), V(R() - 0.5, R() * 0.9 - 0.2, R() - 0.5), 0.8); if (p) S.cap(p, p.clone().add(V((R() - 0.5) * 0.05, -0.08 - R() * 0.06, (R() - 0.5) * 0.05)), 0.03, 0.006, { k: 0.02 }); }
    S.ell(V(0, 0.45, 0.5), [0.14, 0.14, 0.14], { b: 'head' }); S.cap(V(0, 0.42, 0.56), V(0, 0.38, 0.74), 0.09, 0.07, { b: 'head', c: skin, mt: 'skin', n: 0.2, r: 0.5 });
    S.ell(V(0, 0.38, 0.75), [0.07, 0.06, 0.02], { b: 'head', c: shade(skin, 0.85), mt: 'skin', r: 0.4 }); [-1, 1].forEach((s) => S.sph(V(s * 0.025, 0.38, 0.765), 0.014, { b: 'head', sub: true, c: 0x2a3a4a, k: 0.004 }));
    [-1, 1].forEach((s) => { glowEye(S, V(s * 0.08, 0.53, 0.6), 0.018, 0xd01010, 'head', 2); limb(S, [V(s * 0.07, 0.36, 0.68), V(s * 0.16, 0.36, 0.78), V(s * 0.2, 0.5, 0.86), V(s * 0.16, 0.62, 0.86)], 0.026, 0.006, { b: 'head', c: 0xf4ecd8, r: 0.3, mt: 'gloss', n: 0, k: 0.01 }); S.ell(V(s * 0.12, 0.66, 0.42), [0.04, 0.07, 0.03], { b: 'head', k: 0.02 }); });
    [[-1, 0.3], [1, 0.3], [-1, -0.32], [1, -0.32]].forEach(([s, z]) => { limb(S, [V(s * 0.15, 0.32, z), V(s * 0.16, 0.12, z + 0.02), V(s * 0.16, 0.0, z + 0.04)], 0.06, 0.04, { n: 0.6, k: 0.03 }); S.ell(V(s * 0.16, 0.02, z + 0.07), [0.04, 0.025, 0.05], { c: 0x2a2a30, n: 0, r: 0.4, mt: 'leather' }); });
    S.faceAt = V(0, 0.48, 0.65); S.faceK = 0.5;
    return S.build(key);
  };

  // JUNKHUNKS (Entity 776) · a rusted-out sedan with flat tyres, one live headlight and a saw bolted to the hood
  B.junkhunk = (key) => {
    // Entity 776: a rusted-out late-1900s car that hunts: flat tyres, one headlight smashed, the windscreen cracked,
    // dents everywhere, and the saw blades it hides folded out of the hood and the wheel arches
    const S = new Sculpt({ mat: { r: 0.75, m: 0.35 }, smooth: 0.2 }); const paint = 0x5e6a5c, rust = 0x7a3a14, R = rng(776);
    S.bone('torso', 'root', 0, 0.6, 0); S.bone('head', 'torso', 0, 0.8, 1.2);
    S.set({ b: 'torso', c: paint, k: 0.03, r: 0.6, mt: 'metal' });
    S.box(V(0, 0.55, 0), [0.62, 0.22, 1.45], { round: 0.08 }); S.box(V(0, 0.92, -0.15), [0.56, 0.2, 0.62], { round: 0.1 });
    S.box(V(0.0, 0.95, -0.15), [0.57, 0.12, 0.45], { sub: true, c: 0x0a1014, round: 0.05 });
    [-1, 1].forEach((q) => S.box(V(0, 0.95, -0.15 + q * 0.5), [0.5, 0.13, 0.02], { c: 0x1a2a30, r: 0.1, mt: 'gloss', round: 0.03, late: true }));
    // cracks across the windscreen
    for (let i = 0; i < 7; i++) { const c0 = V(-0.1, 0.98, 0.35), a = R() * PI * 2; S.paint(0xc8d0d0, 'cap', [c0.clone().add(V(0, 0, 0.012)), c0.clone().add(V(Math.cos(a) * 0.3, Math.sin(a) * 0.1, 0.012)), 0.004, 0.002], { r: 0.2 }); }
    // dents punched into the body
    for (let i = 0; i < 9; i++) { const p = V((R() < 0.5 ? -1 : 1) * 0.62, 0.45 + R() * 0.2, (R() - 0.5) * 2.4); S.sph(p, 0.06 + R() * 0.05, { sub: true, c: shade(paint, 0.7), k: 0.03 }); }
    // flat tyres sagging onto the floor, bare rims
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([q, z]) => { const c = V(q * 0.58, 0.24, z * 0.95); S.ell(c.clone().add(V(-0.02 * q, 0, 0)), [0.09, 0.22, 0.24], { c: 0x141414, r: 0.9, mt: 'leather', k: 0.02 }); S.ell(c.clone().add(V(-0.02 * q, -0.17, 0)), [0.12, 0.05, 0.27], { c: 0x141414, r: 0.9, mt: 'leather', k: 0.03 }); /* a flat tyre: a thick disc, its bottom squashed out */ S.ell(c.clone().add(V(0.07 * q, 0, 0)), [0.02, 0.12, 0.12], { c: 0x5a4a3a, r: 0.6, k: 0.004 }); });
    // one headlight still burning, the other smashed in; a bent bumper
    S.cap(V(-0.38, 0.62, 1.42), V(-0.38, 0.62, 1.47), 0.1, 0.1, { b: 'head', c: 0xfff4c0, e: 0xffe8a0, ei: 6, late: true });
    S.cap(V(0.38, 0.62, 1.4), V(0.38, 0.62, 1.44), 0.1, 0.1, { b: 'head', c: 0x0a0a0a, r: 0.9 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; S.cap(V(0.38, 0.62, 1.45), V(0.38 + Math.cos(a) * 0.09, 0.62 + Math.sin(a) * 0.09, 1.46), 0.006, 0.002, { b: 'head', c: 0xb0b8b8, r: 0.2, late: true }); }
    S.box(V(0.02, 0.46, 1.47), [0.58, 0.05, 0.04], { b: 'head', c: 0x6a5a4a, round: 0.02, rot: [0, 0, 0.06] });
    // the main saw blade, rusted at the rim, unfolded out of the hood
    const saw = (c, ax, r, b) => { const n = 28; S.ell(c, [0.012, r, r], { b, c: 0x9a9ea0, r: 0.3, mt: 'metal', k: 0.002, late: true }); const u = Math.abs(ax.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), w = new THREE.Vector3().crossVectors(ax, u).normalize(), v2 = new THREE.Vector3().crossVectors(ax, w).normalize(); for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, a2 = a + 0.13; const p0 = c.clone().addScaledVector(w, Math.cos(a) * r).addScaledVector(v2, Math.sin(a) * r), p1 = c.clone().addScaledVector(w, Math.cos(a2) * r * 1.15).addScaledVector(v2, Math.sin(a2) * r * 1.15); S.cap(p0, p1, 0.011, 0.002, { b, c: i % 3 ? 0xc8ccd0 : rust, r: 0.2, late: true }); } S.sph(c, r * 0.15, { b, c: 0x3a3a3a, late: true }); };
    saw(V(0, 0.95, 1.0), V(1, 0, 0), 0.32, 'head');
    // two smaller blades out of the front wheel arches
    [-1, 1].forEach((q) => saw(V(q * 0.7, 0.42, 0.95), V(1, 0, 0), 0.16, 'head'));
    S.box(V(0, 0.8, 0.85), [0.06, 0.12, 0.06], { b: 'head', c: 0x2a2a2a, round: 0.01 });
    // rust: most of the paint is gone
    for (let i = 0; i < 90; i++) { const p = S.surf(V(0, 0.65, (R() - 0.5) * 2.4), V(R() - 0.5, R() - 0.2, R() - 0.5), 1.2); if (p) S.paint(R() < 0.55 ? rust : R() < 0.5 ? 0x4a2208 : 0x8a5a2a, 'sph', [p, 0.04 + R() * 0.1], { r: 0.95, mt: 'leather' }); }
    S.faceAt = V(0, 0.7, 1.45); S.faceK = 1.4;
    return S.build(key);
  };

  /* ---------------------------------------------------------------- register */
  // a broken builder must never stop a night: fall back to a plain shadow figure and log it
  const fallback = (key) => { const S = new Sculpt({ mat: { r: 0.8 } }); const H = human(S, { h: 1.8, skin: 0x101010, plain: true, barefoot: true }); face(S, H, { skin: 0x101010, iris: 0xffffff }); return S.build(key + '_fb'); };
  Object.keys(B).forEach((id) => {
    KEY[id] = 'rb_' + id + '_' + VER;
    MD.def(id, () => { try { return B[id](KEY[id]); } catch (err) { console.error('Rock Bottom model ' + id + ' failed:', err); return fallback(KEY[id]); } });
  });
  // SUNKY is not sculpted: he is a 2D sticker on top of your screen (rb/sunky.png); an empty rig keeps the game happy
  MD.def('sunky', () => { const g = new THREE.Group(); g.userData.parts = {}; g.userData.flat = true; return g; });
  const f0 = MD.fetch; MD.fetch = (keys) => f0((keys || []).filter((k) => k !== 'sunky').map((k) => KEY[k] || k));
  const c0 = MD.cached; MD.cached = (id) => (id === 'sunky' ? true : KEY[id] ? MD.hasGeo(KEY[id]) : c0(id));
  MD.RBKEY = KEY; MD.RBIDS = Object.keys(B);
})();

// Entity 10 | SECOND SHIFT. Load after the base MD module.
(() => {
 if (!MD.K || !MD.RBKEY) return;
 // The branch's fetch and cached hooks both resolve this key. Leave the base roster intact.
 const key = MD.RBKEY.skinstealer = 'skinstealer_second_shift_v1';
 const {Sculpt,V,human,fp,detailHead,welt,stitches,surfLine,surfRing,rng,lerpV,shade,limbFrame}=MD.K;
 MD.def('skinstealer',()=>{
 const S=new Sculpt({mat:{r:.63},res:175}), R=rng(109);
 const wax=0xc4b370, hide=0xb77156, edge=0x662b24, black=0x170f13, cloth=0x303937, thread=0x201819;
 const H=human(S,{h:2.4,skin:wax,thin:.78,muscle:.94,shoulderW:1.12,belly:.76,neckT:.85,skeletal:false,armLen:1.31,hunch:.21,head:[.96,1.24,1.02],fingers:1.52,claw:.024,nail:0x443028,handK:1.36,n:.38,pants:cloth,barefoot:true,shoes:wax,toeClaw:.014});
 const k=H.k,F=(x,y,z=0)=>fp(H,x*k,y*k,z*k), C=(x,y,z)=>H.hc.clone().add(V(x*k,y*k,z*k));
 const cap=(a,b,r,t,c,bone='head',blend=.003)=>S.cap(a,b,r*k,t*k,{b:bone,c,k:blend*k});
 const ell=(p,x,y,z,c,b='head',extra={})=>S.ell(p,[x*k,y*k,z*k],{b,c,k:.004*k,...extra});
 S.bone('jaw','head',F(0,-.04,-.06));S.bone('brow','head',F(0,.034,-.02));
 // Tanned hide dragged across one shoulder. The raised seam follows the underlying rib cage.
 const up=H.tor(0,1,0).sub(H.tor(0,0,0)).normalize(),fw=H.tor(0,0,1).sub(H.tor(0,0,0)).normalize();
 const T=(x,y)=>H.tor(x*k,y*H.torsoL,0);
 const seam=(pts,b,r=.007)=>{
   pts=pts.filter(Boolean);welt(S,pts,r*k,{b,c:edge,k:.002*k});
   stitches(S,pts.map(p=>p.clone().addScaledVector(S.norm(p),r*k*.72)),.016*k,.0036*k,{b,c:thread});
 };
 const front=(x,y)=>S.surf(T(x,y),fw,.32);
 for(let s of [-1,1]){
   cap(T(.04*s,.85),T(.18*s,.84),.078,.052,s<0?hide:wax,'torso',.026);
   cap(T(.024*s,.94),T(.169*s,.86),.055,.055,s<0?hide:wax,'torso',.032);
 }
 for(let j=0;j<29;j++){
   const u=j/28,x=-.165+u*.29,y=.31+.35*u+.034*Math.sin(u*9);
   S.paint(shade(hide,.94+R()*.09),'cap',[T(x,y+.05),T(x,.91-.07*u),.042*k,.056*k],{b:'torso'});
   let line=surfLine(S,T(x,y),T(x,.94-.09*u),fw,12);
   for(let p of line) S.paint(shade(hide,.93+R()*.11),'sph',[p,.019*k],{b:'torso'});
 }
 let cut=Array.from({length:16},(_,i)=>{let u=i/15;return front(-.16+.282*u,.31+.35*u+.034*Math.sin(u*9))});
 seam(cut,'torso');
 for(let s of [-1,1]){
   const pts=surfLine(S,T(.012,.58),T(.065*s,.94),fw,13,.003);
   pts.push(T(.063*s,.98).addScaledVector(fw,.077),T(.057*s,1.008),T(.046*s,.95).addScaledVector(fw,-.092));
   welt(S,pts,.008,{b:'torso',c:0x38241a});
   welt(S,pts.map(p=>p.clone().addScaledVector(fw,.005)),.0035,{b:'torso',c:0xde8c39});
 }
 const badge=front(.012,.56);
 if(badge){
   const X=V(.98,.18,0),Y=up.clone().add(V(-.18,0,0)).normalize();
   const plate=(x,y,z,w,h,d,c)=>MD.K.boxB(S,badge.clone().addScaledVector(X,x).addScaledVector(Y,y).addScaledVector(fw,z),X,Y,[w,h,d],{c,b:'torso',k:.001});
   plate(0,-.037,.024,.049,.063,.011,0x211d1b);
   plate(0,-.037,.038,.044,.057,.009,0xc9bda1);
   plate(0,.009,.047,.043,.01,.006,0xb34921);
   plate(-.018,-.029,.047,.015,.018,.006,0x4a4340);
   for(let i=0;i<3;i++)plate(.019,-.015-i*.012,.047,.014,.003,.006,0x392f29);
   plate(0,-.071,.047,.036,.007,.006,0x2c2926);
 }
 for(let i of [2,3,7,10,11])if(cut[i]){
  let p=cut[i];cap(p,p.clone().add(V(.012,-(.036+R()*.095),.009)),.013,.002,hide,'torso');
 }
 for(let s of [-1,1]){
   let a=s>0?'armL':'armR',b=s>0?'foreL':'foreR',sh=H.sh[a],el=H.el[a],wr=H.wr[a],fr=limbFrame(sh,el);
   if(s<0){
    cap(sh,lerpV(sh,el,.5),.071,.047,hide,a,.013);
    seam(surfRing(S,lerpV(sh,el,.53),fr.al,0,6.283,14,0,fr.f,.15),a);
   }
   for(let q of [-1,0,1])cap(lerpV(el,wr,.17).add(V(q*.022,0,.043)),lerpV(el,wr,.94).add(V(q*.011,0,.02)),.007,.003,0xab9059,b);
   for(let i=0;i<7;i++){
     let p=S.surf(lerpV(el,wr,.23+i*.078),V(s*.55,0,1).normalize(),.16);
     if(p){S.sph(p,.011,{b,c:0xa1814a,k:.004});S.sph(p.clone().addScaledVector(S.norm(p),.008),.006,{b,c:edge,sub:true,k:.001});}
   }
 }
 // Worn work trousers and a fraying belt
 for(let i=0;i<3;i++)welt(S,surfRing(S,T(0,.095+i*.023),up,0,6.284,25,0,fw,.4).filter(Boolean),.011,{b:'hips',c:0x271f1b});
 // Face: one half is a collapsed human mask, the other a bare orbital ridge.
 for(let s of [-1,1]){
  let c=s<0?hide:wax;
  cap(C(.01*s,.041,.086),C(.078*s,.023,.061),.018,.016,c,'brow',.013);
  cap(C(.078*s,-.012,.06),C(.047*s,-.033,.082),.022,.013,c,'head',.015);
  cap(C(.075*s,-.028,.034),C(.034*s,-.127,.086),.017,.021,c,'jaw',.012);
 }
 ell(C(0,-.126,.086),.048,.025,.029,wax,'jaw');
 for(let j=0;j<17;j++){
  let y=.105-j*.011,x=.019-j*.003;
  for(let i=0;i<10;i++){
    let q=x-(x+.083)*i/10;
    if((q/.101)**2+(y/.13)**2<.94)ell(F(q,y,-.004),.018,.018,.011,hide,undefined,{k:.01});
  }
 }
 const scar=Array.from({length:10},(_,i)=>F(.021-i*.005+.004*Math.sin(i*2),.107-i*.017,.009));
 seam(scar,'head',.005);
 cap(C(-.026,.016,.109),C(-.034,-.026,.13),.01,.012,0xca886a);
 ell(C(-.041,-.026,.124),.009,.007,.01,hide);
 const mark=S.ops.length;for(let s of [-1,1]){
  let x=s*.046,y=s<0?.002:.011,z=.098;
  ell(C(x,y,z),.036,.031,.038,0x3a1e17,'head',{sub:true});
  ell(C(x,y,.075),.032,.027,.022,black);
  ell(C(x,y,.093),.009,.01,.009,0xfff9da,'head',{e:0xfff6dc,ei:1.2,k:.0005,r:.2});
  for(let j=0;j<2;j++){
    const lid=Array.from({length:13},(_,i)=>{let u=i/6-1;return C(x+u*.033,y+(j?-1:1)*(.004+(s<0?.013:.022)*Math.sqrt(1-u*u))+.007*u,.104-.011*u*u-.017*s*u)});
    welt(S,lid,.005*k,{b:'head',c:s<0?0x894331:0x85633d});
  }
  for(let i=0;i<3;i++)cap(C(x+s*(.01+i*.006),y-.021,.09-i*.004),C(x+s*(.004+i*.008),y-.035-R()*.018,.091-i*.005),.003,.001,edge);
 }
 // Two staggered arches. Individual teeth stay on their respective jaw bones.
 const arch=(u,low)=>C(.073*u,(low?-.116:-.054)+(low?.068:.026)*u*u+.01*u,.111-.045*u*u);
 ell(C(0,-.078,.1),.078,.053,.057,black,'head',{sub:true});
 ell(C(0,-.077,.069),.074,.056,.03,black);
 for(let low of [false,true]){
  let b=low?'jaw':'head',n=low?16:17;
  welt(S,Array.from({length:24},(_,i)=>arch(i/11.5-1,low)),.011,{b,c:edge});
  for(let i=0;i<n;i++){
   let u=i/(n-1)*2-1,p=arch(u,low).add(V(0,0,.008)),len=(.017+R()*.015)*(1-.58*u*u);
   cap(p,p.clone().add(V(-u*.007+R()*.004,(low?1:-1)*len,.006)),.0047,.0015,shade(0xf4dfac,.63+R()*.36),b,.0006);
  }
 }
 for(let i=0;i<18;i++){
  let x=-.022-R()*.059,p=C(x,.119+x*.47,.022-R()*.07);
  S.chain([p,C(-.096-R()*.009,.038,p.z-H.hc.z),C(-.114,-.065,.008),C(-.107-R()*.024,-.11-R()*.117,.033+R()*.031)],[.009,.008,.005,.001],{b:'head',c:shade(0x35211d,.52+R()*.68),k:.002});
 }
 for(let o of S.ops.slice(mark))o.late=true; S.faceAt=F(0,-.01);S.faceK=k;detailHead(S,H);
 return S.build(key);
 });
})();

// Versioned geometry keys keep the release cache separate. Existing assets and animation
// functions still belong to the original game. The four excluded builders never enter the pass.
(function installPlaytestArt(){
 'use strict';
 if(!MD.K || !MD.RBKEY || MD.K.Sculpt.prototype.build.playtestArt)return;
 const skip=new Set(['partygoer','bacteria','rodney','sunky']);
 const map=new Map(), ids=new Map(), proto=MD.K.Sculpt.prototype;
 const stamp=(()=>{let h=2166136261;for(const ch of finishCreature.toString()+'-rig2')h=Math.imul(h^ch.charCodeAt(0),16777619);return 'art'+(h>>>0).toString(36)})();
 for(const id of [...MD.ids,...MD.RBIDS,'miniMoth','dullerArm','mimicTeeth']){
  if(skip.has(id))continue;
  const old=MD.RBKEY[id]||id,key=old+'_'+stamp;
  map.set(old,key);map.set(id,key);ids.set(key,id);
  // Rock Bottom passes its keys directly. Second Shift closes over the original key.
  MD.RBKEY[id]=key;
 }
 MD.ver+='_'+stamp;
 const base=proto.build;
 proto.build=function buildArt(key,...args){
  const next=map.get(key)||key,id=ids.get(next);
  if(!id||MD.hasGeo(next))return base.call(this,next,...args);
  const names=new Map(Object.entries(this.B).map(([n,b])=>[b,n]));
  const bones=this.list.map(b=>names.get(b)),pos=Object.fromEntries(bones.map((n,i)=>[n,this.list[i].userData.w.toArray().map(x=>x*100)]));
  // The table and Second Shift already have bespoke sculpt builders. For every
  // other actor the existing builder supplies the animation contract only.
  const sculpt=id==='skinstealer'||id==='furniturecrab', originalMesh=this.mesh;
  this.mesh=()=>{
   const geo=sculpt?originalMesh.call(this):new THREE.BufferGeometry();
   const attr={},layout={position:[Float32Array,3],normal:[Int8Array,3,true],color:[Uint8Array,3,true],aEm:[Uint8Array,3,true],aMat:[Uint8Array,2,true],skinIndex:[Uint8Array,4],skinWeight:[Uint8Array,4,true]};
   for(const [n,[Ctor]] of Object.entries(layout))attr[n]=sculpt?geo.attributes[n].array:new Ctor(0);
   const data={id,bones,pos,attr,index:sculpt?geo.index.array:new Uint32Array(0)};
   if(!finishCreature(data,THREE))throw Error('No model for '+id);
   for(const [n,[,size,normalized]] of Object.entries(layout))geo.setAttribute(n,new THREE.BufferAttribute(attr[n],size,!!normalized));
   geo.setIndex(new THREE.BufferAttribute(data.index,1));
   geo.computeBoundingBox();geo.computeBoundingSphere();
   return geo;
  };
  try{return base.call(this,next,...args)}finally{this.mesh=originalMesh}
 };
 proto.build.playtestArt=stamp;
 // Centimetres in bind space. The engine's forward axis is +Z.
function finishCreature(d,T) {
 const {id,bones,attr:a}=d, P=a.position,N=a.normal,C=a.color,J=a.skinIndex,W=a.skinWeight;
 const rnd=(()=>{let n=531;for(const c of id)n=Math.imul(n^c.charCodeAt(0),16777619);return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)})();
 const {sin,cos,PI,abs,max,min,pow,sqrt}=Math,tau=PI*2, V=(...xyz)=>new T.Vector3(...xyz);
 const H=bones.includes('head')?'head':bones.includes('body')?'body':bones.includes('core')?'core':'torso',B=bones.includes('torso')?'torso':H;
 const ink=0x16131b,iron=0x514e51,pearl=0xffe5ae,ivory=0xe1c599,gold=0xc18a39,red=0x9c3026,wine=0x481720,cold=0x99d8dc,blue=0x255c72,bark=0x4f352a,white=0xf5f1db;
 const extra={position:[],normal:[],color:[],skinIndex:[],skinWeight:[],aEm:[],aMat:[]},idx=[],side=f=>[-1,1].forEach(f),many=(n,f)=>{for(let i=0;i<n;i++)f(i,i/n)},path=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
 let joint=0,tint=0,light=0,warp=null;
 function begin(b,c,e){joint=bones.indexOf(b);if(joint<0)throw Error(id+' missing '+b);tint=c;light=e||0;return (P.length+extra.position.length)/3}
 function pt(p,n,f=1){
   if(warp&&warp[joint]){const w=warp[joint];let z=p.z;if(w[9])z+=w[9]*pow(min(1.35,max(0,(p.y-91)/47)),1.6);p=V(w[0]+(p.x-w[3])*w[6],w[1]+(p.y-w[4])*w[7],w[2]+(z-w[5])*w[8]);n=V(n.x/w[6],n.y/w[7],n.z/w[8]).normalize()}
   extra.position.push(p.x*.01,p.y*.01,p.z*.01);extra.normal.push(Math.round(127*n.x),Math.round(127*n.y),Math.round(127*n.z));
   for(const shift of [16,8,0]){let v=(tint>>shift)&255;extra.color.push(min(255,v*f));extra.aEm.push(min(255,v*light*.25))}
   extra.skinIndex.push(joint,0,0,0);extra.skinWeight.push(255,0,0,0);extra.aMat.push(light?62:tint===gold?87:153,79)
 }
 function strip(i,n){for(let j=0;j<n;j++){let k=i+j,l=i+(j+1)%n;idx.push(k,l,k+n,l,l+n,k+n)}}
 // Transport a local frame along a tapered spine. Flat cross sections make quills, fins and blades.
 function tube(b,c,points,rr,flat=1,e=0,n=7){
  let base=begin(b,c,e),ps=points.map(p=>V(...p)),u=V(0,0,1);
  ps.forEach((p,i)=>{
   let t=ps[min(ps.length-1,i+1)].clone().sub(ps[max(0,i-1)]).normalize();
   if(!t.lengthSq())t.y=1;
   if(abs(u.dot(t))>.97)u=abs(t.x)<.8?V(1,0,0):V(0,1,0);
   u.addScaledVector(t,-u.dot(t)).normalize();let v=t.clone().cross(u),r=Array.isArray(rr)?rr[i]:rr;
   many(n,(_,s)=>{let x=cos(tau*s),y=sin(tau*s);pt(p.clone().addScaledVector(u,x*r*flat).addScaledVector(v,y*r),u.clone().multiplyScalar(x/flat).addScaledVector(v,y).normalize(),.86+.14*i/(ps.length-1)+.06*y)});
   if(i)strip(base+(i-1)*n,n)
  });
  let end=base+(ps.length-1)*n;for(let j=1;j<n-1;j++)idx.push(base,base+j+1,base+j,end,end+j,end+j+1)
 }
 function ball(b,c,x,y,z,w,h=w,l=w,e=0,n=12){
  let start=begin(b,c,e),m=Math.ceil(n*.65);
  for(let i=0;i<=m;i++){let angle=PI*(i/m-.5),q=sin(angle),s=cos(angle);
   many(n,(_,t)=>{let u=cos(tau*t)*s,v=-sin(tau*t)*s;pt(V(x+w*u,y+h*q,z+l*v),V(u/w,q/h,v/l).normalize(),.88+.12*q)});
   if(i)strip(start+(i-1)*n,n)
  }
 }
 const line=(b,c,p,q,r,e=0)=>tube(b,c,[p,q],r,1,e);
 function ring(b,c,x,y,z,w,h,r,e=0,depth=0){tube(b,c,path(30,t=>[x+w*cos(tau*t),y+h*sin(tau*t),z+depth*sin(tau*t)]),r,1,e)}
 function spike(b,c,p,q,r,bow=0,e=0,flat=.65){
  let pts=path(5,t=>p.map((v,i)=>v+(q[i]-v)*t+(i===2?bow*sin(t*PI):0)));
  tube(b,c,pts,[r*.65,r,r*.86,r*.54,r*.27,.025],flat,e)
 }
 function eye(b,x,y,z,r,c,e=1){
  const kind=/^(deathmoths|miniMoth|bulbbugs|nightstalker|scramby|livingsheds|mangled)$/.test(id)?'compound':
   /^(hound|reviooks|frostboars|king|goblins|deathrats|wretches|leechadders|leggers|redhead)$/.test(id)?'feral':
   /^(tvheads|watch|volts|cameraman|junkhunk|ballexe|mimic|xmastree)$/.test(id)?'glass':
   /^(cuddlemare|centipede|scarecrows|snail|ducks|animations)$/.test(id)?'button':'human';
  const unit=(u,v,w)=>[x+u*r,y+v*r,z+w*r];
  if(kind==='compound'){
   ball(b,soot,x,y,z,r*1.22,r*1.28,r);
   for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
    let u=.28*(i+.5*(j%2)),v=j*.27,k=1-u*u-v*v;
    if(k>.1)ball(b,shade(c===ink?0x61446a:c,.4+.55*rnd()),...unit(u,v,sqrt(k)),r*.15,r*.15,r*.12,e*.72,6)
   }
   return
  }
  if(kind==='button'){
   ball(b,ink,x,y,z,r*1.08,r*1.09,r*.62);ring(b,iron,x,y,z+r*.42,r*.84,r*.84,r*.082);
   if(/cuddlemare|scarecrows/.test(id))side(s=>line(b,ivory,unit(-.46,s*.42,.65),unit(.46,-s*.42,.65),r*.085));
   else ball(b,white,...unit(-.27,.31,.59),r*.19,r*.19,r*.12,1);
   return
  }
  const sharp=kind==='feral',glass=kind==='glass',h=sharp?.68:glass?1:.86;
  ball(b,ink,x,y,z,r*1.32,r*h*1.33,r*.63);
  ball(b,c,x,y,z+r*.46,r*.93,r*h,r*.46,e,18);
  if(glass){
   ring(b,brass,x,y,z+r*.46,r*1.11,r*1.11,r*.1);
   many(26,(i,t)=>line(b,shade(c,.57),unit(.6*sin(t*tau),.6*cos(t*tau),.84),unit(.95*sin(t*tau),.95*cos(t*tau),.49),r*.023,e));
  }else{
   let s=x<0?-1:1,top=pos.brow&&b==='head'?'brow':b;
   tube(top,sharp?0x38232a:soot,[unit(-s*1.26,.26,.33),unit(-s*.49,h*.7,.76),unit(s*.34,h,.76),unit(s*1.46,sharp?1.21:.37,.12)],[.09*r,.27*r,.23*r,.04*r]);
   if(!sharp&&c!==ink)ball(b,0x54382a,...unit(.04,0,.86),r*.55,r*.58,r*.145);
  }
  ball(b,ink,...unit(.05,0,.95),r*(sharp?.13:glass?.59:.34),r*(sharp?.55:glass?.59:.4),r*.11);
  ball(b,white,...unit(-.26,.24,1.04),r*.14,r*.14,r*.08,2,8)
 }
 function mouth(b,x,y,z,w,h,n=13,c=wine){
  const torn=/hound|wretches|redhead|numbed|reviooks|dentists/.test(id),round=/clump|growth|snatcher|leechadders|screameater|bursters/.test(id);
  const lower=pos.jaw&&b==='head'?'jaw':b;
  ball(b,0x100a12,x,y,z,w,h,w*.22,0,26);
  if(round){
   many(n*2,(i,t)=>{let a=tau*t,q=sin(a),v=cos(a),d=.32+rnd()*.47;
    tube(b,i%3?c:red,[[x+w*q,y+h*v,z-3],[x+w*q*1.1,y+h*v*1.1,z+1],[x+w*q*.9,y+h*v*.9,z+w*.14]],[w*.24,w*.14,w*.086]);
    spike(b,i%4?ivory:brass,[x+w*q*.96,y+h*v*.96,z+w*.12],[x+w*d*sin(a+.23),y+h*d*cos(a+.23),z+w*.36],w*1.34/n,-w*.09)});
   return
  }
  const stitched=/cuddlemare|centipede|snail|goblins|bellhopper|wranglers/.test(id);
  side(s=>{
   const hinge=s>0?b:lower;
   let edge=path(26,t=>[x+w*cos(PI*t),y+s*h*sin(PI*t),z+w*.08]);
   tube(hinge,c,edge,w*(torn?.16:.084));
   if(torn)tube(hinge,0xa84844,edge.map(p=>at(p,0,s*h*.1,w*.092)),w*.046);
   many(n,(i,t)=>{let u=(t+.5/n)*1.88-.94,k=sqrt(1-u*u),a=y+s*h*k;
    if(stitched||id==='dentists'){
     block(hinge,i%4?ivory:pearl,x+w*u,a-s*h*k*.19,z+w*.21,w*.81/n,h*k*.19,w*.073);
    }else{
     let reach=torn?(i%5===0?.97:.27+.46*rnd()):.45+.42*rnd();
     spike(hinge,i%3?ivory:pearl,[x+w*u,a,z+.14*w],[x+w*u*.87,a-s*h*k*reach,z+w*.31],w*.97/n,w*.09)
    }
   })
  })
 }
 function curl(b,c,p,q,r,turns=1,w=3,e=0){
  let pts=path(14,t=>p.map((v,j)=>v+t*(q[j]-v)+w*sin(t*PI)*(j===0?sin(turns*tau*t):j===2?cos(turns*tau*t):0)));
  tube(b,c,pts,pts.map((_,i)=>r*pow(1-i/14,.76)+.024),1,e)
 }
 // Bell-shaped cloth, radial folds, rolled edge and an uneven hem.
 function mantle(b,c,y,z,w,h,flare,trim,folds=12,rag=0,ratio=.65){
  let n=folds*6,start=begin(b,c),edge=[];
  for(let i=0;i<=7;i++){
   let t=i/7;
   many(n,(j,u)=>{let angle=tau*u,f=folds*angle,r=w+(flare-w)*pow(t,.67)+sin(f)*w*.077*(t+.26),dy=rag*(.5+.38*sin(f*.5)+.12*sin(3*f))*t*t;
    let p=V(r*cos(angle),y-h*t-dy,z+r*ratio*sin(angle));
    let an=angle-.55*cos(f)*(t+.25);pt(p,V(cos(an),(flare-w)/h,sin(an)/ratio).normalize(),.76+.17*sin(f)+.08*t);if(i===7)edge.push(p.toArray())
   });if(i)strip(start+(i-1)*n,n)
  }edge.push(edge[0]);tube(b,trim,edge,max(.22,w*.034));
  // Bind a gathered upper edge instead of leaving an open seam at the neck or waist.
  let seam=path(n,t=>{let q=tau*t,r=w+.02*w*sin(q*folds);return [r*cos(q),y,z+ratio*r*sin(q)]});
  tube(b,trim,seam,max(.37,w*.051));
  let rim=begin(b,c,0);for(let scale of [.34,1])many(n,j=>{let [x,yy,zz]=seam[j];pt(V(x*scale,yy+(1-scale)*1.5,z+(zz-z)*scale),V(0,1,0),.72+.22*scale)});strip(rim,n)
 }
 function fan(b,c,p,s,n,len,angle,sweep,r,depth=0){
  many(n,(i,t)=>{let th=angle+t*sweep,l=len*(.78+.22*sin(t*PI));spike(b,i%3?c:shade(c,.73),p,[p[0]+s*l*cos(th),p[1]+l*sin(th),p[2]+depth*t],r,l*.13,0,.28)})
 }
 const shade=(c,f)=>[16,8,0].reduce((v,i)=>v|(min(255,((c>>i)&255)*f)<<i),0);
 function studs(b,c,p,q,n,r){for(let v of path(n-1,t=>p.map((x,i)=>x+(q[i]-x)*t)))ball(b,c,...v,r,r,r,0,7)}
 function coils(b,c,x,y,z,w,h,r,turns,dep=0){
  tube(b,c,path(50,t=>[x+w*t*cos(tau*turns*t),y+h*t*sin(tau*turns*t),z+dep*t]),r)
 }
 // Sample the actual rest surface for roots. Each tuft follows the dominant joint there.
 function scatter(count,filter,fn){
  let left=count;
  for(let i=0;left&&i<count*95;i++){
   let k=Math.floor(rnd()*P.length/3),j=k*3,x=P[j]*100,y=P[j+1]*100,z=P[j+2]*100,b=bones[J[k*4]],nx=N[j]/127,ny=N[j+1]/127,nz=N[j+2]/127;
   if(filter(x,y,z,b,nx,ny,nz)){fn(b,x,y,z,nx,ny,nz);left--}
  }
 }
 function fur(c,n,len,r,filter=()=>true){
  scatter(n,filter,(b,x,y,z,nx,ny,nz)=>{let l=len*(.42+.58*rnd());spike(b,shade(c,.55+.62*rnd()),[x-nx*.3,y-ny*.3,z-nz*.3],[x+l*(nx*.43+rnd()*.24-.12),y+l*(ny*.31-.84),z+l*nz*.47],r*(.5+.5*rnd()),nz*r*.46,0,.36)})
 }
 function fault(b,c,p,q,r,e){
  const pts=path(10,t=>p.map((x,i)=>x+t*(q[i]-x)+(i!==2?sin(PI*t)*(rnd()-.5)*r*7:0)));
  tube(b,c,pts,r,1,e);for(let i of [3,6])spike(b,c,pts[i],[pts[i][0]+r*(i===3?-8:8),pts[i][1]-r*6,pts[i][2]+.2],r*.82,0,e)
 }
 function braid(b,c,p,q,r){
  side(s=>tube(b,c,path(32,t=>p.map((x,j)=>x+t*(q[j]-x)+(j===0?sin(23*t):j===2?cos(23*t):0)*s*r*.54)),r*.64))
 }
 function lapels(y,z,w,c,edge){
  side(s=>{
   let p=[[s*5,y+4,z-5],[s*w,y-3,z-1],[s*w*.58,y-9,z+1],[s*(w-2),y-11,z+1],[0,y-27,z+1]];
   tube(B,c,p,[2,3.9,2.4,3,1],.35);tube(B,edge,p.map(([x,y,z])=>[x,y,z+1]),.38)
  });studs(B,edge,[0,y-29,z],[0,y-42,z-1],4,.77)
 }
 function ruff(b,y,z,w,c,hem){mantle(b,c,y,z,w*.52,w*.43,w,hem,16,w*.11,.85)}
 function plume(b,c,x,y,z,s,l){let path1=path(9,t=>[x+s*l*t,y+l*(1.8*t-1.38*t*t),z-4*t]);tube(b,c,path1,path1.map((_,i)=>.09+l*.134*sin(PI*i/9)),.25);tube(b,ivory,path1.map(([x,y,z])=>[x,y,z+.45]),.2)}

 const pos=d.pos, at=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z],mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
 // surface helpers for bespoke builds: the section of a loft at height y, a point on its front, and its back
 const rowAt=(rows,y)=>{let i=0;while(i<rows.length-2&&rows[i+1][0]<y)i++;const [y0,w0,l0,z0=0]=rows[i],[y1,w1,l1,z1=0]=rows[i+1],t=max(0,min(1,(y-y0)/(y1-y0||1)));return [w0+(w1-w0)*t,l0+(l1-l0)*t,z0+(z1-z0)*t]};
 const zOn=(rows,p,x,y)=>{const [w,l,zo]=rowAt(rows,y),c=pow(min(1,abs(x)/w),1/p),sn=sqrt(max(0,1-c*c));return zo+l*pow(sn,p)};
 const zBack=(rows,y)=>{const [,l,zo]=rowAt(rows,y);return zo-l};
 // a five-finger hand: W the wrist, d where the fingers point, u toward the index finger, p the way the palm faces
 function hand5(b,c,W,s,d,u,p,k=1,nailC){
  const ad=(q,v,m)=>[q[0]+v[0]*m,q[1]+v[1]*m,q[2]+v[2]*m];
  const P=ad(W,d,3.6*k),ax=i=>abs(d[i])*4.4*k+abs(u[i])*3.9*k+abs(p[i])*1.5*k;
  ball(b,c,P[0],P[1],P[2],ax(0),ax(1),ax(2),0,14);
  many(4,i=>{const len=[6.6,7.4,7,5.6][i]*k,rr=[.82,.86,.82,.7][i]*k,base=ad(ad(P,d,3.4*k),u,(1.6-1.1*i)*k);
   const m1=ad(ad(base,d,len*.42),p,len*.08),m2=ad(ad(base,d,len*.76),p,len*.22),tip=ad(ad(base,d,len),p,len*.36);
   ball(b,shade(c,1.06),...ad(base,p,-.3*k),rr*1.05,rr*1.05,rr*1.05,0,8);
   tube(b,c,[base,m1,m2,tip],[rr,rr*.94,rr*.86,rr*.7],1,0,9);
   if(nailC!=null)ball(b,nailC,...ad(ad(tip,p,-rr*.5),d,-rr*.3),rr*.6,rr*.6,rr*.6,0,6)});
  const tb=ad(ad(W,d,1.6*k),u,2.4*k),tt=ad(ad(ad(tb,d,3.6*k),u,1.8*k),p,1.6*k);
  tube(b,c,[tb,mix(tb,tt,.5),tt],[1.25*k,1.05*k,.85*k],1,0,9)
 }
 // Bespoke humans are authored on the Facelings skeleton (centimetres, +Z forward). fitRig carries each part
 // to its own bone on the skeleton being built and scales it to that skeleton, so one careful body fits many rigs.
 const REF={hips:[0,91,0],torso:[0,91,0],head:[0,155,1],jaw:[0,161,8],brow:[0,168,11],armL:[18,138,0],foreL:[21,106,-3],armR:[-18,138,0],foreR:[-21,106,-3],legL:[9,89,0],shinL:[9,47,2],legR:[-9,89,0],shinR:[-9,47,2]};
 function fitRig(o={}){
  const k=(pos.head[1]-pos.hips[1])/64,kx=abs(pos.armL[0])/18;
  warp=bones.map(b=>{const r=REF[b],q=pos[b];if(!r||!q)return null;
   const sc=o[b]||o[b.replace(/[LR]$/,'')]||(/^(torso|hips|arm|fore)/.test(b)?[kx,k,(kx+k)/2]:[k,k,k]);
   return [...q,...r,...sc,b==='torso'?pos.armL[2]:0]})
 }
 // fitK: per-segment scales so upper arms end at the elbow bone and the feet land on the floor
 const fitK=(floor=1)=>{const k=(pos.head[1]-pos.hips[1])/64,kx=abs(pos.armL[0])/18,ka=(pos.armL[1]-pos.foreL[1])/32,kl=(pos.legL[1]-pos.shinL[1])/42,ks=floor?pos.shinL[1]/47:k;
  return {arm:[kx,ka,(kx+ka)/2],fore:[kx,ka,(kx+ka)/2],leg:[k,kl,k],shin:[k,ks,k]}};
 const legsOf=s=>{const f=s>0?'L':'R';return {l:'leg'+f,k:'shin'+f,D:[s*9,89,0],K:[s*9.3,47,2],A:[s*9.6,8,.5]}};
 const armsOf=s=>{const f=s>0?'L':'R';return {a:'arm'+f,f:'fore'+f,A:[s*17,137,0],F:[s*20.6,106,-2.5],Wr:[s*21.6,81,1]}};
 function trousers(c,crease=1){side(s=>{const {l,k,D,K,A}=legsOf(s);
  limb(l,c,D,K,7.8,5.8);limb(k,c,K,A,5.7,4.6);
  if(crease){line(l,shade(c,1.35),at(D,0,-8,7.6),at(K,0,2,5.8),.22);line(k,shade(c,1.35),at(K,0,-1,5.7),at(A,0,4,4.7),.22)}
  tube(k,shade(c,.8),[at(A,0,1.5,0),at(A,0,3.5,0)],[4.9,4.7],1,0,16)})}
 function oxfords(c,lace,q=1){side(s=>{const {k,A}=legsOf(s);
  loft(k,c,[[0,4.4*q,11.4*q,4,A[0]],[1.5,4.6*q,11.8*q,4.2,A[0]],[4.4,4.3*q,10.6*q,3.8,A[0]],[7,3.4*q,6.6*q,2,A[0]],[8.4,2.6*q,3.6*q,.8,A[0]]],.55);
  hoop(k,shade(c,.4),A[0],1,4.2,4.65*q,11.85*q,.5);
  if(lace!=null)many(4,i=>line(k,lace,[A[0]-1.8,6.2-i*.45,8.6+i*1.7],[A[0]+1.8,6.2-i*.45,8.6+i*1.7],.22));
  ball(k,0xffffff,A[0]-1.2,3.6,4+11*q,.6,.4,.6,.5,6)})}
 function sleevesOf(c,skin,o={}){side(s=>{const {a,f,A,F,Wr}=armsOf(s),w=o.w||1,hc=o.glove!=null?o.glove:skin;
  ball(a,o.pad!=null?o.pad:c,s*16.5,136.5,0,6.6*w,5.2*w,6.6*w,0,16);
  limb(a,c,A,F,5.5*w,4.8*w);line(a,shade(c,.62),at(A,s*5*w,-3,0),at(F,s*4.4*w,2,0),.18);
  limb(f,c,F,at(Wr,0,3.5,0),4.8*w,4.3*w);
  if(o.cuff!=null)tube(f,o.cuff,[at(Wr,0,3.8,0),at(Wr,0,1.6,0)],[4.2*w,4*w],1,0,16);
  if(o.glove!=null)tube(f,o.glove,[at(Wr,0,2.8,0),at(Wr,0,.2,0)],[3.9,3.5],1,0,16);
  hand5(f,hc,Wr,s,[0,-1,0],[0,0,1],[-s,0,0],o.k||1,o.nail);
  if(o.each)o.each(s,a,f,A,F,Wr)})}
 const HEAD=[[150,5,5.6,1.8],[153.5,6.4,7.8,2.6],[157.5,7.4,9,2.8],[162,7.8,9.5,2.4],[167,7.9,9.6,1.8],[171.5,7.5,9.1,1.1],[175,6.1,7.6,.6],[177.2,3.8,4.8,.4],[178.1,.4,.5,.3]];
 const hzOf=(x,y)=>zOn(HEAD,.88,x,y);
 function noseOf(c,q=1){
  tube(H,c,[[0,168,hzOf(0,168)-.4],[0,165,hzOf(0,165)+.5*q],[0,162.4,hzOf(0,162.4)+1.8*q]],[1,1.15,1.4*q],1,0,10);
  side(s=>ball(H,shade(c,.45),s*.75,161.3,hzOf(.75,161.3)+1.1*q,.42,.22,.32,0,6))}
 function earsOf(c){side(s=>{ball(H,c,s*7.9,165,1.4,1.3,3,2.2,0,12);ball(H,shade(c,.6),s*8.4,164.8,1.8,.5,2,1.3,0,10)})}
 function eyesOf(o){side(s=>{const x=s*(o.x||3.4)+(o.dx||0),y=(o.y||166.6)+(o.dy||0),r=o.r||1.3,z=hzOf(x,y)-r*.5,sk=o.skin;
  if(o.socket!==0)ball(H,shade(sk,.62),x,y,z-.2,r*1.4,r*1.1,r*.8,0,14);
  ball(H,o.white||0xe2ddd2,x,y,z,r,r*.9,r,o.glow||0,16);
  if(o.iris!=null){ball(H,o.iris,x,y-.05,z+r*.8,r*.6,r*.6,r*.26,o.glow||0,14);ball(H,0x050505,x,y-.05,z+r*.92,r*.26,r*.26,r*.1,0,8);ball(H,0xffffff,x-r*.15,y+r*.2,z+r*1.02,r*.08,r*.08,r*.05,1,6)}
  tube(H,shade(sk,.82),path(10,t=>{const a=PI*(.05+.9*t);return [x+r*1.12*cos(a),y+r*.75*sin(a)+r*(o.lid||.05),z+r*(.55+.3*sin(PI*t))]}),r*.24,1,0,6);
  if(o.brow!=null)tube(pos.brow?'brow':H,o.brow,path(6,t=>[x+s*r*(-1+2.2*t),y+r*2+.3*sin(PI*t)-(o.frown||0)*s*(t-.5),hzOf(x,y+r*2)+.3]),o.bw||.38,1,0,5)})}
 function lipsOf(c,w=2.6,y=157.4,smile=0){const b=pos.jaw?'jaw':H;
  tube(b,c,path(10,t=>{const x=-w+2*w*t;return [x,y+smile*pow(abs(x)/w,2)-.25*sin(PI*t),hzOf(x,y)+.25]}),.34,1,0,6);
  tube(b,shade(c,1.12),path(10,t=>{const x=-w*.8+1.6*w*t;return [x,y-.75-.35*sin(PI*t)+smile*.5*pow(abs(x)/w,2),hzOf(x,y-.8)+.2]}),.38,1,0,6)}
 const neckOf=c=>limb('torso',c,[0,138,1.2],[0,153,2],5,4.6);
 // cloth that follows a loft's front: vertical strips side by side, so it reads as a hanging panel with soft pleats
 function panel(b,c,rows,p,wf,y0,y1,lift=.35,n=12){many(n+1,(i)=>{const f=2*i/n-1;
  tube(b,shade(c,.93+.1*(i%2)),path(10,u=>{const y=y0+(y1-y0)*u,x=wf(y)*f;return [x,y,zOn(rows,p,x,y)+lift]}),path(10,u=>wf(y0+(y1-y0)*u)/n*1.2),.3,0,5)})}
 const soot=0x191a22,coal=0x0d0b14,brass=0xb78446,flame=0xff5229,ice=0x63f9fb,cream=0xf4d595,plum=0x571735,teal=0x176269;
 // Closed lofts with independently offset, fluted superelliptic sections.
 // Sections run bottom to top: height, width, depth, depth offset, lateral offset.
 function loft(b,c,rows,power=1,pleat=0,e=0,n=32){
  let start=begin(b,c,e),sg=v=>Math.sign(v)*pow(abs(v),power);
  function sample(i,j){
   let [y,w,l,z=0,x=0]=rows[i],a=tau*j/n,k=1+pleat*cos(a*8);
   return V(x+w*sg(cos(a))*k,y,z-l*sg(sin(a))*k)
  }
  rows.forEach((row,i)=>{many(n,j=>{
   let p=sample(i,j),normal=sample(i,j+1).sub(sample(i,j-1)).cross(sample(min(rows.length-1,i+1),j).sub(sample(max(0,i-1),j))).normalize();
   pt(p,normal,.79+.2*i/rows.length+.06*cos(j*tau*8/n))
  });if(i)strip(start+(i-1)*n,n)});
  let last=start+n*(rows.length-1);for(let j=1;j<n-1;j++)idx.push(start,start+j+1,start+j,last,last+j,last+j+1)
 }
 function block(b,c,x,y,z,w,h,l,e=0){
  let bevel=min(w,h,l)*.18;
  loft(b,c,[[y-h,w-bevel,l-bevel,z,x],[y-h+bevel,w,l,z,x],[y+h-bevel,w,l,z,x],[y+h,w-bevel,l-bevel,z,x]],.16,0,e,24)
 }
 function hoop(b,c,x,y,z,w,l,r,e=0){tube(b,c,path(40,t=>[x+w*cos(tau*t),y,z+l*sin(tau*t)]),r,1,e)}
 function wire(b,c,p,q,r,drop,e=0){tube(b,c,path(16,t=>at(mix(p,q,t),0,-drop*sin(t*PI))),r,1,e)}
 function crown(b,y,z,r,c=gold){
  hoop(b,c,0,y,z,r,r,1.8);
  many(9,(i,t)=>{let a=t*tau,x=r*sin(a),v=r*cos(a);
   spike(b,c,[x,y-1,z+v],[x*1.23,y+r*(i%2?.77:1.22),z+v*1.23],r*.35,0,0,.33);
   ball(b,i%2?ice:red,x,y+1,z+v,r*.12,r*.16,r*.12,.7)})
 }
 function limb(b,c,p,q,r,w,flat=1){
  tube(b,c,[p,mix(p,q,.21),mix(p,q,.56),mix(p,q,.86),q],[r*.84,r*1.11,(r+w)*.51,w*.91,w],flat,0,16);
  ball(b,c,...p,r*.86,r*.9,r*.86)
 }
 function digits(b,c,p,s,k,hook=0){
  ball(b,c,...p,3.7*k,5*k,2.6*k);
  many(5,i=>{let a=i-2,len=[6,10,12,10,8][i]*k;
   let q=at(p,s*a*2.35*k,-len,2*k+hook);
   tube(b,c,[at(p,s*a*k,0,0),at(p,s*a*2*k,-len*.55,k),q,at(q,-s*k, -1.5*k,2*k)],[1.36*k,1.02*k,.82*k,.32*k]);
   if(hook)spike(b,ivory,q,at(q,-s*2*k,-3*k,3*k),k)})
 }
 function ribs(b,c,y,z,w,h,n){
  side(s=>many(n,(i,t)=>{let r=w*(1-.26*t);
   tube(b,c,[[s*2,y-h*t,z-r*.52],[s*r*.78,y-h*t+2,z-r*.31],[s*r,y-h*t,z+r*.13],[s*r*.65,y-h*t-4,z+r*.62],[s*2,y-h*t-5,z+r*.7]],[2,2.5,2.1,1.6,.6],.72)}))
 }
 function clock(b,y,z,r){
  ball(b,soot,0,y,z,r,r,r*.29);ring(b,brass,0,y,z+2,r,r,r*.095);
  many(12,(i,t)=>{let p=a=>[sin(t*tau)*a*r,y+cos(t*tau)*a*r,z+r*.23];
   line(b,cream,p(.91),p(i%3?.77:.6),r*.035,1)});
  tube(b,white,[[-r*.43,y+r*.31,z+r*.32],[0,y,z+r*.32],[r*.24,y+r*.78,z+r*.32]],r*.04,1,1);
  ball(b,flame,0,y,z+r*.35,r*.091)
 }
 function wing(b,c,p,s,w,h,pattern){
  // Overlapping flight feathers with curved leading edges and individual shafts.
  many(18,(i,t)=>{let q=at(p,s*w*(1-.73*t),h*(.62-1.5*t),-w*t*.55);
   let m=at(mix(p,q,.53),s*4,h*.2,2);
   tube(b,shade(c,1.18-.64*t),[p,m,at(q,0,2,-1),q],[2,w*.119,w*.057,.04],.19,0,10);
   tube(b,pattern,[at(p,0,0,1),at(m,0,0,1),q],.29)});
  tube(b,c,[p,at(p,s*w*.41,h*.47,1),at(p,s*w,h*.62,0)],[4,3,.2])
 }

 // shoulder breadth, sleeve weight, tunic, lower garment, face, focal colour, head radius
 const cast={
 }[id];
 const is=(...names)=>names.includes(id);
 if(cast){
  const [bulk,r,coat,pants,skin,accent,R]=cast;
  const [,y,z]=pos.head,[,waist]=pos.hips,[shoulder,sy,sz]=pos.armL,w=shoulder*bulk;
  const hem=waist-6,hook=is('dullers','wretches','camocrawlers','leggers','chupavidas','numbed','wraiths','dentists');
  const dress=is('mother','spokeslady','anna','dollface','housekeeper','wraiths','chupavidas','transporter','marykline');
  const hands={};
  loft(B,coat,[[hem,w*.84,w*.55],[waist+4,w*.74,w*.48],[waist+(sy-waist)*.36,w*.63,w*.43,sz*.37],[sy-12,w*.98,w*.64,sz*.79],[sy-3,w,w*.51,sz],[sy+3,w*.73,w*.39,sz],[sy+6,R*.52,R*.48,z]],hook?.95:.68,.023);
  limb(B,skin,[0,sy,sz],[0,y+6,z],R*.56,R*.41);
  if(dress)mantle('hips',coat,waist+5,0,w*.79,waist-(is('wraiths','chupavidas')?28:7),w*1.88,accent,16,hook?21:4,.78);
  else if(pos.legL)ball('hips',pants,0,waist-3,0,w*.78,r+6,w*.49);
  side(s=>{
   let suffix=s>0?'L':'R',a='arm'+suffix,f='fore'+suffix,l='leg'+suffix,k='shin'+suffix,A=pos[a],F=pos[f];
   let glove=is('animations','bellhopper','gamemaster','puzzlemaker','dollface')?white:is('hazmat','tvheads','housekeeper','mib')?soot:skin;
   const reach=is('cameraman','hazmatheadless')?at(F,s*2,7,34):is('mother','camocrawlers','scarecrows')?at(F,s*34,-10,5):at(F,s*(hook?9:3),-max(14,(A[1]-F[1])*.91),hook?14:6);
   hands[s]=reach;
   let fabric=is('gamemaster','puzzlemaker')&&s<0?gold:coat;
   limb(B,fabric,[s*w*.63,sy-4,sz],A,r*1.26,r*.94);
   limb(a,fabric,A,F,r,r*.76);
   if(!hook&&r>3){
    // Gussets, articulated elbow folds and a stitched outside seam.
    for(let t of [.68,.78,.9])tube(a,shade(fabric,.74),[mix(A,F,t-.047),mix(A,F,t)],[r*(1.14-.31*t),r*(1.07-.31*t)],1,0,13);
    line(a,shade(fabric,1.63),at(A,s*r*.84,0,1),at(F,s*r*.69,0,1),.31)
   }
   limb(f,hook?skin:fabric,F,reach,r*.86,r*.62);
   tube(f,accent,[mix(F,reach,.78),mix(F,reach,.9)],[r*.84,r*.91],1,0,16);
   digits(f,glove,reach,s,is('animations')?1.69:hook?1.43:max(.64,r*.165),hook?3:0);
   if(!pos[l])return;
   let D=pos[l],K=pos[k],ankle=[K[0]+s*2,6,0],thigh=min(abs(D[0])*.92,r*1.12+2);
   if(!dress){
    limb(l,pants,D,K,thigh,thigh*.68);
    limb(k,pants,K,ankle,thigh*.74,thigh*.49);
    if(!hook)tube(k,shade(pants,.63),[mix(K,ankle,.58),ankle],[thigh*.88,thigh*.63],1,0,14)
   }
   if(!is('transporter','chupavidas','mother')){
    let boot=is('animations')?9:thigh*.78;
    loft(k,hook?skin:ink,[[.4,boot,boot*1.9,5,ankle[0]],[3,boot*1.05,boot*2,5,ankle[0]],[7,boot*.83,boot*1.78,5,ankle[0]],[12,boot*.67,boot,0,ankle[0]]],.66);
    if(hook)many(3,i=>spike(k,ivory,at(ankle,(i-1)*2,-2,6),at(ankle,(i-1)*4,-5,19),1.45))
   }
  });
  if(is('facelings','gentleman','stalkers','pirateclark','mib','redhead','bellhopper','headlesshunter','spokeslady','tvheads','transporter')){
   lapels(sy+1,sz+w*.58,w*.69,shade(coat,1.55),accent);
   tube(B,accent,[[0,sy+4,sz+6],[0,sy-7,sz+w*.68],[0,sy-24,sz+w*.52]],[4,1.8,3],.3);
   side(s=>studs(B,accent,[s*w*.4,sy-17,sz+w*.63],[s*w*.33,waist+6,w*.45],5,.82))
  }
  const Y=y+R*.83,Z=z+R*.95;
  const organic=!is('tvheads','headlesshunter','hazmat','gamemaster','puzzlemaker','cameraman');
  if(organic){
   loft(H,skin,[[y-R*.28,R*.27,R*.44,z+R*.19],[y,R*.6,R*.76,z+R*.12],[Y-R*.32,R*.96,R*.99,z],[Y+R*.24,R,R,z],[Y+R*.74,R*.86,R*.85,z-1],[Y+R,R*.53,R*.64,z-1],[Y+R*1.13,.2,.3,z-1]],is('scarecrows','animations','partyhost','husks')?.76:.94,.008);
  }
  if(is('marykline','anna','spokeslady','pirateclark','mib','bellhopper','dentists','redhead','stalkers','tagalongs','numbed','shocker')){
   tube(H,shade(skin,.9),[[0,Y+R*.21,Z-1],[0,Y-R*.1,Z+2],[0,Y-R*.23,Z+2.4]],[R*.13,R*.14,R*.19],.89);
   side(s=>{
    ball(H,skin,s*R*.94,Y-R*.13,z,2,3,1.5);
    tube(H,shade(skin,.7),[[s*R*.81,Y,z+R*.55],[s*R*.56,Y-R*.16,Z],[s*R*.22,Y-R*.11,Z+.36]],[.14,.55,.07])
   })
  }
  if(is('gentleman','bellhopper','stalkers','mib','marykline','redhead','tvheads','pirateclark','spokeslady','housekeeper','facelings','hazmat','tagalongs','hazmatheadless')){
   hoop(B,shade(coat,.55),0,waist+4,0,w*.77,w*.51,2);
   block(B,accent,0,waist+4,w*.54,3.8,2.5,.72);
   side(s=>{let p=[s*w*.48,waist+12,w*.41];tube(B,shade(coat,.55),[at(p,-4,0,0),at(p,4,1,0)],1.33,.56)})
  }
  function pair(c,size=.21,glow=1){side(s=>eye(H,s*R*.44,Y+R*.12,Z-.03*R,size*R,c,glow))}
  function hair(c,len){
   many(41,(i,t)=>{let a=.92+4.45*t,u=sin(a),v=cos(a),h=len*(.74+.26*rnd());
    tube(H,shade(c,.69+rnd()*.48),[[0,Y+R, z],[R*u*.84,Y+R*.86,z+R*v],[R*u*1.05,Y,z+R*v*1.16],[R*u*1.21,Y-h*.63,z+R*v*1.4],[R*u*1.12+sin(i)*3,Y-h,z+R*v*1.5+4]],[2,3.3,2.4,1.7,.08],.66)});
  }
  function hat(c,width,height){
   let top=Y+R*.85;
   loft(H,c,[[top-1,width,width*.76,z],[top+1,width,width*.76,z],[top+2,R*1.12,R,z],[top+height,R*.92,R*.91,z-2],[top+height+1,1,1,z]]);
   hoop(H,accent,0,top+4,z,R*1.12,R,1.35)
  }
  function grin(c,depth=.22){
   tube(H,c,path(18,t=>[(t-.5)*R*1.27,Y-R*.34-R*depth*sin(PI*t),Z+R*(sin(t*PI)*.17-.17)]),R*.052)
  }
  switch(id){

  default:throw Error('Unfinished costume '+id)
  }
 }else switch(id){
 case 'facelings':{
  // FACELINGS. An ordinary office worker: navy suit, white shirt, red tie, a staff pass, polished shoes.
  // Everything is right except the face. There isn't one: just smooth skin, a nose that never finished, and ears.
  const skin=0xb98f74,suit=0x1d2638,shirt=0xdcd9cf,tie=0x7e1a20,slack=0x262a33,shoe=0x22160f,hairC=0x2e2016;
  const JR=[[86,16.2,11,0],[94,15.6,10.6,.4],[104,15.4,10.4,.8],[116,16.6,10.8,1],[128,18,10.8,.6],[135,18.4,10,0],[139.5,15,8,0],[142,7,6,.6]];
  const jz=(x,y)=>zOn(JR,.8,x,y);
  // shoes, trousers with a pressed crease
  side(s=>{
   const l='leg'+(s>0?'L':'R'),k='shin'+(s>0?'L':'R'),D=[s*9,89,0],K=[s*9.3,47,2],A=[s*9.6,8,.5];
   limb(l,slack,D,K,7.8,5.8);limb(k,slack,K,A,5.7,4.6);
   line(l,shade(slack,1.35),at(D,0,-8,7.6),at(K,0,2,5.8),.22);line(k,shade(slack,1.35),at(K,0,-1,5.7),at(A,0,4,4.7),.22);
   tube(k,shade(slack,.8),[at(A,0,1.5,0),at(A,0,3.5,0)],[4.9,4.7],1,0,16);
   loft(k,shoe,[[0,4.4,11.4,4,A[0]],[1.5,4.6,11.8,4.2,A[0]],[4.4,4.3,10.6,3.8,A[0]],[7,3.4,6.6,2,A[0]],[8.4,2.6,3.6,.8,A[0]]],.55);
   hoop(k,0x0c0806,A[0],1,4.2,4.65,11.85,.5);
   many(4,i=>line(k,0x0c0806,[A[0]-1.8,6.2-i*.45,8.6+i*1.7],[A[0]+1.8,6.2-i*.45,8.6+i*1.7],.22));
   ball(k,0xffffff,A[0]-1.2,3.6,15,.6,.4,.6,.5,6)
  });
  loft('hips',slack,[[80,14.8,10],[87,15.4,10.4],[93,15.2,10.2]],.75);
  hoop('hips',0x14100c,0,92,.2,15.4,10.5,1.1);block('hips',0x9a9488,0,92,10.6,1.8,1.3,.4);
  // the jacket: closed body, a V of shirt and tie, lapels, two buttons, pocket flaps, a white pocket square
  loft('torso',suit,JR,.8,.004);
  many(9,(i,t)=>{const y=137-t*21,w=5.6-t*5.2;block('torso',shirt,0,y,jz(0,y)+.15,w,1.35,.25)});
  ball('torso',tie,0,137.5,jz(0,137.5)+.9,1.6,1.4,.9,0,10);
  tube('torso',tie,path(8,t=>{const y=136-t*21;return [0,y,jz(0,y)+.55]}),path(8,t=>1.1+1.5*t),.3,0,8);
  line('torso',shade(tie,.6),[0,135,jz(0,135)+.9],[0,116,jz(0,116)+.75],.12);
  side(s=>{
   spike('torso',shade(suit,1.18),[s*6.8,139,jz(s*6.8,139)+.4],[s*.6,115,jz(.6,115)+.5],3,.5,0,.22);
   line('torso',shade(suit,.6),[s*6.2,139,jz(s*6.2,139)+.6],[s*.7,116,jz(.7,116)+.6],.16);
   spike('torso',shirt,[s*1.5,141.2,jz(1.5,141)+.4],[s*5.6,137.8,jz(5.6,138)+.9],1.7,0,0,.3);
   block('torso',shade(suit,.85),s*10,100,jz(s*10,100)+.25,5,.9,.4);
   line('torso',shade(suit,.6),[s*14.6,134,jz(s*14.6,134)],[s*16,104,jz(s*16,104)-1],.18)
  });
  [111,103].forEach(y=>{ball('torso',0x0d0f16,0,y,jz(0,y)+.3,.85,.85,.35,0,8);ball('torso',0x3a3f4a,0,y,jz(0,y)+.55,.4,.4,.12,0,6)});
  block('torso',shade(suit,.85),-9.5,125,jz(-9.5,125)+.25,3.4,.6,.35);block('torso',0xf0eee6,-9.5,126.2,jz(-9.5,126)+.4,2.4,.9,.2);
  // the staff pass on a red lanyard: a photo where the face should be, and the photo is blank too
  tube('torso',0x8a1c1c,path(10,t=>{const x=-6+12*t,y=140-9*sin(PI*t)-3*t;return [x*.9,y,jz(x*.9,y)+1.1]}),.22,1,0,5);
  block('torso',0xf2f0ea,3.6,126,jz(3.6,126)+1.4,2.6,3.6,.2);block('torso',0xc9b8a8,3.6,127.2,jz(3.6,127)+1.65,1.6,1.8,.08);block('torso',0x1a1a1a,3.6,123.5,jz(3.6,123.5)+1.65,1.9,.25,.06);
  // arms and hands
  side(s=>{
   const a='arm'+(s>0?'L':'R'),f='fore'+(s>0?'L':'R'),A=[s*17,137,0],F=[s*20.6,106,-2.5],Wr=[s*21.6,81,1];
   ball('torso',suit,s*16.5,136.5,0,6.6,5.2,6.6,0,16);
   limb(a,suit,A,F,5.5,4.8);
   line(a,shade(suit,.62),at(A,s*5,-3,0),at(F,s*4.4,2,0),.18);
   limb(f,suit,F,at(Wr,0,3.5,0),4.8,4.3);
   tube(f,shirt,[at(Wr,0,3.6,0),at(Wr,0,1.6,0)],[4.1,3.9],1,0,16);ball(f,0x9a9488,Wr[0]+s*.4,Wr[1]+2.4,Wr[2]+3.8,.5,.5,.4,0,6);
   tube(f,shade(suit,.7),[at(F,0,-1,0),at(F,0,-2.4,0)],[5,4.9],1,0,16);
   hand5(f,skin,Wr,s,[0,-1,0],[0,0,1],[-s,0,0],1,0xd8a892)
  });
  // neck, collar
  limb('torso',skin,[0,138,1.2],[0,153,2],5,4.6);
  hoop('torso',shirt,0,141.5,1.2,5.6,5.4,.8);
  // the head: smooth, faceless; a nose bridge that stops, a soft chin, ears, a side-parted haircut
  const HR=[[150,5,5.6,1.8],[153.5,6.4,7.8,2.6],[157.5,7.4,9,2.8],[162,7.8,9.5,2.4],[167,7.9,9.6,1.8],[171.5,7.5,9.1,1.1],[175,6.1,7.6,.6],[177.2,3.8,4.8,.4],[178.1,.4,.5,.3]];
  const hz=(x,y)=>zOn(HR,.88,x,y);
  loft(H,skin,HR,.88,0,0,40);
  tube(H,skin,[[0,168,hz(0,168)-.4],[0,165,hz(0,165)+.5],[0,163,hz(0,163)+.9]],[1.1,1.2,1.15],1,0,10);
  side(s=>{
   ball(H,skin,s*7.9,165,1.4,1.3,3,2.2,0,12);ball(H,shade(skin,.6),s*8.4,164.8,1.8,.5,2,1.3,0,10)});
  loft(H,hairC,[[163,8.2,9.2,.8],[168,8.4,9.9,1.1],[172,8,9.6,.9],[175.4,6.6,8,.5],[177.6,4.4,5.4,.3],[178.7,1,1.2,.2]],.86);
  side(s=>tube(H,hairC,[[s*7.8,169,3],[s*7.9,165.5,4.2],[s*7.8,163.5,4.4]],[1.2,.9,.5],1,0,8));
  many(16,(i,t)=>{const x=-6.5+t*13,y=173.4-1.2*sin(t*PI);tube(H,shade(hairC,.8+.4*rnd()),[[x,y+2,hz(x,y)-1.4],[x+1.6,y,hz(x,y-1)+.2],[x+3,y-1.4,hz(x,y-2)+.1]],[.9,.7,.15],1,0,6)});
  line(H,shade(hairC,.5),[-3.2,178.2,3],[-3.6,175,8.6],.25);
  break;
 }
 case 'stalkers':{
  // STALKERS. An ordinary person in a hoodie, hood up, hands at their sides. The eyes are open, all the way, and they stay open.
  const skin=0xb08a74,hood=0x2e3428,jean=0x34445a,shoe=0xd8d6cc,hairC=0x1e1812;
  const TRr=[[87,15.6,10.4,0],[92,15.8,10.8,.4],[104,16,11,1],[118,16.8,11.2,1.2],[130,17.6,10.8,.6],[136,17.2,10,0],[140,13,8.2,.2],[143,7,6.6,.8]];
  const tz=(x,y)=>zOn(TRr,.82,x,y);
  side(s=>{
   const l='leg'+(s>0?'L':'R'),k='shin'+(s>0?'L':'R'),D=[s*9,90,0],K=[s*9.4,48,3],A=[s*9.8,9,.5];
   limb(l,jean,D,K,8,6.2);limb(k,jean,K,A,6.2,5.2);
   line(l,shade(jean,1.5),at(D,s*7.6,-4,0),at(K,s*6,1,0),.2);line(k,shade(jean,1.5),at(K,s*6,-1,0),at(A,s*5.2,4,0),.2);
   tube(l,shade(jean,.8),path(5,t=>{const p=mix(D,K,.8);return [p[0]+s*6*cos(PI*(.3+.4*t)),p[1]+(t-.5)*1.5,p[2]+6*sin(PI*(.3+.4*t))]}),.25,1,0,5);
   tube(k,shade(jean,.75),[at(A,0,1,0),at(A,0,4.5,0)],[5.6,5.4],1,0,16);
   loft(k,shoe,[[0,4.8,12,4.4,A[0]],[2.4,5,12.4,4.6,A[0]],[5.2,4.6,11.2,4,A[0]],[8.4,3.8,7.4,2,A[0]],[10,3,4.4,.6,A[0]]],.5);
   loft(k,0x8a8a84,[[-.2,4.9,12.1,4.4,A[0]],[1.6,5.05,12.45,4.6,A[0]]],.5);
   many(5,i=>line(k,0x6a6a66,[A[0]-1.9,7.8-i*.5,7.8+i*1.4],[A[0]+1.9,7.8-i*.5,7.8+i*1.4],.24));
   tube(k,0x2a5a8a,path(8,t=>[A[0]+s*4.9,3+2*sin(PI*t),-2+11*t]),.35,1,0,5)
  });
  loft('hips',jean,[[82,15,10],[88,15.6,10.6],[92,15.8,10.8]],.75);
  // the hoodie: a slouched body, ribbed hem, kangaroo pocket, drawstrings, the hood up
  loft('torso',hood,TRr,.82,.006);
  tube('torso',shade(hood,.8),path(32,t=>[17.2*cos(t*tau),88.5,.2-11.2*sin(t*tau)]),1.6,.5,0,6);
  many(28,(i,t)=>{const a=t*tau;line('torso',shade(hood,.65),[16.6*cos(a),87,-10.9*sin(a)],[16.6*cos(a),90.2,-10.9*sin(a)],.16)});
  { const pts=[[-10,92],[-8,106],[8,106],[10,92]];
   block('torso',shade(hood,.92),0,99,tz(0,99)+.35,9.2,6.6,.4);
   side(s=>line('torso',shade(hood,.6),[s*9.3,93,tz(s*9.3,93)+.7],[s*7.2,105.6,tz(s*7.2,105.6)+.7],.22));
   line('torso',shade(hood,.6),[-7.2,105.7,tz(0,105.7)+.7],[7.2,105.7,tz(0,105.7)+.7],.22) }
  side(s=>{tube('torso',0xd8d4c8,path(8,t=>{const y=142-24*t;return [s*(2.4+.4*sin(t*5)),y,tz(s*2.4,y)+.8]}),.3,1,0,6);
   ball('torso',0x9a968a,s*2.6,117.6,tz(s*2.6,117.6)+.9,.5,.9,.5,0,6)});
  // arms
  side(s=>{
   const a='arm'+(s>0?'L':'R'),f='fore'+(s>0?'L':'R'),A=[s*17.4,137,0],F=[s*20,107,-2.6],Wr=[s*20.8,82,.8];
   ball('torso',hood,s*16.8,136.2,0,7,5.8,7,0,16);
   limb(a,hood,A,F,6.2,5.6);limb(f,hood,F,at(Wr,0,4,0),5.6,4.8);
   many(3,i=>tube(f,shade(hood,.72),path(6,t=>{const p=mix(F,Wr,.5+i*.1);return [p[0]+s*5.2*cos(PI*(.2+.6*t)),p[1]+.8*sin(PI*t),p[2]+5.2*sin(PI*(.2+.6*t))]}),.25,1,0,5));
   tube(f,shade(hood,.85),[at(Wr,0,4,0),at(Wr,0,1,0)],[4.3,4.1],1,0,16);
   many(14,(i,t)=>{const a=t*tau;line(f,shade(hood,.62),[Wr[0]+4.2*cos(a),Wr[1]+1.2,Wr[2]+4.2*sin(a)],[Wr[0]+4.2*cos(a),Wr[1]+3.8,Wr[2]+4.2*sin(a)],.14)});
   hand5(f,skin,Wr,s,[0,-1,0],[0,0,1],[-s,0,0],1,0xd6aa98)
  });
  limb('torso',skin,[0,138,1],[0,154,2],5,4.7);
  // head
  const HR=[[151,5,5.6,1.8],[154.5,6.4,7.8,2.6],[158.5,7.3,9,2.8],[163,7.7,9.4,2.4],[168,7.8,9.5,1.8],[172.5,7.4,9,1.1],[176,6,7.5,.6],[178,3.7,4.6,.4],[178.8,.4,.5,.3]];
  const hz=(x,y)=>zOn(HR,.88,x,y);
  loft(H,skin,HR,.88,0,0,40);
  // eyes held wide open: whole irises showing, red-rimmed, dark rings under them
  side(s=>{const x=s*3.4,y=166.2,r=1.45,z=hz(x,y)-r*.45;
   ball(H,shade(skin,.55),x,y-.4,z-.3,r*1.55,r*1.5,r*.8,0,14);
   ball(H,0x4a3434,x,y-r*1.25,z+.2,r*1.3,r*.45,r*.5,0,10);
   ball(H,0xe9e4da,x,y,z,r,r,r,0,16);
   many(4,(i,t)=>line(H,0xc0483e,[x+s*r*.98,y+r*(.4-.27*i),z+r*.2],[x+s*r*.5,y+r*(.22-.15*i),z+r*.85],r*.04));
   ball(H,0x4a3a28,x,y,z+r*.8,r*.52,r*.52,r*.24,0,14);ball(H,0x050505,x,y,z+r*.93,r*.22,r*.22,r*.1,0,10);
   ball(H,0xffffff,x-r*.18,y+r*.2,z+r*1.01,r*.09,r*.09,r*.05,1.5,6);
   tube(H,0xb05a50,path(10,t=>{const a=PI*(-.05+1.1*t);return [x+r*1.08*cos(a),y+r*1.08*sin(a),z+r*(.35+.2*sin(PI*t))]}),r*.08,1,0,5);
   tube(H,0xb05a50,path(10,t=>{const a=PI*(.95+1.1*t);return [x+r*1.08*cos(a),y+r*1.08*sin(a),z+r*(.35+.2*sin(PI*t))]}),r*.08,1,0,5);
   tube('brow',shade(hairC,1.4),path(6,t=>[x+s*r*(-1+2.1*t),y+r*1.85+.4*sin(PI*t),hz(x,y+r*1.8)+.2]),.42,1,0,5)});
  tube(H,skin,[[0,167,hz(0,167)-.2],[0,164,hz(0,164)+.8],[0,161.6,hz(0,161.6)+1.9]],[1,1.15,1.45],1,0,10);
  side(s=>ball(H,0x2a1814,s*.8,161,hz(.8,161)+1.5,.5,.3,.4,0,6));
  tube('jaw',0x8a5a50,path(10,t=>[-2.6+5.2*t,157.4-.25*sin(PI*t),hz(0,157.4)+.25]),.32,1,0,6);
  tube('jaw',shade(skin,.8),path(10,t=>[-2.2+4.4*t,156.6-.4*sin(PI*t),hz(0,156.6)+.2]),.25,1,0,6);
  side(s=>{ball(H,skin,s*7.7,166,1.4,1.2,2.8,2,0,12)});
  many(14,(i,t)=>{const x=-6+12*t;tube(H,shade(hairC,.8+.4*rnd()),[[x,173.5,hz(x,173)-1.2],[x+1.2*sin(i),171,hz(x,171)+.3],[x+1.8*sin(i*2),169.2,hz(x,169.5)+.2]],[1,.7,.12],1,0,6)});
  // the hood, up: a rim around the face, a deep fold behind
  loft(H,hood,[[153,9.8,10.4,-3.4],[159,10.6,10.8,-3.2],[166,11,11,-3],[172,10.6,10.8,-3],[177,9,9.6,-2.8],[180.8,5.8,6.6,-2.4],[182.2,1,1.2,-2.2]],.85,.01);
  tube(H,shade(hood,.85),path(26,t=>{const a=PI*(-.1+1.2*t);return [9.9*cos(a),165+15*sin(a),7.4+.8*sin(a)]}),1.5,1,0,8);
  tube(H,shade(hood,.55),[[0,181,-4],[0,176,-12],[0,163,-12.6],[0,152,-10]],.4,1,0,5);
  break;
 }
 case 'tagalongs':{
  // TAGALONGS. Someone you know, more or less: cardigan, collar, glasses, a careful side parting.
  // The smile is wider than a smile goes and the eyes never quite settle on you.
  const skin=0xd0a68a,card=0x8f7436,shirt=0x9fb6cc,trou=0x5a4632,shoe=0x3a2416,hairC=0x4a3424;
  const CR=[[85,15.4,10.4,1],[92,15.2,10.4,1.6],[104,15.2,10.4,2.8],[118,16.2,10.6,3.8],[130,17.4,10.4,4],[137,17.2,9.6,3.8],[141,13.6,8,4],[144,7,6.4,5]];
  const cz=(x,y)=>zOn(CR,.8,x,y);
  side(s=>{
   const l='leg'+(s>0?'L':'R'),k='shin'+(s>0?'L':'R'),D=[s*9,91,0],K=[s*9.3,49,3],A=[s*9.6,8,.5];
   limb(l,trou,D,K,7.8,5.8);limb(k,trou,K,A,5.8,4.8);
   line(l,shade(trou,1.4),at(D,0,-8,7.6),at(K,0,2,5.8),.2);
   tube(k,shade(trou,.8),[at(A,0,1.4,0),at(A,0,3.4,0)],[5,4.8],1,0,16);
   loft(k,shoe,[[0,4.4,11.2,4,A[0]],[1.4,4.5,11.6,4.2,A[0]],[4.2,4.2,10.4,3.8,A[0]],[6.6,3.3,6.6,2.2,A[0]],[7.6,2.6,3.4,.8,A[0]]],.6);
   hoop(k,0x140c08,A[0],.9,4.2,4.55,11.65,.5);
   block(k,shade(shoe,.75),A[0],5.8,10.8,2.6,.4,1.2);block(k,0x6a1a1a,A[0],5.9,12,1.4,.3,.3)
  });
  loft('hips',trou,[[82,14.6,10],[88,15.2,10.4],[93,15,10.4,1]],.75);
  hoop('hips',0x2a1a10,0,92,.8,15.1,10.6,1);block('hips',0xb09a5a,0,92,11.4,1.6,1.1,.3);
  // the cardigan, buttoned but for the top two, over a collared shirt; elbow patches; a pen
  loft('torso',card,CR,.8,.02);
  many(10,(i,t)=>{const y=142-t*16,w=4.4-t*3.6;block('torso',shirt,0,y,cz(0,y)+.2,w,1,.22)});
  side(s=>{spike('torso',shirt,[s*1.2,143.6,cz(1.2,143.6)+.6],[s*5.4,139.6,cz(5.4,139.6)+1.1],1.8,0,0,.3);
   tube('torso',shade(card,.78),path(10,t=>{const y=143-t*55,x=s*(5.2-4.4*min(1,t*3.4));return [x,y,cz(x,y)+.35]}),.55,1,0,6);
   block('torso',shade(card,.9),s*9,100,cz(s*9,100)+.3,4.6,5,.35);line('torso',shade(card,.65),[s*4.4,105,cz(4.4,105)+.7],[s*13.6,105,cz(13.6,105)+.5],.2)});
  [124,114,104,94].forEach(y=>ball('torso',0x3a2a14,.6,y,cz(.6,y)+.5,.85,.85,.35,0,8));
  many(30,(i,t)=>{const a=t*tau;line('torso',shade(card,.7),[15.6*cos(a),84.6,1-10.6*sin(a)],[15.6*cos(a),87.6,1-10.6*sin(a)],.15)});
  line('torso',0x20304a,[-8,132,cz(-8,132)+.4],[-8,137,cz(-8,137)+.6],.4);ball('torso',0xc0c0c0,-8,137.4,cz(-8,137)+.7,.45,.5,.45,0,6);
  side(s=>{
   const a='arm'+(s>0?'L':'R'),f='fore'+(s>0?'L':'R'),A=[s*17.4,139,4],F=[s*21.6,105,2],Wr=[s*22.4,80,4];
   ball('torso',card,s*16.8,138.4,4,6.4,5.4,6.4,0,16);
   limb(a,card,A,F,5.6,5);limb(f,card,F,at(Wr,0,3,0),5,4.4);
   ball(a,shade(card,.6),F[0]+s*.8,F[1]+2,F[2]-3.4,3,4,1.4,0,12);
   tube(f,shade(card,.78),[at(Wr,0,3.2,0),at(Wr,0,.8,0)],[4,3.8],1,0,16);
   hand5(f,skin,Wr,s,[0,-1,0],[0,0,1],[-s,0,0],1,0xe0b8a4)
  });
  limb('torso',skin,[0,140,4.5],[0,156,7],4.9,4.6);
  // the head: neat hair, glasses, a smile pulled too wide
  const HR=[[152,5,5.6,8.8],[155.5,6.4,7.8,9.4],[159.5,7.3,9,9.6],[164,7.7,9.4,9.2],[169,7.8,9.5,8.6],[173.5,7.4,9,7.9],[177,6,7.4,7.4],[179,3.7,4.6,7.2],[179.8,.4,.5,7.1]];
  const hz=(x,y)=>zOn(HR,.88,x,y);
  loft(H,skin,HR,.88,0,0,40);
  side(s=>{const x=s*3.4,y=167,r=1.3,z=hz(x,y)-r*.5;
   ball(H,shade(skin,.6),x,y,z-.2,r*1.4,r*1.1,r*.8,0,14);
   ball(H,0xe2ddd2,x,y,z,r,r*.9,r,0,16);
   ball(H,0x16100c,x+s*r*.12,y-.05,z+r*.82,r*.62,r*.62,r*.26,0,14);
   ball(H,0xffffff,x-r*.1,y+r*.2,z+r*1.02,r*.08,r*.08,r*.05,1,6);
   tube(H,shade(skin,.8),path(10,t=>{const a=PI*(.05+.9*t);return [x+r*1.12*cos(a),y+r*.72*sin(a)+r*.05,z+r*(.55+.3*sin(PI*t))]}),r*.22,1,0,6);
   tube('brow',hairC,path(6,t=>[x+s*r*(-1+2.2*t),y+r*2+.3*sin(PI*t),hz(x,y+r*2)+.3]),.38,1,0,5);
   ring(H,0x1c1612,x,y,hz(x,y)+1.6,2.4,2.1,.22);ball(H,0xcfe0e8,x,y,hz(x,y)+1.5,2.2,1.9,.06,.15,16);
   tube(H,0x1c1612,[[x+s*2.4,y+.3,hz(x,y)+1.4],[s*7.4,y+.6,hz(s*7.4,y)+.6],[s*7.9,y-.4,2+7]],.2,1,0,5);
   ball(H,skin,s*7.7,166,8.8,1.2,2.8,2,0,12)});
  line(H,0x1c1612,[-1,167.3,hz(0,167)+1.9],[1,167.3,hz(0,167)+1.9],.2);
  tube(H,skin,[[0,168,hz(0,168)-.2],[0,165,hz(0,165)+.8],[0,162.6,hz(0,162.6)+1.9]],[1,1.15,1.4],1,0,10);
  // the smile, pulled almost to the ears
  tube('jaw',0x6e2a2a,path(16,t=>{const x=-5.6+11.2*t;return [x,159.4+1.6*pow(abs(x)/5.6,2.2)-.6*sin(PI*t),hz(x,159.4)+.15]}),.42,1,0,6);
  many(12,(i,t)=>{const x=-4.4+8.8*t;block('jaw',0xe8e2d0,x,159.6+1.1*pow(abs(x)/5.6,2.2),hz(x,159.6)+.12,.32,.45,.12)});
  side(s=>tube(H,shade(skin,.78),path(6,t=>[s*(5.6+.8*t),160.8+2.6*t,hz(s*6,161)-.2]),.18,1,0,5));
  loft(H,hairC,[[165,8.2,9.2,8],[170,8.3,9.8,8.2],[174,7.9,9.5,8],[177.2,6.5,7.8,7.6],[179.4,4.4,5.4,7.3],[180.4,1,1.2,7.2]],.86);
  many(18,(i,t)=>{const x=-6.8+t*13.6,y=175-1.4*sin(t*PI);tube(H,shade(hairC,.85+.3*rnd()),[[x-.5,y+2.4,hz(x,y)-1.2],[x+2.2,y+.6,hz(x,y)+.2],[x+3.8,y-.2,hz(x,y)+.1]],[.95,.7,.12],1,0,6)});
  line(H,shade(hairC,.45),[2.6,180,9],[3,176,15.4],.25);
  break;
 }
 case 'shocker':{
  // SHOCKER GHOUL. A dead lineman in a burned navy coverall, reaching out for help, hands open.
  // Where the current went through him the skin split, and the splits still glow yellow.
  const skin=0x5c6470,cov=0x243049,glow=0xffd84a,burn=0x15120f,hat=0xc89a1c;
  const crack=(b,p,len,dir,n=6)=>{let q=p.slice(),pts=[q];for(let i=0;i<n;i++){q=[q[0]+dir[0]*len/n+(rnd()-.5)*1.2,q[1]+dir[1]*len/n+(rnd()-.5)*1.2,q[2]+dir[2]*len/n];pts.push(q)}tube(b,glow,pts,path(n,t=>.42-.3*t),1,2.2,5)};
  const CR=[[86,16,10.8,0],[94,15.8,10.6,.4],[106,15.8,10.6,1],[120,16.8,10.8,1.2],[131,17.6,10.6,.6],[137,17.4,9.8,0],[141,13.4,8,.4],[144,7,6.4,1]];
  const cz=(x,y)=>zOn(CR,.8,x,y);
  side(s=>{
   const l='leg'+(s>0?'L':'R'),k='shin'+(s>0?'L':'R'),D=[s*9,90,0],K=[s*9.4,48,3],A=[s*9.8,9,.5];
   limb(l,cov,D,K,8.2,6.3);limb(k,cov,K,A,6.3,5.4);
   ball(k,shade(cov,.75),K[0],K[1],K[2]+5.4,4.6,5,1.4,0,12);
   tube(k,0xb8b8a8,[at(K,0,-16,0),at(K,0,-14.5,0)],[5.9,5.8],1,.6,16);
   loft(k,0x2a2016,[[0,5.2,12.6,4.6,A[0]],[2.2,5.4,13,4.8,A[0]],[6.4,5,11.6,4,A[0]],[11,5.2,6.4,1,A[0]],[14,5,5.6,.4,A[0]]],.5);
   hoop(k,0x0c0a08,A[0],1,4.8,5.45,13.05,.7);
   if(s>0)ball(l,burn,D[0]+2,70,6.4,3.5,5,1.2,0,12)
  });
  loft('hips',cov,[[82,15.4,10.4],[88,16,10.8],[92,16,10.8]],.75);
  // tool belt: pouches and a pair of pliers
  hoop('hips',0x3a2a1a,0,90,.2,16.4,11.2,1.6);block('hips',0xa8a8a0,0,90,11.6,2,1.6,.4);
  side(s=>{block('hips',0x4a3420,s*12,86,8.6,3.4,4.4,1.8);line('hips',0x2a1c10,[s*9,90,10.2],[s*15,90,7.6],.2)});
  tube('hips',0x9a1a1a,[[-14,88,7],[-14.4,82,8.4]],.6,1,0,6);tube('hips',0x9a1a1a,[[-12.6,88,7.6],[-12.8,82,9]],.6,1,0,6);line('hips',0x8a8a8a,[-13.6,88,7.4],[-13.4,92,7],.5);
  loft('torso',cov,CR,.8,.005);
  // zip, reflective band, name patch, burns, rips
  tube('torso',0x9a9a90,path(10,t=>{const y=86+56*t;return [0,y,cz(0,y)+.3]}),.4,1,0,6);
  tube('torso',0xb8b8a8,path(32,t=>[17.4*cos(t*tau),118,1.2-11.2*sin(t*tau)]),.9,.6,0,8);
  block('torso',0xd8d4c8,8.4,129,cz(8.4,129)+.25,3.4,1.5,.2);many(5,i=>line('torso',0x2a2a40,[6.2+i*1.2,129,cz(8,129)+.5],[6.6+i*1.2,129,cz(8,129)+.5],.15));
  ball('torso',burn,-6.5,107,cz(-6.5,107)-.4,6,7,1.6,0,14);ball('torso',0x3a1e10,-6.5,107,cz(-6.5,107)+.2,4.4,5.2,1,0,12);
  ball('torso',shade(skin,.8),-6.5,107.4,cz(-6.5,107)+.4,3.2,3.8,.8,0,12);
  crack('torso',[-6.5,108,cz(-6.5,108)+1],8,[.4,1,0]);crack('torso',[-6.5,106,cz(-6.5,106)+1],7,[-.6,-1,.1]);crack('torso',[-5,107,cz(-5,107)+1],6,[1,-.2,0],4);
  // arms out in front of him, forearms forward, palms up: he wants you to take his hand
  side(s=>{
   const a='arm'+(s>0?'L':'R'),f='fore'+(s>0?'L':'R'),A=[s*17.6,137,0],F=[s*21.4,107,-2.6],Wr=[s*13.5,104,26];
   ball('torso',cov,s*17,136.4,0,7,5.8,7,0,16);
   limb(a,cov,A,F,6.2,5.6);limb(f,cov,F,mix(F,Wr,.6),5.6,5);
   tube(f,shade(cov,.75),[mix(F,Wr,.58),mix(F,Wr,.62)],[5.4,5.4],1,0,16);
   if(s<0)many(7,(i,t)=>spike(f,cov,[F[0]+s*(-3+t*6),mix(F,Wr,.6)[1]-4.6,mix(F,Wr,.6)[2]-2+t*4],[F[0]+s*(-2.6+t*6),mix(F,Wr,.6)[1]-8-rnd()*3,mix(F,Wr,.66)[2]-1+t*4],1.2,0,0,.3));
   limb(f,skin,mix(F,Wr,.56),Wr,4.4,3.6);
   crack(f,at(mix(F,Wr,.7),0,3.4,0),9,[s*-.3,.1,1],5);crack(f,at(mix(F,Wr,.75),s*3.2,0,0),7,[0,-.3,1],4);
   hand5(f,skin,Wr,s,[0,0,1],[s,0,0],[0,1,0],1.05,0x5a6068)
  });
  limb('torso',skin,[0,138,1.4],[0,154,2],5.2,4.8);
  hoop('torso',cov,0,141.6,1.2,6.4,6,1.2);
  crack('torso',[1.4,146,5.4],7,[.3,1,0],4);
  // the head: grey, hollow-cheeked, eyes lit from inside
  const HR=[[151,5.2,5.8,1.8],[154.5,6.4,7.6,2.6],[158.5,7,8.6,2.8],[163,7.5,9.2,2.4],[168,7.8,9.5,1.8],[172.5,7.4,9,1.1],[176,6,7.4,.6],[178,3.7,4.6,.4],[178.8,.4,.5,.3]];
  const hz=(x,y)=>zOn(HR,.88,x,y);
  loft(H,skin,HR,.88,0,0,40);
  side(s=>{const x=s*3.4,y=166.4,r=1.3,z=hz(x,y)-r*.6;
   ball(H,0x1a1c22,x,y,z-.2,r*1.55,r*1.25,r*.9,0,14);
   ball(H,glow,x,y,z+.2,r*.8,r*.7,r*.6,3,14);ball(H,0xfff6c8,x,y,z+.5,r*.32,r*.28,r*.3,4,10);
   ball(H,shade(skin,.7),s*5.4,160.4,hz(s*5.4,160.4)-.6,2.2,3,1,0,12);
   ball(H,skin,s*7.7,166,1.4,1.2,2.8,2,0,12)});
  tube('brow',shade(skin,.7),path(10,t=>[-6+12*t,169.4+.6*sin(PI*t*2),hz(-6+12*t,169.4)+.3]),.55,1,0,6);
  tube(H,skin,[[0,168,hz(0,168)-.3],[0,165,hz(0,165)+.6],[0,162.4,hz(0,162.4)+1.6]],[1,1.1,1.3],1,0,10);
  ball('jaw',0x120c0c,0,158.2,hz(0,158.2)-.2,2.8,1.4,.8,0,12);
  tube('jaw',shade(skin,.6),path(10,t=>{const a=PI*(1.05+.9*t);return [2.9*cos(a),158.2+1.5*sin(a),hz(0,158.2)+.3]}),.3,1,0,6);
  many(5,(i,t)=>block('jaw',0xb8b098,-1.8+t*3.6,159.3,hz(0,159.3)+.1,.3,.42,.12));
  crack(H,[-3,172,hz(-3,172)+.2],9,[-.4,-1,0],5);crack(H,[4.6,163,hz(4.6,163)+.1],6,[.3,-1,0],4);
  // a cracked, scorched hard hat
  loft(H,hat,[[172,8.6,10,1],[175,8.4,9.8,1],[178.5,7,8.4,.8],[181,4.6,5.6,.6],[182.2,1,1.2,.5]],.9);
  loft(H,hat,[[171.6,10.4,12.4,2.6],[172.6,10.2,12.2,2.6]],.95);
  tube(H,shade(hat,.85),[[0,182,0],[0,180,-6],[0,176,-9.4]],.8,1,0,6);tube(H,shade(hat,.85),[[0,182,1],[0,180.5,6.5],[0,177,9.4]],.8,1,0,6);
  ball(H,0x2a1e10,4,178,6.4,3,2.4,1.4,0,10);line(H,0x0a0806,[3,180,7],[6,175.2,7.8],.25);
  break;
 }
 case 'dullers':{
  // DULLERS. Very tall, very thin, the dull grey of wet concrete. Arms long enough to reach through a wall and across a room.
  // No eyes, just shallow hollows. The mouth hangs a little open.
  const skin=0x3c3d40,dark=0x232427,nail=0x0c0c0e,rag=0x2c2a26;
  const TR=[[132,11,7.6,0],[140,11.6,7.6,0],[150,10.4,7,.6],[160,11,7.4,1.6],[172,14,8.6,3],[184,17.4,9.4,4.4],[194,19,9.4,5.6],[200,18.4,8.4,6.4],[205,12,6.4,7.4],[209,5,4.6,8.6]];
  const tz=(x,y)=>zOn(TR,.85,x,y);
  // legs: knees like knots, long feet
  side(s=>{
   const l='leg'+(s>0?'L':'R'),k='shin'+(s>0?'L':'R'),D=[s*11.4,135,0],K=[s*14.4,72,8],A=[s*15,9,1];
   limb(l,skin,D,K,6.4,3.6);limb(k,skin,K,A,3.8,2.6);
   ball(k,shade(skin,1.08),K[0],K[1],K[2]+2.6,3.4,4.2,2.6,0,12);
   line(l,dark,at(D,s*-3,-20,5),at(K,s*-1,8,3),.35);line(k,dark,at(K,0,-4,3.4),at(A,0,6,2.4),.4);
   loft(k,skin,[[0,4,13,6,A[0]],[2,4.2,13.4,6.2,A[0]],[5,3.4,9,4,A[0]],[8,2.6,4,1.4,A[0]]],.6);
   many(5,i=>{const x=A[0]-3+i*1.5;tube(k,skin,[[x,1.6,17],[x,1.2,20.5],[x,.7,21.6]],[.85,.7,.45],1,0,8);ball(k,nail,x,1.4,21.4,.55,.4,.4,0,6)})
  });
  // a rag knotted round the hips, strips hanging
  loft('hips',rag,[[124,12,8,0],[132,11.8,8.2,0],[138,11.4,7.8,0]],.8,.04);
  many(16,(i,t)=>{const a=t*tau,x=12.2*cos(a),z=-8.2*sin(a);spike('hips',shade(rag,.75+.4*rnd()),[x,127,z],[x*1.05,112-rnd()*12,z*1.05+1],2.6,.6,0,.22)});
  tube('hips',shade(rag,.7),[[-6,133,8.4],[-4.6,130,9.6],[-4,125,9.4]],[1.4,1.1,.6],1,0,7);
  // the body: a caved belly, ribs under the skin, a spine like knuckles
  loft('torso',skin,TR,.85,0,0,36);
  many(7,(i,t)=>side(s=>tube('torso',shade(skin,1.12),path(10,u=>{const y=192-i*4.6-u*5,x=s*(2+u*(15.5-i*.6));return [x,y,tz(x,y)+.15]}),.5-.03*i,1,0,6)));
  many(7,(i,t)=>side(s=>tube('torso',dark,path(10,u=>{const y=190-i*4.6-u*5,x=s*(2.5+u*(15-i*.6));return [x,y,tz(x,y)+.08]}),.22,1,0,5)));
  line('torso',dark,[0,196,tz(0,196)+.1],[0,165,tz(0,165)+.1],.3);
  many(16,(i,t)=>{const y=145+i*3.9;ball('torso',shade(skin,1.1),0,y,zBack(TR,y)+.5,1.4,1.5,1.1,0,8)});
  side(s=>tube('torso',shade(skin,1.1),[[s*2,204,tz(2,204)+.2],[s*10,205,tz(10,204)],[s*17,203,tz(17,202)-1]],.7,1,0,6));
  // arms: shoulders like coat hangers, arms longer than the legs
  side(s=>{
   const a='arm'+(s>0?'L':'R'),f='fore'+(s>0?'L':'R'),A=[s*20,202,7],F=[s*26.6,132,5],Wr=[s*29,66,11];
   ball('torso',skin,s*19,202,7,5,4.4,5,0,14);
   limb(a,skin,A,F,4,3.1);ball(a,shade(skin,1.05),F[0],F[1]+1,F[2]-2,3.4,3.8,3,0,12);
   limb(f,skin,F,Wr,3.2,2.2);line(f,dark,at(F,s*2.6,-6,0),at(Wr,s*1.6,8,0),.3);
   hand5(f,skin,Wr,s,[0,-1,.12],[0,0,1],[-s,0,0],1.55,nail)
  });
  limb('torso',skin,[0,204,8],[0,229,14],4.4,3.8);
  many(5,(i,t)=>line('torso',dark,[-2.6+t*5.2,206,10.6],[-2.2+t*4.4,227,16.8],.2));
  // the head: long, narrow, a smooth dome with two hollows and a slack mouth
  const HR=[[226,4,5,14.6],[230,5.4,7,15.6],[236,6.4,8.4,16],[243,6.8,8.8,15.6],[250,6.6,8.4,14.6],[256,5.6,7.2,13.6],[260,3.6,4.8,13],[261.6,.4,.5,12.8]];
  const hz=(x,y)=>zOn(HR,.9,x,y);
  loft(H,skin,HR,.9,0,0,40);
  side(s=>{ball(H,0x1c1d20,s*2.6,246,hz(s*2.6,246)-.9,1.8,1.4,1,0,12);ball(H,shade(skin,.8),s*2.6,247.4,hz(s*2.6,247.4)-.2,2.2,.6,.6,0,10);
   ball(H,0x1c1d20,s*.6,240.4,hz(.6,240.4)+.2,.35,.6,.3,0,6)});
  ball(H,0x0c0c0e,0,234.6,hz(0,234.6)-.3,1.6,2.6,.8,0,12);
  tube(H,shade(skin,.75),path(12,t=>{const a=tau*t;return [1.7*cos(a),234.6+2.7*sin(a),hz(0,234.6)+.15]}),.3,1,0,6);
  many(4,(i,t)=>line(H,dark,[-4+t*8,253,hz(0,253)+.1],[-3.6+t*7.2,258,hz(0,258)+.1],.18));
  break;
 }
 case 'wraiths':{
  // WRAITHS. A hooded shape of cold grey-green smoke, leaning in. No legs: below the waist it comes apart into wisps.
  // Inside the hood, two pale lights. Thin hands, nothing but bone and skin, reaching from wide sleeves.
  const robe=0x34484c,deep=0x0e1618,bone=0x8a9894,light=0xc8fff4;
  const RR=[[86,16.4,11.4,0],[96,14.6,10,.8],[110,13.4,9.2,2.6],[124,15,9.6,5.4],[136,16.6,9.6,8.4],[144,14.6,8.6,10.8],[149,9.6,7.2,13]];
  const rz=(x,y)=>zOn(RR,1,x,y);
  loft('torso',robe,RR,1,.05,.2);
  many(12,(i,t)=>{const a=t*tau;tube('torso',shade(robe,.75),path(8,u=>{const y=90+50*u,[w,l,zo]=rowAt(RR,y);return [w*1.01*cos(a),y,zo-l*1.01*sin(a)]}),.22,1,.15,5)});
  // the hem comes apart: long tails of smoke curling down and back
  many(26,(i,t)=>{const a=t*tau,r0=15+rnd()*1.6,len=34+rnd()*36,x=r0*cos(a),z=-10.6*sin(a),c=shade(robe,.65+.5*rnd());
   tube('hips',c,path(9,u=>[x*(1-.45*u)+sin(u*5+i)*3,90-len*u,z*(1-.3*u)-14*u*u+cos(u*4+i)*2]),path(9,u=>(2.8+rnd())*(1-u*.92)),1,.3,6)});
  many(10,(i,t)=>{const a=t*tau;tube('hips',shade(light,.5),path(7,u=>[9*cos(a)*(1-u*.5),88-28*u,-6*sin(a)-6*u]),path(7,u=>.7*(1-u)),1,1.2,5)});
  // wide sleeves, ragged at the cuff, and bony hands
  side(s=>{
   const a='arm'+(s>0?'L':'R'),f='fore'+(s>0?'L':'R'),A=[s*18.6,144,11],F=[s*22.6,104,9],Wr=[s*18,98,36];
   ball('torso',robe,s*16.4,142.6,10.4,5.2,4.6,5.2,.2,16);
   limb(a,robe,A,F,6,6.6);limb(f,robe,F,mix(F,Wr,.55),6.8,8.6);
   const C=mix(F,Wr,.55);
   many(12,(i,t)=>{const ang=t*tau,p=[C[0]+8.2*cos(ang),C[1]+8.2*sin(ang),C[2]];spike(f,shade(robe,.7+.35*rnd()),p,[p[0]*1.02,p[1]-3-rnd()*5,p[2]+3+rnd()*3],2.4,0,.2,.3)});
   ball(f,deep,C[0],C[1],C[2]+.6,7,7,1.4,0,16);
   limb(f,bone,mix(F,Wr,.45),Wr,1.6,1.3);
   hand5(f,bone,Wr,s,[0,-.25,1],[-s,0,0],[0,-1,0],1.25,0x2a3432)
  });
  // the hood: a deep cowl, the face lost in shadow, two cold lights
  loft(H,robe,[[148,11,10.6,11],[154,11.4,11.4,13],[161,11.6,12,14.6],[168,11,11.8,14.6],[174,9.4,10.8,13],[179,6.6,8,10.4],[182.6,2.6,3.6,7.4],[183.6,.6,.8,6]],1.1,.03,.2);
  tube(H,shade(robe,.78),path(26,t=>{const a=PI*(-.15+1.3*t);return [10*cos(a),164+14*sin(a)-2,25.4+1.6*sin(a)]}),1.6,1,.15,8);
  ball(H,deep,0,163.4,24.6,8.6,12,2.4,0,20);ball(H,0x0a1012,0,163,25.6,7,10,1.6,0,18);
  side(s=>{ball(H,light,s*3,166,26.6,1.2,.75,.5,4,12);ball(H,0xffffff,s*3,166,26.9,.45,.3,.2,5,8)});
  tube(H,shade(robe,.6),[[0,182,10],[0,178,0],[0,166,-2],[0,152,4]],.5,1,0,5);
  many(8,(i,t)=>{const x=-9+t*18;tube(H,shade(robe,.7+.4*rnd()),path(6,u=>[x+sin(u*4+i),181-u*4,12-u*16]),path(6,u=>1.2*(1-u)),1,.2,5)});
  break;
 }
 case 'mib':{
  // MEN IN BLACK. Two of them, identical to the stitch: black suit, white shirt, black tie, dark glasses,
  // an earpiece on a coiled cord, a briefcase. Polite, still, and smiling the exact same small smile.
  fitRig();
  const skin=0xc29a82,suit=0x111217,shirt=0xe6e4de,tie=0x08080a,shoe=0x070708,hairC=0x16110d;
  const JR=[[86,16,10.8,0],[94,15.4,10.4,.4],[104,15.2,10.2,.8],[116,16.4,10.6,1],[128,17.8,10.6,.6],[135,18.2,9.8,0],[139.5,14.8,7.8,0],[142,7,6,.6]];
  const jz=(x,y)=>zOn(JR,.8,x,y);
  trousers(suit);oxfords(shoe,null);
  loft('hips',suit,[[80,14.8,10],[87,15.4,10.4],[93,15.2,10.2]],.75);
  hoop('hips',0x050505,0,92,.2,15.4,10.5,1.1);block('hips',0xb8b8b8,0,92,10.6,1.6,1.2,.35);
  loft('torso',suit,JR,.8,.004);
  many(9,(i,t)=>{const y=137-t*24,w=5.2-t*4.8;block('torso',shirt,0,y,jz(0,y)+.15,w,1.5,.25)});
  ball('torso',tie,0,137.4,jz(0,137.4)+.9,1.4,1.3,.9,0,10);
  tube('torso',tie,path(8,t=>{const y=136-t*24;return [0,y,jz(0,y)+.55]}),path(8,t=>1+1.1*t),.3,0,8);
  block('torso',0x9a9a9a,0,124,jz(0,124)+1.1,1.6,.25,.2);
  side(s=>{
   spike('torso',shade(suit,1.5),[s*6.6,139,jz(s*6.6,139)+.4],[s*.6,112,jz(.6,112)+.5],3.2,.5,0,.22);
   line('torso',0x2a2c34,[s*6,139,jz(s*6,139)+.7],[s*.7,113,jz(.7,113)+.7],.14);
   spike('torso',shirt,[s*1.5,141.2,jz(1.5,141)+.4],[s*5.4,137.6,jz(5.4,138)+.9],1.7,0,0,.3);
   block('torso',shade(suit,.8),s*10,100,jz(s*10,100)+.25,5,.8,.4);
   line('torso',0x000000,[s*14.4,134,jz(s*14.4,134)],[s*15.8,104,jz(s*15.8,104)-1],.16)
  });
  ball('torso',0x050508,0,108,jz(0,108)+.3,.85,.85,.35,0,8);
  // a folded pocket square, and the same lapel pin on both of them
  block('torso',shade(suit,.8),-9.5,125,jz(-9.5,125)+.25,3.4,.6,.35);
  spike('torso',0xf4f2ec,[-11,125.4,jz(-11,125)+.5],[-10.6,127.6,jz(-10.6,127.6)+.5],1,0,0,.25);spike('torso',0xf4f2ec,[-8,125.4,jz(-8,125)+.5],[-8.6,127.2,jz(-8.6,127.2)+.5],1,0,0,.25);
  ball('torso',0xc8c8c8,9.6,132,jz(9.6,132)+.8,.7,.7,.3,.3,8);
  sleevesOf(suit,skin,{cuff:shirt,nail:0xd6a892});
  // the briefcase, carried in the right hand
  { const W=armsOf(-1).Wr,x=W[0]-1;
   block('foreR',0x141210,x,55,W[2]+1,2.6,10.5,16);
   hoop('foreR',0x050505,x,55,W[2]+1,2.75,16.2,.3);
   tube('foreR',0x1a1612,[[x,65.2,W[2]-2.6],[x,68.6,W[2]-2],[x,69.4,W[2]+1],[x,68.6,W[2]+4],[x,65.2,W[2]+4.6]],.65,1,0,8);
   side(v=>block('foreR',0xb8a060,x,64.5,W[2]+1+v*9,2.8,1,1.2)) }
  neckOf(skin);hoop('torso',shirt,0,141.5,1.2,5.6,5.4,.8);
  loft(H,skin,HEAD,.88,0,0,40);
  earsOf(skin);noseOf(skin,1.05);
  // the glasses: two black lenses with a cold shine, a thin bar, arms back to the ears
  side(s=>{const x=s*3.5,y=166.6,z=hzOf(x,y)+.5;
   ball(H,0x050608,x,y,z,2.6,1.9,.55,0,16);ring(H,0x0c0c0c,x,y,z+.2,2.6,1.95,.22);
   line(H,0xd8e8f0,[x-1.6,y+.9,z+.5],[x-.4,y+1.3,z+.5],.12,1.2);
   tube(H,0x0c0c0c,[[x+s*2.6,y+.5,z],[s*7.2,y+.6,hzOf(s*7.2,y)],[s*7.8,y-.4,1.6]],.22,1,0,5);
   tube('brow',hairC,path(6,t=>[x+s*1.6*(-1+2*t),y+2.7,hzOf(x,y+2.7)+.25]),.36,1,0,5)});
  line(H,0x0c0c0c,[-1,167,hzOf(0,167)+1.2],[1,167,hzOf(0,167)+1.2],.24);
  lipsOf(0x9a6a5a,2.5,157.4,.35);
  side(s=>tube(H,shade(skin,.8),path(4,t=>[s*(2.6+.3*t),157.8+t*1.4,hzOf(s*2.7,158)-.1]),.14,1,0,4));
  // a coiled cord from the right ear down into the collar
  ball(H,0xd8c0b0,-7.6,165,2.6,.9,.9,.9,0,8);
  tube(H,0xd0d0c8,path(36,t=>{const a=t*tau*7;return [-7.4+.55*cos(a),164-12*t,1.6-2.4*t+.55*sin(a)]}),.16,1,0,4);
  // close-cropped hair with a hard side part
  loft(H,hairC,[[164,8.1,9.1,.8],[168,8.3,9.8,1.1],[172,7.9,9.4,.9],[175.2,6.5,7.9,.5],[177.4,4.3,5.3,.3],[178.4,1,1.2,.2]],.86);
  side(s=>tube(H,hairC,[[s*7.7,169,3],[s*7.8,166,4],[s*7.7,164.6,4.2]],[1,.7,.4],1,0,8));
  line(H,0x3a2c22,[-3,178.2,2.4],[-3.4,174.6,8.6],.2);
  break;
 }
 case 'gentleman':{
  // BEAST GENTLEMAN. The host of Level 5 in full evening dress: tailcoat, burgundy waistcoat with a watch
  // chain, wing collar and bow tie, white gloves, spats, a top hat. Under the hat is not a man: a long dark
  // muzzle, a grin full of yellowed teeth, a gold monocle over one shining eye.
  fitRig({head:[1.12,1.12,1.12]});
  const coat=0x14121c,vest=0x4c1622,shirt=0xeae6da,glove=0xe8e2d2,fur=0x2a2420,furL=0x433830,tooth=0xd8cca0,trou=0x2a2832,gold=0xc9a04a;
  const CR=[[86,15.6,10.4,0],[94,15.2,10.4,.6],[104,15.4,10.6,1.2],[116,16.8,11,1.4],[128,18.2,11,.8],[135,18.6,10,0],[139.5,15.2,8,0],[142,7.2,6,.6]];
  const cz=(x,y)=>zOn(CR,.8,x,y);
  // pinstriped trousers, white spats over patent shoes
  trousers(trou,0);
  side(s=>{const {l,k,D,K,A}=legsOf(s);
   many(5,i=>{const o=(i-2)*2.2;line(l,shade(trou,1.5),at(D,o,-6,7.2),at(K,o*.75,2,5.6),.1);line(k,shade(trou,1.5),at(K,o*.75,-1,5.4),at(A,o*.6,5,4.4),.1)});
   loft(k,0x050508,[[0,4.4,11.6,4,A[0]],[1.4,4.6,12,4.2,A[0]],[4,4.3,10.8,3.8,A[0]],[6.4,3.6,7,2.2,A[0]],[7.6,2.8,4,.8,A[0]]],.55);
   ball(k,0xffffff,A[0]-1.2,3.4,15,.8,.4,.8,.8,6);
   loft(k,0xdcd6c6,[[3.4,4.9,7.6,3.6,A[0]],[5.4,5,7.4,3.4,A[0]],[9,5,6.2,2,A[0]],[12.6,5.1,5.6,1,A[0]]],.7);
   many(3,i=>ball(k,0x2a2a30,A[0]+s*4.9,5+i*2.8,3.2,.45,.45,.45,0,6))});
  loft('hips',trou,[[80,14.8,10],[87,15.4,10.4],[93,15.2,10.4]],.75);
  // the tailcoat: cut away at the waist in front, two long tails behind
  loft('torso',coat,CR,.8,.004);
  side(s=>{spike('hips',coat,[s*7,92,-9.6],[s*8,50,-8.4],7.2,-1.6,0,.22);line('hips',shade(coat,.6),[s*1.2,92,-10.4],[s*1.6,52,-9.6],.2)});
  // waistcoat, shirt front, studs, a gold watch chain
  const VW=y=>y>126?max(0,6.6-(y-126)*.5):9.8-(126-y)*.08;
  many(18,(i,t)=>{const y=92+t*40,w=VW(y);if(w>.5)block('torso',vest,0,y,cz(0,y)+.3,w,1.3,.3)});
  side(s=>{spike('torso',vest,[s*.4,90,cz(0,92)+.2],[s*9,89.6,cz(9,92)+.1],2.4,0,0,.3)});
  many(4,(i)=>ball('torso',gold,1.6,96+i*6.6,cz(1.6,96+i*6.6)+.75,.7,.7,.35,.3,8));
  wire('torso',gold,[1.6,109.2,cz(1.6,109)+.9],[10.6,104,cz(10.6,104)+.7],.2,2.6);ball('torso',gold,10.6,103.4,cz(10.6,103)+.8,.6,1,.4,.4,8);
  many(10,(i,t)=>{const y=140-t*12,w=4.4-t*2.6;block('torso',shirt,0,y,cz(0,y)+.2,w,.8,.25)});
  [137,133.6,130.6].forEach(y=>ball('torso',0x111111,0,y,cz(0,y)+.6,.45,.45,.25,0,6));
  // wing collar and bow tie
  side(s=>{spike('torso',shirt,[s*1.2,142.4,cz(1.2,142)+.5],[s*3.6,140.4,cz(3.6,140)+1.2],1.4,0,0,.3);
   spike('torso',0x0a0a0c,[0,140.4,cz(0,140.4)+1.1],[s*3.6,140.4,cz(3.6,140.4)+1],1.4,0,0,.35)});
  ball('torso',0x0a0a0c,0,140.4,cz(0,140.4)+1.2,.8,.8,.6,0,8);
  // lapels in satin, a red flower in the buttonhole
  side(s=>{spike('torso',shade(coat,1.9),[s*7.4,139.6,cz(s*7.4,139)+.4],[s*10.4,104,cz(s*10.4,104)+.2],3.4,.4,0,.22);
   line('torso',shade(coat,.5),[s*14.6,134,cz(s*14.6,134)],[s*15.4,90,cz(s*15.4,90)],.18)});
  many(6,(i,t)=>ball('torso',0x9a1622,10.4+.9*cos(t*tau),128+.9*sin(t*tau),cz(10.4,128)+1.2,.7,.7,.5,0,8));ball('torso',0x5a0a12,10.4,128,cz(10.4,128)+1.5,.5,.5,.4,0,6);
  sleevesOf(coat,glove,{glove,cuff:shirt,w:1.05,each:(s,a,f,A,F,Wr)=>{many(3,i=>line(f,shade(glove,.72),[Wr[0]-s*.5,Wr[1]-1.5,Wr[2]+(i-1)*1.4],[Wr[0]-s*.8,Wr[1]-6.5,Wr[2]+(i-1)*1.4],.12));ball(f,gold,Wr[0],Wr[1]+3.4,Wr[2]+4.2,.45,.45,.45,.3,6)}});
  neckOf(furL);
  // the head: a dark-furred skull, a long muzzle, a too-wide grin
  const SK=[[151,5.6,6,.6],[155,7.4,8.4,1],[159.5,8.4,9.4,1.2],[164.5,8.6,9.6,.8],[169,8.2,9.2,.2],[173,7,8,-.4],[176,4.8,5.8,-.6],[177.4,1.2,1.6,-.6]];
  const sz=(x,y)=>zOn(SK,.9,x,y);
  loft(H,fur,SK,.9,.03,0,40);
  // muzzle: upper snout, lower jaw, a black nose
  tube(H,fur,[[0,163.4,5],[0,162.2,10],[0,161,15],[0,160.2,19.4],[0,159.6,21.4]],[5.6,4.8,3.8,2.9,1.8],1.2,0,16);
  tube(H,furL,[[0,158.6,4],[0,157.2,9.6],[0,156.8,15],[0,156.8,18.6]],[4.6,3.8,2.6,1.6],1.15,0,14);
  ball(H,0x0a0808,0,161,21.6,1.8,1.2,1.2,0,10);side(s=>ball(H,0x000000,s*.8,160.6,22.4,.4,.3,.3,0,6));
  line(H,shade(fur,.55),[0,163.8,19.6],[0,166.6,8],.22);
  // the grin: dark gums along both sides, upper and lower teeth
  side(s=>{
   tube(H,0x2a0c10,path(12,t=>[s*(2.6+2.6*t),158.6+1.4*t*t,19.8-13*t]),.55,1,0,6);
   many(8,(i,t)=>{const x=s*(2.3+2.4*t),y=158.8+1.3*t*t,z=19.2-12.4*t;spike(H,tooth,[x,y+.6,z],[x+s*.1,y-1.3,z+.2],.55,0,0,.8);spike(H,shade(tooth,.85),[x,y-.8,z],[x,y+.6,z+.1],.45,0,0,.8)});
   spike(H,tooth,[s*2.4,159.6,17.4],[s*2.5,156.6,17.8],.8,0,0,.8)});
  // eyes: sunk under a heavy brow, small and gold, one behind a monocle
  side(s=>{const x=s*4.2,y=166,z=sz(x,y)+.2;
   ball(H,0x0a0808,x,y,z-.6,1.9,1.5,1,0,12);ball(H,0xffc23a,x,y,z,1.2,1,.8,1.4,12);ball(H,0x050505,x,y,z+.62,.3,.8,.2,0,6);
   tube(H,shade(fur,1.2),path(6,t=>[x+s*2.4*(-1+2*t),y+2-.8*s*(t-.5),z+1]),.8,1,0,6)});
  ring(H,gold,-4.2,166,sz(-4.2,166)+1.6,2.5,2.5,.32);ball(H,0xe0e8ea,-4.2,166,sz(-4.2,166)+1.5,2.3,2.3,.05,.2,14);
  wire(H,gold,[-6.5,164.6,sz(-6.5,165)+1.2],[-8,152,1],.12,1.4);
  // cheek tufts and pointed ears through the hat brim
  side(s=>{many(4,i=>spike(H,furL,[s*7.4,158+i*1.6,4],[s*10.2,156.4+i*1.2,2.6],1.2,0,0,.4));
   spike(H,fur,[s*6,174,-1],[s*10,182,-2],3.2,0,0,.42);spike(H,0x6a3a3a,[s*6.1,174.4,-.4],[s*9.4,180.8,-1.2],1.8,0,0,.3)});
  // the top hat
  loft(H,0x0c0b10,[[174.6,12.6,13.8,-.6],[175.4,12.8,14,-.6],[176,9.2,10.2,-.6]],.9,0,0,40);
  loft(H,0x0c0b10,[[175.6,8.4,9.4,-.6],[186,8.6,9.6,-.8],[195,9,10,-1],[195.8,8.8,9.8,-1],[196.2,.4,.4,-1]],.92,0,0,40);
  loft(H,vest,[[176,8.6,9.6,-.6],[179,8.7,9.7,-.64]],.92,0,0,40);
  ball(H,shade(0x0c0b10,2.6),-3,188,8.6,.6,5,.3,.3,6);
  break;
 }
 case 'bellhopper':{
  // THE BELLHOPPER. A hotel page in a red monkey jacket: brass buttons, gold piping, a pillbox cap with a
  // chin strap, white gloves, a guest's suitcase. His face never quite settles: every feature is there twice.
  fitRig();
  const skin=0xd2ac8e,red=0x8e1828,gold=0xd4a43a,trou=0x16141a,glove=0xeee8dc,shoe=0x0a0808,hairC=0x2a1c14;
  const JR=[[90,15.6,10.4,.4],[96,15.2,10.2,.6],[106,15.4,10.4,.9],[118,16.6,10.8,1],[129,18,10.6,.6],[135.5,18.4,9.8,0],[139.5,15,8,0],[142,7,6,.6]];
  const jz=(x,y)=>zOn(JR,.8,x,y);
  trousers(trou,0);oxfords(shoe,0x050505);
  side(s=>{const {l,k,D,K,A}=legsOf(s);line(l,gold,at(D,s*7.7,-4,0),at(K,s*5.8,0,0),.32);line(k,gold,at(K,s*5.7,0,0),at(A,s*4.7,4,0),.3)});
  loft('hips',trou,[[80,14.8,10],[87,15.4,10.4],[92,15.2,10.2]],.75);
  // the short jacket, with gold piping along the hem, front and collar
  loft('torso',red,JR,.8,.004);
  hoop('torso',gold,0,90.4,.4,15.8,10.6,.45);
  tube('torso',gold,path(14,t=>{const y=90.6+49*t;return [.2,y,jz(0,y)+.2]}),.35,1,0,5);
  side(s=>{many(5,i=>{const y=96+i*8.4,x=s*(6.2-i*.4);ball('torso',gold,x,y,jz(x,y)+.45,.95,.95,.5,.4,10);ball('torso',shade(gold,.6),x,y,jz(x,y)+.9,.4,.4,.2,0,6)});
   tube('torso',gold,path(8,t=>{const a=t*PI;return [s*(15.4+1.6*sin(a)),137.6+.8*sin(a),-4+8*t]}),.35,1,0,5);
   many(5,i=>wire('torso',gold,[s*13.6,138.4,-3+i*1.6],[s*18.6,135.4,-3+i*1.6],.18,.8));
   block('torso',shade(red,.82),s*10,99,jz(s*10,99)+.25,4.2,.7,.35)});
  // standing collar
  loft('torso',red,[[139,6.6,6.4,1.2],[143,6.4,6.2,1.2],[143.6,6.2,6,1.2]],.85,0,0,24);
  hoop('torso',gold,0,143.4,1.2,6.3,6.1,.3);
  sleevesOf(red,glove,{glove,cuff:gold,each:(s,a,f,A,F,Wr)=>many(3,i=>ball(f,gold,Wr[0]+s*3.2,Wr[1]+4+i*1.8,Wr[2]+1.8,.4,.4,.4,.3,6))});
  // a guest's suitcase in the left hand: leather, two straps, a brass handle, a hotel label
  { const W=armsOf(1).Wr,x=W[0]+1.4;
   block('foreL',0x5a3a22,x,53,W[2]+1,4.6,12,17);
   side(v=>{loft('foreL',0x2e1c10,[[40.6,4.9,.9,W[2]+1+v*9,x],[65.4,4.9,.9,W[2]+1+v*9,x]],.2,0,0,12);block('foreL',gold,x+4.8,61,W[2]+1+v*9,.3,1,1.1)});
   tube('foreL',gold,[[x,65.2,W[2]-2.4],[x,68.4,W[2]-1.8],[x,69.2,W[2]+1],[x,68.4,W[2]+3.8],[x,65.2,W[2]+4.4]],.6,1,0,8);
   block('foreL',0xe8dcb8,x+4.8,50,W[2]+1,.2,3.2,4.4);block('foreL',0x8e1828,x+4.95,50.6,W[2]+1,.1,.7,3.4) }
  neckOf(skin);
  loft(H,skin,HEAD,.88,0,0,40);
  earsOf(skin);
  // two of every feature, not quite on top of each other
  noseOf(skin);
  tube(H,shade(skin,.9),[[.9,167.4,hzOf(.9,167)-.5],[.9,164.4,hzOf(.9,164.4)+.2],[1,162.6,hzOf(1,162.6)+1.2]],[.8,.95,1.1],1,0,8);
  eyesOf({skin,iris:0x2a1a10,r:1.25,brow:hairC});
  eyesOf({skin,iris:0x2a1a10,r:1.2,dx:1.1,dy:.9,socket:0,white:0xd8d0c4});
  lipsOf(0xa86a5a,2.4,157.4,.5);
  tube(H,shade(0xa86a5a,.9),path(10,t=>{const x=-1.6+4.6*t;return [x,156.4+.6*pow(abs(x-.7)/2.4,2),hzOf(x,156.4)+.2]}),.26,1,0,6);
  // smear lines where the face slipped
  many(5,(i)=>{const y=160+i*2.2,x=-4+i*.9;line(H,shade(skin,1.08),[x,y,hzOf(x,y)+.1],[x+5,y+.4,hzOf(x+5,y)+.1],.22)});
  // hair under the cap, and the pillbox cap itself, tilted, with a chin strap
  loft(H,hairC,[[163,8.1,9.1,.8],[168,8.3,9.8,1.1],[172,7.9,9.4,.9],[175,6.6,8,.5]],.86);
  loft(H,red,[[172.4,6.6,6.8,0,-1.4],[179.8,6.4,6.6,0,-1.6],[180.2,6.2,6.4,0,-1.6],[180.4,.4,.4,0,-1.6]],.9,0,0,32);
  loft(H,gold,[[172.4,6.8,7,0,-1.4],[174.6,6.75,6.95,0,-1.45]],.9,0,0,32);
  hoop(H,gold,-1.6,179.6,0,6.4,6.6,.35);ball(H,gold,-1.6,180.6,0,1,.6,1,.3,8);
  tube(H,0x0c0a0a,path(16,t=>{const a=PI*t;return [7.9*cos(a),165-17*sin(a),1.5+6*sin(a)]}),.3,1,0,5);
  break;
 }
 case 'housekeeper':{
  // THE HOUSEKEEPER. An old maid in a long grey dress, a starched white apron and cap, sweeping.
  // Her eyes are pale and lit, and her mouth is pressed shut: she would like you to be quiet too.
  fitRig();
  const skin=0xbfa896,dress=0x3a3e46,white=0xeeeae0,stock=0x18161a,shoe=0x0c0a0a,hairC=0x8c8884;
  // stockinged ankles and flat shoes under the hem
  side(s=>{const {l,k,D,K,A}=legsOf(s);limb(l,stock,D,K,6.4,4.6);limb(k,stock,K,A,4.6,3.6);
   loft(k,shoe,[[0,3.8,10.4,3.6,A[0]],[1.4,4,10.8,3.8,A[0]],[3.6,3.8,9.6,3.4,A[0]],[5.4,3.2,6,1.6,A[0]],[6.2,2.6,3.2,.6,A[0]]],.55);
   wire(k,shoe,[A[0]-3.6,5.4,4],[A[0]+3.6,5.4,4],.35,-.6)});
  // the long skirt, flared and pleated, falling from the hips
  const SR=[[30,22.4,17.6,1.2],[42,21,16.2,1],[56,19.2,14.6,.8],[70,17.4,13,.6],[82,16,11.6,.4],[92,15.4,10.6,.2]];
  loft('hips',dress,SR,.86,.05);
  hoop('hips',shade(dress,.7),0,30.6,1.2,22.6,17.8,.5);
  // bodice
  const BR=[[88,15.6,10.6,.4],[96,14.4,9.8,.6],[108,14.4,10,1],[120,16.2,11.2,1.6],[130,17.2,10.8,1],[136,17.4,9.8,0],[140,13.6,8,0],[143,6.8,6,.6]];
  const bz=(x,y)=>zOn(BR,.8,x,y);
  loft('torso',dress,BR,.8,.004);
  many(8,i=>ball('torso',0x1a1a1e,0,112+i*3.6,bz(0,112+i*3.6)+.35,.5,.5,.3,0,6));
  // the apron: a bib, a pleated skirt, waistband and a bow at the back
  panel('torso',white,BR,.8,y=>6.6+(y-98)*.05,98,127,.5,8);
  side(s=>line('torso',white,[s*6.9,127,bz(s*6.9,127)+.4],[s*12,139,bz(s*12,139)-1.4],.5));
  panel('hips',white,SR,.86,y=>13+(92-y)*.06,40,92,.45,14);
  hoop('torso',white,0,96,.6,15,10.3,.9);
  side(s=>{spike('torso',white,[0,96,-10],[s*4.6,98.4,-11.6],2.2,0,0,.4);spike('torso',white,[0,95,-10.4],[s*2.6,86,-11],1.6,0,0,.35)});
  ball('torso',white,0,96,-10.4,1.3,1.3,1,0,8);
  // white collar, cuffs, a ring of keys at the waist
  side(s=>ball('torso',white,s*3.4,141.2,bz(s*3.4,141)-.2,4,1,2.6,0,12));
  ring('hips',0x8a8478,12,86,9.6,1.6,1.6,.22);many(4,i=>spike('hips',0x9a9488,[12+(i-1.5)*.8,84.6,9.8],[12+(i-1.5)*1.5,80.4,10.2],.6,0,0,.4));
  sleevesOf(dress,skin,{cuff:white,nail:0xd0bcb0,k:.94});
  neckOf(skin);
  const OLD=HEAD.map(([y,w,l,z])=>[y,w*.96,l,z]);
  loft(H,skin,OLD,.88,0,0,40);
  earsOf(skin);noseOf(skin,1.15);
  // hollow cheeks, deep lines, lit pale eyes, lips pressed together
  side(s=>tube(H,shade(skin,.8),path(6,t=>{const x=s*(2.3+1.2*t),y=161.2-3.2*t;return [x,y,hzOf(x,y)+.05]}),.16,1,0,4));
  eyesOf({skin,iris:0xbfeef0,glow:1,r:1.25,white:0xd8e4e0,lid:.22,brow:0xa8a49c,bw:.28,frown:.6});
  line(pos.jaw?'jaw':H,0x6a4440,[-2.2,157.4,hzOf(0,157.4)+.2],[2.2,157.4,hzOf(0,157.4)+.2],.28);
  // grey hair pulled back into a bun, under a frilled white cap
  loft(H,hairC,[[164,8,9.1,.6],[168,8.2,9.6,.9],[172,7.8,9.2,.7],[175.4,6.4,7.8,.4],[177.6,4.2,5.2,.2],[178.6,1,1.2,.2]],.86);
  many(14,(i,t)=>{const x=-6.6+13.2*t;tube(H,shade(hairC,.85+.3*rnd()),[[x*.6,177.6,hzOf(x*.6,176)-1.6],[x,172.4,hzOf(x,172.4)-.2],[x*1.08,167,hzOf(x,167)-2.4]],[.7,.6,.3],1,0,5)});
  loft(H,hairC,[[152,6.4,3.6,-4],[158,7.8,5.6,-3.4],[164,8.3,7,-2.4]],.8,.03);
  ball(H,hairC,0,170,-9.8,4,3.6,3,0,14);hoop(H,shade(hairC,.7),0,170,-8,3.4,2.2,.3);
  ball(H,white,0,176.4,-1.6,6.6,2.6,6.4,0,20);ball(H,shade(white,.9),0,178,-1.8,3.4,1.2,3.4,0,12);
  many(20,(i,t)=>{const a=PI*(.08+.84*t);ball(H,white,7.4*cos(a),175.6+1.2*sin(a),.6+8*sin(a),1.3,.9,.7,0,8)});
  // the broom: a long worn handle, a bound head of straw
  warp=null;
  tube('broom',0x6a4a2c,[[-30,26,11.4],[-27,90,13],[-23.4,160,15]],[1.4,1.4,1.3],1,0,10);
  ball('broom',0x4a3020,-23.4,160,15,1.6,1,1.6,0,8);
  loft('broom',0x9a8650,[[1,9,3.6,11,-32.4],[9,6,3,11,-31.6],[17,3,2.6,11.2,-30.8],[24,2.2,2.2,11.4,-30.2]],.8,.08);
  many(30,(i,t)=>{const a=t*tau,x=-32.4+8.4*cos(a)*rnd(),z=11+3.2*sin(a);spike('broom',shade(0xb09a5a,.75+.4*rnd()),[x,8,z],[x+(rnd()-.5)*3,.4,z+(rnd()-.5)*2],.7,0,0,.5)});
  [12,18].forEach(y=>hoop('broom',0x7a1a1a,-31.2+(y-12)*.1,y,11.1,(y<15?5.2:3.2),2.9,.45));
  break;
 }
 case 'marykline':{
  // MARY KLINE STILL LIFE. A copy of a woman who went missing: a cardigan over a blouse, a plain skirt,
  // flat shoes, her hair the way she wore it. Everything is right and nothing moves. The eyes are white.
  fitRig();
  const skin=0xc8b2a2,blouse=0xe2dccb,card=0x7a6e5e,skirt=0x34343e,tight=0x9c8676,shoe=0x3e2a1e,hairC=0x3e2a1e;
  side(s=>{const {l,k,D,K,A}=legsOf(s);limb(l,tight,D,K,6.6,4.8);limb(k,tight,K,A,4.8,3.6);
   loft(k,shoe,[[0,3.9,10.6,3.6,A[0]],[1.3,4.1,11,3.8,A[0]],[3.4,3.8,9.8,3.4,A[0]],[5,3.2,6.2,1.6,A[0]],[5.8,2.6,3.2,.6,A[0]]],.55);
   ball(k,shade(shoe,1.4),A[0],4.6,13.4,1.2,.5,.8,0,8)});
  const SR=[[40,19,14,1],[56,18,13,.8],[72,16.4,11.8,.5],[86,15.4,10.6,.2],[93,15,10.2,.2]];
  loft('hips',skirt,SR,.84,.03);
  hoop('hips',shade(skirt,.7),0,40.6,1,19.2,14.2,.4);
  const BR=[[88,15.4,10.4,.4],[96,14.4,9.8,.6],[108,14.6,10,1],[120,16.4,11.4,1.8],[130,17.2,10.8,1],[136,17.4,9.8,0],[140,13.6,8,0],[143,6.8,6,.6]];
  const bz=(x,y)=>zOn(BR,.8,x,y);
  loft('torso',card,BR,.8,.004);
  panel('torso',blouse,BR,.8,y=>7.6,86,141,.2,10);
  many(5,i=>ball('torso',0xf4f2ea,0,104+i*7,bz(0,104+i*7)+.7,.5,.5,.25,0,6));
  side(s=>spike('torso',blouse,[s*1.4,142.6,bz(1.4,142)+.4],[s*6.4,138.4,bz(6.4,138)+.9],2.2,0,0,.3));
  // the open cardigan: two fronts that hang straight, a ribbed hem
  side(s=>{many(7,(i)=>{const x=s*(8.6+i*1.3);tube('torso',shade(card,.92+.1*(i%2)),path(10,u=>{const y=84+55*u;return [x,y,zOn(BR,.8,x,y)+.7]}),.85,.4,0,5)});
   line('torso',shade(card,.7),[s*8.2,84,bz(s*8.2,84)+1],[s*7.6,139,bz(s*7.6,139)+1.2],.3);
   block('torso',shade(card,.85),s*12,96,bz(s*12,96)+1,3.2,3.6,.4)});
  loft('torso',card,[[84,16,11,.4],[87,15.8,10.8,.4]],.8,.06);
  sleevesOf(card,skin,{nail:0xc8a8a0,k:.92,cuff:shade(card,.82)});
  neckOf(skin);
  loft(H,skin,HEAD.map(([y,w,l,z])=>[y,w*.95,l*.97,z]),.88,0,0,40);
  earsOf(skin);side(s=>ball(H,0xd4b060,s*7.9,162.4,2,.5,.5,.5,.4,6));
  noseOf(skin,.9);
  // white eyes, no irises at all
  eyesOf({skin,white:0xf0eee8,r:1.25,brow:0x4a3428,bw:.3});
  lipsOf(0x9a6a64,2.2,157.6,0);
  // shoulder-length hair with a side fringe
  loft(H,hairC,[[163,8.4,9.3,.6],[168,8.6,9.9,1],[172,8,9.5,.9],[175.6,6.6,8,.5],[177.8,4.4,5.4,.3],[178.8,1,1.2,.2]],.86,.02);
  loft(H,hairC,[[147,8.6,4.4,-4.6],[156,9.2,5.4,-4],[164,9,6.2,-3],[168,8.6,6.6,-2]],.8,.03);
  many(22,(i,t)=>{const a=PI*(-.15+1.3*t),x=9*cos(a),z=.4-9.6*sin(a);tube(H,shade(hairC,.8+.4*rnd()),[[x*.9,176,z*.8],[x*1.05,165,z],[x*1.08,152,z],[x*1.1,147.6,z+.4]],[.9,1,.9,.4],1,0,6)});
  many(8,(i,t)=>{const x=-6+10*t;tube(H,shade(hairC,.85+.3*rnd()),[[x-2,177.6,hzOf(x,176)-1.2],[x+.6,174,hzOf(x,174)+.3],[x+2.6,171,hzOf(x,171)+.2]],[1,.8,.2],1,0,6)});
  break;
 }
 case 'dollface':{
  // DOLLFACE. A raggedy cloth doll, about knee high: muslin skin, button eyes sewn on with red thread,
  // a stitched smile, yarn hair in bunches, a gingham dress with a patch and a pinafore, striped stockings.
  fitRig({head:[.8,.8,.8]});
  const cloth=0xe6ceac,dress=0x5b799c,pin=0xf0ebe0,yarn=0x9a3e1c,thread=0x9a1a22,shoe=0x111014;
  side(s=>{const {l,k,D,K,A}=legsOf(s);
   limb(l,pin,D,K,6.4,5.4);limb(k,pin,K,at(A,0,4,0),5.4,5);
   many(4,i=>{const t=(i+.6)/4.4,p=mix(D,K,t);hoop(l,i%2?0xb02a2a:pin,p[0],p[1],p[2],6.6-1.1*t,6.6-1.1*t,1.3)});
   many(4,i=>{const t=(i+.5)/4.6,p=mix(K,A,t);hoop(k,i%2?pin:0xb02a2a,p[0],p[1],p[2],5.6-.5*t,5.6-.5*t,1.3)});
   loft(k,shoe,[[0,4.8,9.6,2.6,A[0]],[2,5.1,10,2.8,A[0]],[6,4.8,8.6,2.2,A[0]],[8.6,4,5,.8,A[0]]],.7);
   tube(k,shoe,path(8,t=>[A[0]-4.4+8.8*t,8.2+1.4*sin(PI*t),3.4]),.7,1,0,5);ball(k,0xd8c8a0,A[0]+s*4.3,8.4,3.4,.8,.8,.8,0,6)});
  // the dress: a full skirt, a fitted bodice, a mended patch
  const SR=[[60,24,19,1.2],[70,21.4,16.6,1],[80,18.4,13.8,.8],[90,15.4,11,.6],[96,14.6,10.4,.4]];
  loft('hips',dress,SR,.82,.09);
  hoop('hips',pin,0,60.4,1.2,24.4,19.4,1);many(26,(i,t)=>ball('hips',pin,24.6*cos(t*tau),58.8,1.2-19.6*sin(t*tau),1.6,1.6,1,0,6));
  block('hips',0xb08850,9,72,zOn(SR,.82,9,72)+.2,4,4,.3);
  many(8,(i,t)=>{const a=t*tau;line('hips',thread,[9+4*cos(a),72+4*sin(a),zOn(SR,.82,9,72)+.6],[9+4.6*cos(a+.3),72+4.6*sin(a+.3),zOn(SR,.82,9,72)+.6],.35)});
  const BR=[[90,15,11,.6],[100,14.4,10.6,.8],[114,15.2,11,1],[126,16.2,10.6,.8],[134,15.8,9.6,0],[139,12,7.6,0],[142,6.4,5.6,.6]];
  const bz=(x,y)=>zOn(BR,.8,x,y);
  loft('torso',dress,BR,.8,.004);
  // checks on the gingham, the pinafore over it, buttons
  many(6,i=>hoop('torso',shade(dress,1.25),0,95+i*7,BR[0][3],15.4,11.2,.5));
  panel('torso',pin,BR,.8,y=>8.2-(y-96)*.04,93,128,.6,7);
  panel('hips',pin,SR,.82,y=>10+(96-y)*.22,66,96,.6,9);
  side(s=>{line('torso',pin,[s*7.6,128,bz(s*7.6,128)+.4],[s*10,138,bz(s*10,138)-1],1.2);ball('torso',0xc84a4a,s*7,126,bz(s*7,126)+1,1.2,1.2,.6,0,8)});
  // floppy mitten arms with a thumb, seams along the outside
  side(s=>{const {a,f,A,F,Wr}=armsOf(s);
   ball('torso',dress,s*16,136,0,7,6,7,0,14);
   limb(a,dress,A,F,6,5.6);limb(f,cloth,at(F,0,4,0),Wr,5,5);
   hoop(f,dress,F[0],F[1]+2,F[2],5.8,5.8,1.4);
   ball(f,cloth,Wr[0],Wr[1]-4,Wr[2]+.6,4.4,6.4,3.4,0,14);ball(f,cloth,Wr[0],Wr[1]-1.6,Wr[2]+4.6,1.8,2.8,1.8,0,10);
   many(5,i=>line(f,thread,[Wr[0]+s*4.3,Wr[1]+4-i*3,Wr[2]-.6],[Wr[0]+s*4.6,Wr[1]+2.6-i*3,Wr[2]+.8],.28))});
  limb('torso',cloth,[0,138,1],[0,153,2],5.6,5.4);
  // a big round cloth head with a seam over the top
  const DR=[[150,6,6,1.6],[153,9.4,9.2,1.8],[157,11.2,11,2],[162,12,11.8,2],[167,11.8,11.6,1.8],[171.5,10.6,10.4,1.4],[175.4,8,7.8,1],[178.2,4,3.8,.8],[179.2,.4,.4,.8]];
  const dz=(x,y)=>zOn(DR,.92,x,y);
  loft(H,cloth,DR,.92,0,0,40);
  many(12,(i,t)=>{const a=PI*(.08+.84*t),y=164+15*sin(a),z=1.6+12*cos(a);line(H,thread,[-.6,y,z],[.6,y-.6,z+.6*sin(a)],.22)});
  // button eyes, sewn on with an X of red thread
  side(s=>{const x=s*4.8,y=165,z=dz(x,y);
   ball(H,0x0c0c10,x,y,z+.1,2.4,2.4,.8,0,16);ring(H,0x26262c,x,y,z+.75,2.2,2.2,.35);
   many(2,i=>line(H,thread,[x-.9,y+(i?.9:-.9),z+.95],[x+.9,y+(i?-.9:.9),z+.95],.25));
   ball(H,0xd86a6a,s*7.6,159.6,dz(s*7.6,159.6)-.3,2.2,1.6,.6,0,12)});
  ball(H,0xb05040,0,161.4,dz(0,161.4)+.1,.9,.7,.5,0,8);
  // the stitched smile, a little too long
  many(11,(i,t)=>{const x=-6.4+12.8*t,y=157.6+2.4*pow(abs(x)/6.4,2),z=dz(x,y)+.2;line(H,thread,[x,y-.4,z],[x+.5,y+.4,z],.26);line(H,thread,[x-.6,y+.1,z],[x+.9,y-.1,z],.22)});
  // yarn hair: a fringe, the back, two bunches tied with plum ribbons
  loft(H,yarn,[[162,12.3,12.2,1.2],[167,12.2,12.2,1.4],[171.5,11,10.9,1.2],[175.6,8.3,8.2,.9],[178.6,4.2,4,.8],[179.8,.6,.6,.8]],.92,.12);
  many(14,(i,t)=>{const x=-9+18*t;tube(H,shade(yarn,.85+.3*rnd()),[[x*.9,178,dz(x*.9,174)-2.6],[x,173,dz(x,173)+.3],[x*1.02,169.6,dz(x,169.6)+.6]],[1,.9,.7],1,0,6)});
  side(s=>{ball(H,0x571735,s*11.6,170,1,2,2,2,0,10);many(9,i=>{const a=(i/9-.5)*1.2;tube(H,shade(yarn,.8+.4*rnd()),path(5,t=>[s*(12.6+9*t+1.4*sin(a)*t),170-14*t*t+2*sin(a+t),1+3*sin(a*3)*t]),.9,1,0,6)});
   spike(H,0x571735,[s*11.6,170,1.4],[s*13.6,173.4,3],1.8,0,0,.35);spike(H,0x571735,[s*11.6,170,1.4],[s*14.4,167,3],1.8,0,0,.35)});
  break;
 }
 case 'anna':{
  // ANNA. A porcelain woman in a Victorian dress: a high lace collar, puffed sleeves, a bell skirt in tiers
  // to the floor. Painted face, painted curls, hairline cracks, and a brass wind-up key in her back.
  fitRig();
  const china=0xeee6dc,dress=0x5a1a34,lace=0xf2ece0,hairC=0x3a2418,brass=0xc09040,crack=0x5a4a44;
  const SR=[[1,26,22,1],[14,24,20,1],[30,21.6,17.6,.8],[48,19,15,.6],[66,16.8,12.6,.4],[82,15,10.6,.2],[92,14.4,10,.2]];
  const sz=(x,y)=>zOn(SR,.88,x,y);
  loft('hips',dress,SR,.88,.06);
  // three ruffled tiers with lace edges
  [4,22,40].forEach((y,i)=>{const [w,l,z]=rowAt(SR,y);loft('hips',shade(dress,1.12-i*.05),[[y-.4,w+1.4,l+1.4,z],[y+7,w-.6,l-.6,z]],.88,.12);
   many(28,(j,t)=>ball('hips',lace,(w+1.5)*cos(t*tau),y,z-(l+1.5)*sin(t*tau),1.4,1,1.4,0,6))});
  const BR=[[88,14.4,10,.4],[96,13.2,9.2,.6],[108,13.6,9.6,1],[120,15.8,11,1.8],[130,16.8,10.6,1],[136,17,9.6,0],[140,13,7.6,0],[143,6.6,5.8,.6]];
  const bz=(x,y)=>zOn(BR,.8,x,y);
  loft('torso',dress,BR,.8,.004);
  // pintucked front, a cameo, buttons, the lace collar standing up the neck
  many(7,i=>{const x=-3+i;line('torso',shade(dress,1.35),[x,96,bz(x,96)+.25],[x,134,bz(x,134)+.25],.18)});
  many(6,i=>ball('torso',lace,0,100+i*5.6,bz(0,100+i*5.6)+.45,.55,.55,.3,0,6));
  ball('torso',brass,0,137,bz(0,137)+.7,1.8,2.2,.5,.3,12);ball('torso',0xe8dccc,0,137,bz(0,137)+1.1,1.3,1.7,.3,0,10);
  loft('torso',lace,[[139.6,6.4,6.2,1.2],[146,5.2,5,1.6],[148,5.6,5.4,1.6]],.85,.16,0,32);
  many(16,(i,t)=>ball('torso',lace,5.7*cos(t*tau),148,1.6-5.5*sin(t*tau),.9,.6,.9,0,6));
  hoop('torso',lace,0,90.6,.4,14.8,10.4,.8);
  // the wind-up key
  line('torso',brass,[0,118,-10.6],[0,118,-16],.8);
  side(s=>{ball('torso',brass,s*3.6,118,-16.4,3.2,2.6,.7,.3,14);ring('torso',shade(brass,.7),s*3.6,118,-16.4,1.4,1,.35,0,0)});
  // leg-of-mutton sleeves, lace cuffs, ball-jointed porcelain hands
  sleevesOf(dress,china,{k:.88,each:(s,a,f,A,F,Wr)=>{ball(a,dress,s*18.6,128,-.4,7.6,10,7.6,0,16);
   many(10,(i,t)=>{const g=t*tau;line(a,shade(dress,.8),[s*18.6+7.4*cos(g),136,-.4+7.4*sin(g)],[s*18.6+7.6*cos(g),120,-.4+7.6*sin(g)],.2)});
   many(14,(i,t)=>ball(f,lace,Wr[0]+4.6*cos(t*tau),Wr[1]+2.6,Wr[2]+4.6*sin(t*tau),1.2,1.4,1.2,0,6));
   hoop(f,shade(china,.7),Wr[0],Wr[1]+.4,Wr[2],3,3,.18)}});
  neckOf(china);
  loft(H,china,HEAD.map(([y,w,l,z])=>[y,w*.94,l*.96,z]),.88,0,0,40);
  earsOf(china);noseOf(china,.85);
  // painted features: glassy blue eyes, lashes, round rouge, a small red mouth
  eyesOf({skin:china,iris:0x3a6a9a,r:1.35,white:0xfaf8f2,lid:.1,brow:0x5a3a28,bw:.22});
  side(s=>{many(4,i=>line(H,0x1a1010,[s*(3.4+.7*(i-1.5)),167.8,hzOf(s*3.4,167.8)+.2],[s*(3.4+1*(i-1.5)),169.2,hzOf(s*3.4,169)+.3],.1));
   ball(H,0xd88a8a,s*4.6,161.4,hzOf(s*4.6,161.4)-.4,1.8,1.4,.6,0,12)});
  lipsOf(0xb02a34,1.4,157.6,-.2);
  // cracks across the porcelain
  [[ -2,174,-5,168,-6.4,162],[3,159,5.6,156,6.4,152]].forEach(([a,b,c,d,e,f])=>tube(H,crack,[[a,b,hzOf(a,b)+.05],[c,d,hzOf(c,d)+.05],[e,f,hzOf(e,f)-.2]],.12,1,0,4));
  line('torso',crack,[-5,128,bz(-5,128)+.2],[-9,120,bz(-9,120)+.2],.14);
  // sculpted hair: an updo with a bun and ringlets beside the face
  loft(H,hairC,[[163,8,9,.6],[168,8.2,9.6,.9],[172,7.8,9.2,.7],[175.4,6.4,7.8,.4],[177.6,4.2,5.2,.2],[178.6,1,1.2,.2]],.86,.04);
  ball(H,hairC,0,177,-5,4.6,4,4,0,14);hoop(H,0x8a2a4a,0,175,-4.6,4.4,3.6,.5);
  side(s=>many(3,i=>tube(H,shade(hairC,1.1-i*.1),path(14,t=>[s*(8.2+.5*i)+1.1*cos(t*tau*3),165-14*t,2.4-i*1.4+1.1*sin(t*tau*3)]),path(14,t=>.9-.3*t),1,0,6)));
  many(10,(i,t)=>{const x=-6+12*t;tube(H,shade(hairC,.9+.2*rnd()),[[x,177,hzOf(x,175)-1.4],[x+1.4,173.6,hzOf(x,173.6)+.2],[x+2.6,172,hzOf(x,172)]],[.9,.7,.2],1,0,6)});
  break;
 }
 case 'spokeslady':{
  // SPOKESLADY. The hostess from the Hotel commercials: a red skirt suit, pearls, a bow at the throat,
  // a lapel badge, a headset microphone, sprayed blonde hair. The grin is fixed and full of teeth.
  fitRig();
  const skin=0xe8c0a0,suit=0x9a1a2a,blouse=0xf4efe4,gold=0xd8b050,hairC=0xd8b060,tights=0xc8a088,shoe=0x0c0a0c;
  side(s=>{const {l,k,D,K,A}=legsOf(s);limb(l,tights,D,K,6.6,4.8);limb(k,tights,K,A,4.8,3.5);
   loft(k,shoe,[[2.4,3.4,9.6,3.4,A[0]],[4.4,3.6,10,3.6,A[0]],[6.4,3.2,8,2.6,A[0]],[8,2.6,4.2,.8,A[0]]],.5);
   loft(k,shoe,[[0,1,1,-4.6,A[0]],[4.6,1.4,1.4,-4.6,A[0]]],.8,0,0,10)});
  const SR=[[50,15.6,10.8,.6],[62,16.6,11.4,.6],[76,16.8,11.4,.4],[86,15.8,10.8,.2],[93,15,10.2,.2]];
  loft('hips',suit,SR,.82);line('hips',shade(suit,.7),[0,50,-11],[0,60,-11.4],.3);
  const JR=[[86,15.6,10.6,.4],[94,14.2,9.8,.6],[106,14.4,10,1],[118,16.4,11.4,1.8],[129,17.6,10.8,1],[135.5,18.2,9.8,0],[139.5,14,7.8,0],[142.6,6.8,6,.6]];
  const jz=(x,y)=>zOn(JR,.8,x,y);
  loft('torso',suit,JR,.8,.004);
  many(8,(i,t)=>{const y=139-t*16,w=4.6-t*4.2;block('torso',blouse,0,y,jz(0,y)+.15,w,1.2,.25)});
  side(s=>{spike('torso',shade(suit,1.3),[s*6,139,jz(s*6,139)+.4],[s*.8,121,jz(.8,121)+.5],3.2,.4,0,.22);
   spike('torso',blouse,[0,140,jz(0,140)+1],[s*3.4,139.2,jz(3.4,139)+1.3],1.6,0,0,.4);spike('torso',blouse,[0,140,jz(0,140)+1],[s*1.6,135,jz(1.6,135)+1.4],1,0,0,.3);
   ball('torso',gold,s*1.2,114,jz(1.2,114)+.4,.8,.8,.4,.4,8);ball('torso',gold,s*1.2,106,jz(1.2,106)+.4,.8,.8,.4,.4,8);
   line('torso',shade(suit,.55),[s*14.4,134,jz(s*14.4,134)],[s*14,100,jz(s*14,100)],.16)});
  ball('torso',blouse,0,140,jz(0,140)+1.2,1,.9,.8,0,8);
  // the badge on the lapel
  block('torso',gold,-9,128,jz(-9,128)+.5,2.8,1,.2,.2);block('torso',0x1a1a2a,-9,128,jz(-9,128)+.7,2.2,.5,.08);
  // pearls
  many(22,(i,t)=>{const a=PI*(.02+.96*t);ball('torso',0xf6f0e8,6.2*cos(a),143-5.4*sin(a),jz(6.2*cos(a),143-5.4*sin(a))+.8,.6,.6,.6,.3,8)});
  sleevesOf(suit,skin,{cuff:blouse,nail:0xb0182a,k:.92,pad:shade(suit,1.05)});
  neckOf(skin);
  loft(H,skin,HEAD.map(([y,w,l,z])=>[y,w*.95,l*.97,z]),.88,0,0,40);
  earsOf(skin);side(s=>ball(H,gold,s*7.8,162.2,2,.7,.7,.7,.4,8));noseOf(skin,.85);
  // wide made-up eyes: blue shadow, heavy lashes
  side(s=>{ball(H,0x5a8acc,s*3.4,167.6,hzOf(s*3.4,167.6)-.5,2.1,1.3,.6,0,12);
   many(5,i=>line(H,0x0a0808,[s*(2.2+.6*i),167.6,hzOf(s*3.4,167.6)+.3],[s*(2.1+.75*i),168.8,hzOf(s*3.4,168.8)+.6],.12))});
  eyesOf({skin,iris:0x2a5a8a,r:1.4,white:0xfafaf4,lid:.3,brow:0x9a7040,bw:.24});
  side(s=>ball(H,0xe08890,s*4.8,161,hzOf(s*4.8,161)-.3,1.6,1.2,.5,0,10));
  // the grin: red lips stretched wide, two rows of very white teeth
  const JW=pos.jaw?'jaw':H;
  tube(JW,0xb01828,path(18,t=>{const x=-5+10*t;return [x,158.4+1.6*pow(abs(x)/5,2.4)+.4*sin(PI*t),hzOf(x,158.4)+.35]}),.55,1,0,6);
  tube(JW,0xb01828,path(18,t=>{const x=-5+10*t;return [x,156+3.8*pow(abs(x)/5,2.4)-.6*sin(PI*t),hzOf(x,156)+.35]}),.6,1,0,6);
  many(14,(i,t)=>{const x=-4.2+8.4*t;block(JW,0xfdfdf8,x,157.9+1.4*pow(abs(x)/5,2.4),hzOf(x,157.6)+.25,.28,.55,.12);block(JW,0xf4f2ec,x,156.9+2*pow(abs(x)/5,2.4),hzOf(x,157)+.22,.28,.42,.12)});
  // headset: band over the hair, an ear cup, a boom to the mouth
  ball(H,0x1a1a1a,-8.4,165,1.8,1.6,2.2,2,0,10);
  tube(H,0x2a2a2a,path(12,t=>{const a=PI*t;return [-8.6*cos(a),165+15.4*sin(a),1.6]}),.35,1,0,5);
  tube(H,0x2a2a2a,[[-8.6,164,3.6],[-7.6,160,9],[-4.4,157.4,hzOf(-4.4,157.4)+1.6]],.25,1,0,5);ball(H,0x111111,-4,157.4,hzOf(-4,157.4)+1.8,.8,.8,.8,0,8);
  // sprayed, flipped-up hair
  loft(H,hairC,[[156,9.6,6.8,-3.4],[162,10,9.4,-.6],[168,10,10.6,.6],[173,9.2,10,.6],[177,7.2,8.2,.4],[180.4,4.6,5.4,.2],[181.6,1,1.2,.2]],.88,.05);
  side(s=>tube(H,hairC,path(10,t=>{const a=PI*(.1+.9*t);return [s*(9.4+1.6*sin(a*1.4)),156+2.8*cos(a)-1,-2.6+5.4*cos(a*.8)]}),1.8,1,0,8));
  many(10,(i,t)=>{const x=-6.8+12*t;tube(H,shade(hairC,.9+.2*rnd()),[[x-2.4,179,hzOf(x,176)-1],[x+1,175.4,hzOf(x,175.4)+.6],[x+4,173.4,hzOf(x,173.4)+.6]],[1.2,1,.3],1,0,6)});
  break;
 }
 case 'redhead':{
  // REDHEADED STILL LIFE. A woman at your window in a dark green sweater dress, black tights and boots,
  // a mass of red hair. Her eyes are open far too wide, the irises tiny in all that white. Her palms press forward.
  fitRig();
  const skin=0xe6c8b4,knit=0x2a4234,tights=0x141216,boot=0x2a1a12,hairC=0xa8301a;
  side(s=>{const {l,k,D,K,A}=legsOf(s);limb(l,tights,D,K,6.8,4.9);limb(k,tights,K,A,4.9,3.8);
   loft(k,boot,[[0,4.4,11,3.8,A[0]],[1.6,4.6,11.4,4,A[0]],[4.8,4.2,10,3.4,A[0]],[8,4.2,5.6,1,A[0]],[24,4.8,5.2,1.6,A[0]],[30,5,5.4,1.8,A[0]]],.6);
   hoop(k,shade(boot,.6),A[0],29.6,1.8,5.1,5.5,.4)});
  const DR=[[50,17.6,12.4,.8],[64,16.8,11.8,.6],[78,16,11.2,.4],[90,15.6,10.8,.4],[104,14.8,10.2,.8],[118,16.4,11.4,1.6],[129,17.6,10.8,1],[135.5,18.2,9.8,0],[139.5,14.4,8,0],[142.6,7,6,.6]];
  const dz=(x,y)=>zOn(DR,.82,x,y);
  loft('torso',knit,DR.filter(r=>r[0]>=86),.82,.03);loft('hips',knit,DR.filter(r=>r[0]<=92),.82,.03);
  many(30,(i,t)=>{const a=t*tau;line('hips',shade(knit,.7),[17.7*cos(a),50.4,.8-12.5*sin(a)],[17.6*cos(a),54,.8-12.4*sin(a)],.2)});
  // cable knit down the front, a rolled neck
  side(s=>many(10,i=>{const y=96+i*4,x=s*4;tube('torso',shade(knit,1.2),[[x-s*1.4,y,dz(x,y)+.3],[x+s*1.4,y+2,dz(x,y+2)+.5],[x-s*1.4,y+4,dz(x,y+4)+.3]],.7,1,0,6)}));
  loft('torso',knit,[[139,7.2,6.8,1.2],[145,6.6,6.4,1.6],[147,6.2,6,1.6]],.85,.1,0,32);
  sleevesOf(knit,skin,{k:.92,nail:0xd8a8a0,each:(s,a,f,A,F,Wr)=>many(10,(i,t)=>{const g=t*tau;line(f,shade(knit,.7),[Wr[0]+4.4*cos(g),Wr[1]+1.4,Wr[2]+4.4*sin(g)],[Wr[0]+4.4*cos(g),Wr[1]+4.4,Wr[2]+4.4*sin(g)],.16)})});
  neckOf(skin);
  loft(H,skin,HEAD.map(([y,w,l,z])=>[y,w*.95,l*.97,z]),.88,0,0,40);
  earsOf(skin);noseOf(skin,.9);
  // freckles
  many(26,()=>{const x=(rnd()-.5)*9,y=162+rnd()*3.4;ball(H,0xb07858,x,y,hzOf(x,y)+.02,.22,.22,.1,0,5)});
  // the eyes, open all the way: large whites, a tiny iris, lids pulled back
  side(s=>{const x=s*3.5,y=166.4,r=1.75,z=hzOf(x,y)-r*.55;
   ball(H,shade(skin,.6),x,y,z-.3,r*1.25,r*1.2,r*.7,0,14);
   ball(H,0xf2f0ea,x,y,z,r,r,r,0,16);
   many(3,i=>line(H,0xc04a40,[x+s*r*.96,y+r*(.3-.3*i),z+r*.3],[x+s*r*.5,y+r*(.15-.15*i),z+r*.86],.07));
   ball(H,0x3a6a3a,x,y,z+r*.9,r*.3,r*.3,r*.15,0,10);ball(H,0x050505,x,y,z+r*.98,r*.14,r*.14,r*.08,0,6);
   tube(H,shade(skin,.85),path(10,t=>{const a=PI*(.05+.9*t);return [x+r*1.15*cos(a),y+r*1.15*sin(a),z+r*(.4+.25*sin(PI*t))]}),r*.14,1,0,6);
   tube(pos.brow?'brow':H,0x8a2a18,path(6,t=>[x+s*r*(-1+2.1*t),y+r*2.1+.5*sin(PI*t),hzOf(x,y+r*2)+.3]),.3,1,0,5)});
  // a small open mouth
  ball(pos.jaw?'jaw':H,0x3a1010,0,157.4,hzOf(0,157.4)-.1,1.6,1.1,.6,0,12);
  hoop(pos.jaw?'jaw':H,0xb06a60,0,157.4,hzOf(0,157.4)-.3,1.7,.7,.4);
  // a mass of red hair, falling past the shoulders
  loft(H,hairC,[[150,9.8,6,-3.4],[158,10.6,8.6,-1.6],[164,10.4,10,.2],[170,9.6,10.4,.8],[175,7.6,8.8,.4],[178.6,4.8,5.8,.2],[180,1,1.2,.2]],.88,.06);
  many(34,(i,t)=>{const a=PI*(-.18+1.36*t),x=10*cos(a),z=.4-10.2*sin(a),len=18+rnd()*14,w=rnd()-.5;
   tube(H,shade(hairC,.75+.45*rnd()),path(6,u=>[x*(1+.25*u)+w*3*sin(u*4),170-len*u,z*(1+.15*u)+w*2*u]),path(6,u=>1.6-1.1*u),1,0,6)});
  many(10,(i,t)=>{const x=-7+14*t;tube(H,shade(hairC,.8+.3*rnd()),[[x*.5,179,hzOf(x*.5,176)-1],[x,174,hzOf(x,174)+.6],[x*1.25,168,hzOf(x*1.25,168)+.4]],[1.3,1.1,.4],1,0,6)});
  break;
 }
 case 'king':{
  // THE KING. A crowned statue in pale weathered stone: a full robe with a carved ermine collar, a long
  // beard, a goblet in one hand. The crown and trims still carry their gold leaf. The eyes burn.
  fitRig();
  const stone=0x8a857c,dark=0x5a564e,light=0xb0aa9e,leaf=0xc8a040,moss=0x4a5a34,glow=0xff6a20;
  // a stone base and the hem of the robe, all one block from the ground
  loft('hips',stone,[[0,22,18,1],[4,22,18,1],[4.6,20,16,1]],.3,0,0,24);
  const RR=[[4,21,17,1.2],[24,20,15.6,1],[48,18.6,14,.8],[72,17,12.4,.5],[92,15.8,11,.3]];
  loft('hips',stone,RR,.86,.1);
  many(12,(i,t)=>{const a=-.4+t*(PI+.8),x=19.6*cos(a),z=1-15.6*sin(a);line('hips',dark,[x,6,z],[x*.82,88,z*.72],.5)});
  tube('hips',leaf,path(40,t=>[21.2*cos(t*tau),6.4,1.2-17.2*sin(t*tau)]),.7,1,.15,6);
  many(5,i=>{const p=[(rnd()-.5)*30,3+rnd()*30];ball('hips',moss,p[0],p[1],zOn(RR,.86,p[0],p[1])-.4,3+rnd()*2,1.4,1.2,0,8)});
  const CR=[[88,16,11.2,.4],[100,15.6,11,.8],[114,17,11.8,1.4],[126,18.4,11.4,1],[134,18.8,10.4,0],[139,15,8.2,0],[142.6,7,6,.6]];
  const cz=(x,y)=>zOn(CR,.8,x,y);
  loft('torso',stone,CR,.8,.03);
  // belt and buckle, the robe's front opening, the ermine collar with its spots
  hoop('torso',dark,0,96,.6,16,11.4,1.4);block('torso',leaf,0,96,cz(0,96)+.8,2.6,2,.5,.15);
  side(s=>line('torso',dark,[s*1.4,98,cz(1.4,98)+.3],[s*2,132,cz(2,132)+.3],.35));
  loft('torso',light,[[128,19.8,12.4,0],[134,20.4,11.6,0],[139,16.4,9.4,0],[141,9,7,.6]],.75,.18,0,32);
  many(16,(i,t)=>{const a=PI*(.08+.84*t)+(i%2?PI:0);ball('torso',dark,19.6*cos(a)*.96,134,-11.4*sin(a)*.96,.8,1.6,.5,0,6)});
  sleevesOf(stone,stone,{w:1.18,k:1.05,each:(s,a,f,A,F,Wr)=>{
   tube(f,stone,[at(F,0,-6,0),at(Wr,s*1.4,4,2)],[6.6,7.6],1,0,16);tube(f,leaf,[at(Wr,s*1.4,4.4,2),at(Wr,s*1.4,3.6,2)],[7.7,7.7],1,.15,16);
   if(s>0){const G=at(Wr,0,-14,6);loft(f,stone,[[G[1]-8,3.6,3.6,G[2],G[0]],[G[1]-7,1.2,1.2,G[2],G[0]],[G[1]-1,1,1,G[2],G[0]],[G[1],3.4,3.4,G[2],G[0]],[G[1]+6,4.6,4.6,G[2],G[0]],[G[1]+6.4,4.2,4.2,G[2],G[0]]],1,0,0,24);
    hoop(f,leaf,G[0],G[1]+6.2,G[2],4.5,4.5,.35,.15)}}});
  limb('torso',stone,[0,138,1.2],[0,153,2],5.6,5.2);
  loft(H,stone,HEAD.map(([y,w,l,z])=>[y,w*1.02,l,z]),.88,0,0,40);
  earsOf(stone);noseOf(light,1.2);
  // deep-set burning eyes under a heavy carved brow
  side(s=>{const x=s*3.5,y=166.4,z=hzOf(x,y)-1;ball(H,0x1a1612,x,y,z,1.8,1.3,1,0,12);ball(H,glow,x,y,z+.6,.9,.7,.5,2.2,10);
   tube(H,light,path(6,t=>[x+s*2.6*(-1+2*t),y+2-.6*s*(t-.5),hzOf(x,y+2)+.4]),.9,1,0,6)});
  // moustache and a long carved beard in locks
  side(s=>tube(H,light,[[s*.4,160.4,hzOf(0,160)+1.6],[s*3.4,159.6,hzOf(3,160)+1],[s*5.4,157,hzOf(5,157)+.2]],[1,.9,.4],1,0,8));
  many(11,(i,t)=>{const x=-6+12*t,len=16+8*sin(PI*t);tube(H,shade(light,.88+.2*(i%2)),path(8,u=>[x*(1-.5*u),157-len*u,hzOf(x,157)+.4+2.8*sin(u*1.6)]),path(8,u=>1.8-1.4*u*u),1,0,8)});
  // hair falling to the shoulders behind the crown
  many(16,(i,t)=>{const a=PI*(-.12+1.24*t),x=9*cos(a),z=.6-9.6*sin(a);tube(H,shade(stone,.9+.2*(i%2)),path(5,u=>[x*(1+.15*u),172-22*u,z*(1+.1*u)]),path(5,u=>1.6-.6*u),1,0,6)});
  loft(H,stone,[[166,8.6,9.6,.6],[172,8.2,9.6,.8],[176,6.6,7.8,.4]],.86,.05);
  // the crown: a gilded band, eight tall points, set stones
  loft(H,leaf,[[172,8.4,9.4,.8],[176.4,8.8,9.8,.8]],.9,0,.15,40);
  many(8,(i,t)=>{const a=t*tau,x=8.8*sin(a),z=.8+9.8*cos(a);spike(H,leaf,[x,175.6,z],[x*1.15,186,z*1.12],2.4,0,.15,.35);ball(H,i%2?0x7a2030:0x2a4a7a,x*1.02,174.2,z*1.02+(z>0?.3:-.3),.9,.9,.5,.3,8)});
  // cracks and chips
  tube(H,0x2a2620,[[2,176,hzOf(2,176)],[4,171,hzOf(4,171)+.1],[3.4,165.4,hzOf(3.4,165)+.1]],.14,1,0,4);
  tube('torso',0x2a2620,[[-8,130,cz(-8,130)],[-5,118,cz(-5,118)+.1],[-9,104,cz(-9,104)+.1]],.16,1,0,4);
  break;
 }
 case 'dentists':{
  // DENTISTS. Hunched people in torn scrubs, grown over with gum and teeth. Pink gum has spread across
  // the shoulders, the arms and most of the face, and every swelling has teeth in it. One still wears a head mirror.
  fitRig();
  const skin=0xb89886,scrub=0x6a9a8a,gum=0xc06a72,gumD=0x8a3a46,tooth=0xf0ead8,shoe=0xd8d8d0;
  const teeth=(b,p,n,r,dir,sp=1)=>many(n,(i,t)=>{const a=t*tau,q=[p[0]+r*cos(a)*sp,p[1]+r*sin(a),p[2]];spike(b,shade(tooth,.9+.1*rnd()),q,[q[0]+dir[0]+cos(a)*.8,q[1]+dir[1]+sin(a)*.8,q[2]+dir[2]],.9+.4*rnd(),0,0,.8)});
  trousers(scrub,0);
  side(s=>{const {k,A}=legsOf(s);loft(k,shoe,[[0,4.6,11.4,4,A[0]],[2,4.8,11.8,4.2,A[0]],[5.4,4.4,10.4,3.6,A[0]],[8.4,3.6,6,1.6,A[0]],[9.6,3,3.6,.6,A[0]]],.6);hoop(k,0x9a9a90,A[0],1.2,4.2,4.85,11.85,.6)});
  loft('hips',scrub,[[80,15,10.2],[87,15.6,10.6],[93,15.4,10.4]],.75);
  const TR=[[86,16,10.8,0],[96,15.6,10.6,.6],[108,15.8,10.8,1],[120,17,11.2,1],[131,18,10.8,.4],[137,17.6,9.8,0],[141,13.6,8,.2],[144,7,6,.8]];
  const tz=(x,y)=>zOn(TR,.8,x,y);
  loft('torso',scrub,TR,.8,.01);
  // V neck, a breast pocket with pens, rips
  side(s=>tube('torso',shade(scrub,.7),path(8,t=>{const y=142-12*t,x=s*(6-5*t);return [x,y,tz(x,y)+.2]}),.4,1,0,5));
  block('torso',shade(scrub,.85),-9,124,tz(-9,124)+.3,3.6,3.4,.3);line('torso',0x2a4a8a,[-10,126,tz(-10,126)+.6],[-10,130,tz(-10,130)+.6],.35);line('torso',0xc02a2a,[-8.4,126,tz(-8.4,126)+.6],[-8.4,129.4,tz(-8.4,129)+.6],.35);
  // gum growths: over the shoulders and chest, studded with teeth
  [[8,132,1,6.4],[-12,128,1,5],[4,112,1,4],[13,104,1,3.4]].forEach(([x,y,f,r])=>{const z=tz(x,y);ball('torso',gum,x,y,z-r*.3,r,r*.8,r*.7,0,14);ball('torso',gumD,x,y,z+r*.32,r*.5,r*.35,.4,0,10);teeth('torso',[x,y,z+r*.25],7,r*.62,[0,0,1.8])});
  sleevesOf(scrub,skin,{nail:0x8a6a5a,each:(s,a,f,A,F,Wr)=>{
   ball(a,gum,s*20,116,1,4.6,6,4.6,0,12);teeth(a,[s*24.2,116,1],5,2.6,[s*1.8,0,0]);
   ball(f,gum,Wr[0],Wr[1]+10,Wr[2]+2,4.2,5,4.4,0,12);teeth(f,[Wr[0],Wr[1]+10,Wr[2]+6.2],6,2.4,[0,0,1.6]);
   many(3,i=>spike(f,tooth,at(Wr,s*(i-1)*1.4,-10,1.6),at(Wr,s*(i-1)*1.6,-13.2,2.4),.8,0,0,.8))}});
  neckOf(skin);ball('torso',gum,-3,146,4,4.4,4,3.6,0,12);
  loft(H,skin,HEAD,.88,0,0,40);earsOf(skin);
  // the face is mostly gum now: one human eye left, a mouth-in-a-mouth where the jaw was
  eyesOf({skin,iris:0x4a3a2a,r:1.3,x:3.4,brow:0x3a2a20});
  ball(H,gum,-3.4,163,hzOf(-3.4,163)-1.4,5.2,6.4,3.6,0,16);ball(H,gumD,-3.8,163,hzOf(-3.8,163)+1.2,2,2.6,.8,0,10);
  teeth(H,[-3.8,163,hzOf(-3.8,163)+1.6],9,2.4,[0,0,1.6]);
  const JW=pos.jaw?'jaw':H;
  ball(JW,gum,0,156.4,hzOf(0,156.4)-.6,5.6,3.6,3.2,0,16);ball(JW,0x2a0a10,0,156.4,hzOf(0,156.4)+1.7,3.4,1.8,1,0,12);
  many(13,(i,t)=>{const x=-3.6+7.2*t;spike(JW,tooth,[x,158,hzOf(x,158)+1.4],[x*1.05,156.8,hzOf(x,157)+2.4],.8,0,0,.8);spike(JW,tooth,[x,154.8,hzOf(x,155)+1.4],[x*1.05,156,hzOf(x,156)+2.4],.75,0,0,.8)});
  noseOf(skin);
  // patchy hair and the head mirror on its band
  loft(H,0x2a2018,[[166,8,9,.6],[171,7.8,9.2,.8],[175,6.4,7.8,.4],[177.6,3.6,4.6,.2]],.86,.08);
  hoop(H,0x1a1a1a,0,173,1.2,8.3,9.6,.6);
  ball(H,0x4a4a4a,2,174,hzOf(2,174)+1.2,3.2,3.2,.6,0,16);ball(H,0xe8f0f4,2,174,hzOf(2,174)+1.6,2.6,2.6,.3,.6,16);ball(H,0x111111,2,174,hzOf(2,174)+1.85,.5,.5,.2,0,6);
  break;
 }
 case 'pirateclark':{
  // PIRATE CLARK. The Still Life of Clark in the Cap'n Clark costume from his own furniture-store ads (Backrooms,
  // A24 2026): eight feet tall and starved thin. A dirty brown tricorn with gold trim and a long cream plume, a long
  // mustard waistcoat flaring into a skirt, sage shirt sleeves, a black belt, a lavender sash, brown knee breeches,
  // and an amber wooden peg like a chair leg for his left shin. Clark's face, copied wrong: long and gaunt, a short
  // black beard, bulging eyes that never blink, a second nose, a second eye half out of the brow, and a fixed frown.
  // Long hands. Dried blood down the waistcoat and on his fingers. He does not smile.
  const hs=[1.12,1.44,1.2];
  fitRig(Object.assign(fitK(),{head:hs,brow:hs}));
  const skin=0x2c1912,skinD=shade(skin,.55),vest=0x86661e,vestD=shade(vest,.6),sage=0x6e8a6c,breech=0x3e2a1c,stock=0x8a8270,shoe=0x15100c,
   sash=0x9884b4,belt=0x121010,hair=0x0c0a09,wood=0xb06e2a,hatC=0x3a2618,blood=0x3a0a0a,bloodL=0x5a1410,JW=H; // the jaw bone's rest pose sits apart from the head's, so the whole face rides the head
  // knee breeches gathered just below the knee, buttoned on the outside
  side(s=>{const {l,k,D,K,A}=legsOf(s);
   limb(l,breech,D,K,7.2,5.5);
   tube(k,breech,[at(K,0,2,0),at(K,0,-5,.3)],[5.5,5],1,0,16);
   hoop(k,shade(breech,.6),K[0],K[1]-5,K[2]+.3,5.1,5.1,.7);
   many(3,i=>ball(k,0x8a6a30,K[0]+s*5.2,K[1]-.6-i*1.7,K[2]+.6,.42,.42,.3,0,6));
   if(s<0){
    // his right leg: a grubby stocking down into a buckled black shoe
    limb(k,stock,at(K,0,-5,0),at(A,0,4,0),4.7,3.5);
    loft(k,shoe,[[0,4.4,11.4,4,A[0]],[1.5,4.6,11.8,4.2,A[0]],[4.4,4.3,10.6,3.8,A[0]],[7,3.4,6.6,2,A[0]],[8.4,2.6,3.6,.8,A[0]]],.55);
    hoop(k,0x050404,A[0],1,4.2,4.65,11.85,.5);
    block(k,0x9a8450,A[0],5.4,12.2,2,1.4,.4);block(k,shoe,A[0],5.4,12.6,1.2,.7,.2);
   }else{
    // his left shin is gone: a turned amber wooden peg, like a chair leg, strapped under the knee
    const x=A[0],z=1.8;
    loft(k,0x2a2420,[[0,1.9,1.9,z,x],[1.6,2.1,2.1,z,x],[1.9,2.2,2.2,z,x]],1,0,0,16); // iron ferrule
    loft(k,wood,[[1.8,2,2,z,x],[9,2.5,2.5,z,x],[13,2.5,2.5,z,x],[13.6,3.3,3.3,z,x],[15.4,3.5,3.5,z,x],[16.2,2.8,2.8,z,x],[24,3.1,3.1,z,x],[29,3.8,3.8,z,x],[30,4.5,4.5,z,x],[32.6,4.5,4.5,z,x],[33.4,3.7,3.7,z,x],[35.6,3.7,3.7,z,x],[36.4,4.6,4.6,z,x],[41,5,5,z,x],[42.4,4.4,4.4,z,x]],1,0,0,20);
    [14.5,31.3,36].forEach(y=>hoop(k,shade(wood,.55),x,y,z,y<20?3.55:4.6,y<20?3.55:4.6,.28));
    many(7,(i,t)=>{const a=tau*t+.4;line(k,shade(wood,.78),[x+cos(a)*2.55,4,z+sin(a)*2.55],[x+cos(a)*3.25,24,z+sin(a)*3.25],.12)});
    [38.4,40.6].forEach(y=>{hoop(k,0x2a1a10,x,y,z,5.2,5.2,.55);block(k,0x6a6458,x+4.8,y,z+1.4,.6,.5,.5)});
   }
  });
  loft('hips',breech,[[80,14,9.8],[87,14.6,10.2],[93,14.4,10]],.75);
  // the long waistcoat: a starved, narrow body, the shoulders sharp, flaring into a skirt below the belt
  const CR=[[86,14.2,9.9,0],[96,13.2,9.2,.4],[108,13.4,9.4,.8],[120,15.2,10,1],[131,16.8,10,.4],[137,16.8,9.2,0],[141,12.6,7.4,.2],[144,6.2,5.4,.8]];
  const cz=(x,y)=>zOn(CR,.8,x,y);
  loft('torso',vest,CR,.8,.004);
  mantle('hips',vest,93,0,14.6,34,19.5,vestD,10,4,.72);
  // an open V down to the breastbone: the sage shirt behind brown lacing
  const VO=y=>y>117?.6+(y-117)*.2:0;
  many(26,(i,t)=>{const y=117+t*25,w=VO(y);if(w>.3)block('torso',sage,0,y,cz(0,y)+.12,w,.62,.22)});
  side(s=>{line('torso',vestD,[s*VO(117.4),117.4,cz(0,117.4)+.3],[s*VO(141.4),141.4,cz(VO(141),141)+.3],.32);
   spike('torso',sage,[s*1.4,142.6,cz(1.4,142.6)+.4],[s*6,138.6,cz(6,138.6)+.9],2.2,0,0,.3)});
  const eyes=path(5,t=>117.8+t*21.6);
  eyes.forEach((y,i)=>side(s=>ball('torso',0x2a1a0c,s*(VO(y)+.75),y,cz(VO(y)+.75,y)+.32,.3,.3,.18,0,6)));
  eyes.slice(0,-1).forEach((y,i)=>{const y2=eyes[i+1];side(s=>line('torso',0x5a3a1c,[s*(VO(y)+.75),y,cz(VO(y),y)+.45],[-s*(VO(y2)+.75),y2,cz(VO(y2),y2)+.45],.16))});
  // dull brass buttons to the belt, a front seam, and the dried blood streak beside them
  line('torso',vestD,[0,117,cz(0,117)+.2],[0,94,cz(0,94)+.2],.18);
  many(4,i=>{const y=114-i*5.6;ball('torso',0x8a6a2a,1.5,y,cz(1.5,y)+.45,.62,.62,.3,0,8);ball('torso',0x4a3414,1.5,y,cz(1.5,y)+.7,.3,.3,.1,0,6)});
  tube('torso',blood,path(10,t=>{const y=121-24*t,x=-2.6-.9*sin(t*5)-t*1.4;return [x,y,cz(x,y)+.22]}),path(10,t=>1.5-.9*t+.3*sin(t*9)),.22,0,6);
  many(9,()=>{const x=-6+rnd()*5,y=96+rnd()*30;ball('torso',rnd()<.5?blood:bloodL,x,y,cz(x,y)+.12,.3+rnd()*.6,.3+rnd()*.7,.12,0,6)});
  // the wide black belt with a gold buckle, the lavender sash above it, knotted at his left hip
  hoop('hips',belt,0,92,.2,14.8,10.4,1.7);
  block('hips',gold,0,92,cz(0,92)+1.7,2.8,2.3,.45);block('hips',belt,0,92,cz(0,92)+2,1.6,1.2,.3);
  hoop('torso',sash,0,96.6,.3,14,9.9,2.2);hoop('torso',shade(sash,.78),0,95.2,.3,14.1,10,.5);
  ball('torso',sash,13.6,96,3.6,2.4,2.2,2,0,12);
  [[-1.2,62],[1.6,68]].forEach(([dz,y2],i)=>spike('hips',shade(sash,.86+i*.16),[14,94.6,3.6+dz],[15.6+i,y2,4+dz*1.4],3.4,0,0,.25));
  // sage sleeves under sharp waistcoat shoulders, long hands with long nails, blood dried on his fingers
  sleevesOf(sage,skin,{w:.84,k:1.75,pad:vest,nail:0x9a8a6a,each:(s,a,f,A,F,Wr)=>{
   tube(f,shade(sage,.8),[at(Wr,0,4.6,0),at(Wr,0,2.4,0)],[4.1,3.9],1,0,16);
   line(a,shade(sage,.7),at(A,0,-8,4.6),at(F,0,4,4.2),.16);
   many(s<0?7:3,()=>ball(f,rnd()<.5?blood:bloodL,Wr[0]+(rnd()-.5)*2.4,Wr[1]-12-rnd()*12,Wr[2]+(rnd()-.5)*5,.5+rnd()*.6,.7+rnd(),.5,0,6))}});
  // a long thin neck, its tendons standing out
  limb('torso',skin,[0,138,1.2],[0,153,2],4.3,3.9);
  side(s=>line('torso',shade(skin,1.1),[s*2.2,140.6,4.6],[s*3.2,151,3.4],.5));
  ball('torso',shade(skin,1.05),0,146,5.4,1.1,1.5,.8,0,8);
  // the head: Clark's own skull, drawn long and hollow
  loft(H,skin,HEAD,.88,0,0,40);
  ball(JW,skin,0,151.6,hzOf(0,152.6)-2.6,4.2,3.4,3.2,0,14); // a jaw too long for the face
  earsOf(skin);
  // gaunt: the cheeks cave in under the cheekbones
  side(s=>ball(H,shade(skin,.8),s*5.6,160.6,hzOf(5.6,160.6)-.66,1.8,2.6,.7,0,12));
  // close-cropped black hair under the hat, short sideburns into the beard
  loft(H,hair,[[162,8.1,9.1,.2],[168,8.25,9.5,.1],[173.5,7,8.2,-.2],[176.6,4,5,-.3]],.88,.01,0,32);
  // the beard: short and black, a strap along the jaw and a chin beard, a thin moustache drooping past the mouth
  side(s=>tube(JW,hair,[[s*7.4,163,2.6],[s*7.2,158,4.4],[s*5.6,153.6,7.4],[s*2.6,150.8,9.4],[0,150.4,10]],[1.3,1.4,1.5,1.6,1.7],1,0,10));
  ball(JW,hair,0,152,hzOf(0,152.6)-1.9,4.4,3.4,3.1,0,14);
  many(30,()=>{const x=(rnd()-.5)*12,y=150.6+rnd()*6,z=hzOf(x,y);if(abs(x)>3||y<154.6)ball(JW,shade(hair,1.4),x,y,z+.25+rnd()*.4,.22,.22,.22,0,5)});
  tube(H,hair,path(12,t=>{const x=-3+6*t;return [x,158.5-.5*pow(abs(x)/3,2),hzOf(x,158.5)+.28]}),path(12,t=>.2+.18*sin(PI*t)),.5,0,6);
  side(s=>tube(H,hair,path(5,t=>[s*(3.3+.5*t),158.2-5.6*t,hzOf(s*3.6,158.2-5.6*t)+.25]),path(5,t=>.32+.22*t),.6,0,6)); // the moustache runs down into the chin beard
  // the fixed frown: lips pressed thin, corners dragged down, deep folds from the nose and a puckered chin
  // lips pressed thin, the corners dragged down
  tube(H,0x1c0d0a,path(12,t=>{const x=-3.2+6.4*t;return [x,157.3-1.3*pow(abs(x)/3.2,2)+.1*sin(PI*t),hzOf(x,157.3)+.2]}),path(12,t=>.25+.12*sin(PI*t)),.7,0,6);
  tube(H,0x221210,path(12,t=>{const x=-2.7+5.4*t;return [x,156.5-1.1*pow(abs(x)/3.2,2)-.25*sin(PI*t),hzOf(x,156.4)+.15]}),path(12,t=>.22+.2*sin(PI*t)),.7,0,6);
  tube(JW,0x080404,path(12,t=>{const x=-3+6*t;return [x,156.95-1.25*pow(abs(x)/3.2,2),hzOf(x,156.9)+.32]}),.2,1,0,5);
  
  // two noses: his own, and a second smaller one pushing out beside it
  const nose=(dx,dy,q)=>{
   tube(H,skin,[[dx,168+dy,hzOf(dx,168+dy)-.4],[dx,165+dy,hzOf(dx,165+dy)+.6*q],[dx,162.2+dy,hzOf(dx,162.2+dy)+1.9*q]],[1,1.2,1.5*q],1,0,10);
   side(s=>ball(H,skin,dx+s*1.35*q,161.9+dy,hzOf(dx+s*1.35*q,161.9+dy)+.5*q,.8*q,.75*q,.8*q,0,10));
   side(s=>ball(H,0x0c0604,dx+s*.8*q,161.1+dy,hzOf(dx+s*.8*q,161.1+dy)+1.35*q,.42*q,.26*q,.3*q,0,6))};
  nose(0,0,1.15);nose(-2.7,-1.1,.78);
  ball(H,skinD,-1.4,163,hzOf(-1.4,163)+.2,.5,2.4,.4,0,6); // the seam where they meet
  // eyes that bulge and never blink: whites showing all round, small irises, red-veined, lids pulled back
  const eyeAt=(x,y,r,lx=0,ly=0)=>{const z=hzOf(x,y),c=z-r*.25;
   ball(H,shade(skin,.5),x,y,z-r*.85,r*1.4,r*1.2,r*.8,0,14);
   ball(H,0xe4d8c4,x,y,c,r,r*.95,r,0,18);
   const ix=x+lx*r,iy=y+ly*r;
   ball(H,0x2a160c,ix,iy,c+r*.93,r*.33,r*.33,r*.1,0,12);ball(H,0x030303,ix,iy,c+r*.99,r*.13,r*.13,r*.05,0,8);
   ball(H,0xffffff,ix-r*.1,iy+r*.12,c+r*1.02,r*.05,r*.05,r*.03,1,6);
   many(6,(i,t)=>{const a=tau*t+.5;tube(H,0x9a2a24,[[x+cos(a)*r*.9,y+sin(a)*r*.86,c+r*.44],[x+cos(a+.25)*r*.55,y+sin(a+.25)*r*.52,c+r*.83]],.05,1,0,4)});
   tube(H,shade(skin,.85),path(10,t=>{const a=PI*(.06+.88*t);return [x+r*1.1*cos(a),y+r*1.04*sin(a),c+r*.2+r*.32*sin(PI*t)]}),r*.15,1,0,6);
   tube(H,skinD,path(10,t=>{const a=-PI*(.1+.8*t);return [x+r*1.08*cos(a),y+r*1.06*sin(a)-.25,c+r*.2+r*.28*sin(PI*t)]}),r*.22,1,0,6)};
  eyeAt(3.5,166.6,1.6,.05,-.04);eyeAt(-3.5,166.6,1.6,-.04,-.04);
  // the second eye, half out of his left brow, looking somewhere else
  eyeAt(6,169.8,1.05,.28,.22);
  ball(H,skin,6,168.9,hzOf(6,168.9)-.5,1.7,.9,1.2,0,10);
  // brows: the left wrenched high, the right low and knotted; the forehead furrowed above
  tube(pos.brow?'brow':H,hair,path(8,t=>{const x=1.4+5*t;return [x,170.6+1.6*sin(PI*t*.9)+.6*t,hzOf(x,170.6)+.35]}),path(8,t=>.5-.25*t),1,0,5);
  tube(pos.brow?'brow':H,hair,path(8,t=>{const x=-1.2-5.2*t;return [x,169.5+.9*t-.3*sin(PI*t),hzOf(x,169.5)+.75]}),path(8,t=>.55-.25*t),1,0,5);
  many(3,i=>tube(H,skinD,path(6,t=>{const x=-3+7.4*t;return [x,172.6+i*1.3+.8*t*sin(PI*t),hzOf(x,172.6+i*1.3)+.12]}),.16,1,0,4));
  // the tricorn: dirty brown felt, three walls turned up with a point to the front, a gold trim, a long cream plume
  loft(H,hatC,[[172.4,11.2,11.8,.4],[173.4,9.4,10.4,.4],[178.5,8.6,9.8,.3],[181.6,7.4,8.4,.2],[182.8,3,3.4,.2]],.9,0,0,32);
  many(3,i=>{const a=i*tau/3-PI/2;
   const wall=path(12,t=>{const b=a-PI/3+t*tau/3,r=13.6-3.8*sin(PI*t);return [r*cos(b),174+3.6*sin(PI*t),.4-r*sin(b)]}),hw=j=>1.8+3.4*sin(PI*j/12);
   tube(H,hatC,wall,path(12,t=>hw(t*12)),.36,0,8);
   tube(H,0xa8823a,wall.map(([x,y,z],j)=>[x,y+hw(j),z]),.34,1,0,5)});
  many(10,()=>{const a=rnd()*tau;ball(H,shade(hatC,1.5),7.4*cos(a),177+rnd()*4,.3-8.6*sin(a),1+rnd(),1+rnd(),.2,0,6)});
  const PL=path(14,t=>[6.4+7*t,180+7.6*sin(t*2.4),-1.6-10*t]);
  tube(H,0xeee2c4,PL,PL.map((_,i)=>.3+2.6*sin(PI*i/14)),.22,0,8);
  tube(H,0xd8ccae,PL.map(([x,y,z])=>[x,y+.3,z]),.18,1,0,5);
  PL.forEach(([x,y,z],i)=>{if(i%2&&i<13)spike(H,0xf4ead2,[x,y,z],[x+1.4,y-2.4-rnd(),z-1],.7,0,0,.3)});
  break;
 }
 case 'tvheads':{
  // TV HEADS. Backrooms Remodeling Co. staff: a navy work polo with the company patch, cargo trousers, a tool
  // belt and boots. Where the head should be there is an old wood-cased television, on, showing an ad.
  fitRig();
  const polo=0x1e2a44,khaki=0x7a6a4a,boot=0x3a2614,wood=0x5a3a22,bezel=0x2a2a2c,screen=0x6ad8c8,skin=0xc49a80;
  trousers(khaki,0);
  side(s=>{const {l,k,D,K,A}=legsOf(s);block(l,shade(khaki,.85),D[0]+s*7.2,66,3,1.4,5,4.4);line(l,shade(khaki,.6),[D[0]+s*8.6,70,-1],[D[0]+s*8.6,70,7],.2);
   loft(k,boot,[[0,5,12.4,4.2,A[0]],[2.2,5.2,12.8,4.4,A[0]],[6,5,11,3.6,A[0]],[10,5.2,6.2,1,A[0]],[16,5.4,5.8,1,A[0]]],.55);
   hoop(k,0x140c06,A[0],1.1,4.4,5.25,12.85,.7);many(4,i=>line(k,0xc8b890,[A[0]-2,8.6-i*.6,9+i*1.6],[A[0]+2,8.6-i*.6,9+i*1.6],.22))});
  loft('hips',khaki,[[80,15,10.2],[87,15.6,10.6],[93,15.4,10.4]],.75);
  // tool belt: a tape measure, a hammer loop, pouches
  hoop('hips',0x3a2614,0,91,.2,16,11,1.8);block('hips',0xa8a8a0,0,91,11.6,1.8,1.6,.4);
  block('hips',0xe0b020,-12,86,8.6,3,3.4,2);ball('hips',0x222222,-12,86,10.8,1.4,1.4,.4,0,8);
  block('hips',0x4a3420,12,86,8.4,3.4,4.4,1.8);line('hips',0x8a8a8a,[14.4,84,6],[14.4,72,6.4],.5);block('hips',0x2a2a2a,14.4,85.6,6,2.6,1,1);
  const PR=[[86,15.8,10.8,0],[96,15.4,10.6,.6],[108,15.6,10.8,1],[120,16.8,11.2,1],[131,17.8,10.8,.4],[137,17.6,9.8,0],[141,13.6,8,.2],[144,7,6,.8]];
  const pz=(x,y)=>zOn(PR,.8,x,y);
  loft('torso',polo,PR,.8,.004);
  // collar, placket, the company patch, an ID badge
  side(s=>spike('torso',polo,[s*1,143.4,pz(1,143)+.5],[s*6.4,139.6,pz(6.4,139.6)+.9],2.4,0,0,.3));
  block('torso',shade(polo,.85),0,136,pz(0,136)+.25,1.4,5,.3);many(2,i=>ball('torso',0xe8e4dc,0,138-i*4,pz(0,138-i*4)+.6,.45,.45,.2,0,6));
  block('torso',0xe0b020,-9,128,pz(-9,128)+.35,3.6,2.4,.2);block('torso',polo,-9,128,pz(-9,128)+.55,2.6,.5,.08);block('torso',polo,-9.8,127,pz(-9.8,127)+.55,.4,.9,.08);
  block('torso',0xf0f0ea,7,118,pz(7,118)+.6,2.4,3.4,.2);block('torso',0x8ad8f0,7,119.4,pz(7,119.4)+.8,1.6,1.2,.08);wire('torso',0x1a3a8a,[3,140,pz(3,140)+.5],[7,121.4,pz(7,121.4)+.7],.18,.1);
  sleevesOf(polo,skin,{nail:0xd8a892,each:(s,a,f,A,F,Wr)=>{ball(a,polo,s*18.6,128,-.2,6.8,4.4,6.8,0,14);hoop(a,shade(polo,.75),s*18.6,124,-.2,6.4,6.4,.4)}});
  // a cable bundle up from the collar into the set
  many(3,i=>tube('torso',[0x1a1a1a,0x3a3a3a,0x8a1a1a][i],[[(i-1)*1.4,139,1.2],[(i-1)*1.6,146,2],[(i-1)*1.2,152,2.6]],.9,1,0,6));
  // the television: wood case, bezel, a curved glowing screen with scanlines and an ad, knobs, rabbit ears
  block(H,wood,0,164,1,12,9.6,10.6);
  block(H,bezel,-2.6,164,11.2,8.6,7.6,.8);
  loft(H,screen,[[157.6,7.2,.6,11.6,-2.6],[164,7.6,1.2,11.6,-2.6],[170.4,7.2,.6,11.6,-2.6]],.3,0,1.6,24);
  many(12,i=>line(H,shade(screen,.6),[-9.6,158.4+i*1,12.9],[4.4,158.4+i*1,12.9],.14,1));
  ball(H,0xff9a3a,-4.6,165.4,13,2.8,2.2,.3,2.4,14);block(H,0xfff0d0,.2,161,13,2.8,.8,.2,2);block(H,0xfff0d0,-.6,159,13,2,.5,.2,2);
  block(H,shade(wood,.7),9,164,11.2,2.4,8,.6);
  [[9,168],[9,163.4]].forEach(([x,y])=>{ball(H,0x8a8a84,x,y,12.2,1.3,1.3,.9,0,10);line(H,0x2a2a2a,[x,y,13.1],[x,y+1,13.1],.2)});
  many(6,i=>line(H,0x1a1a1a,[7.4,158.8+i*.8,11.9],[10.6,158.8+i*.8,11.9],.16));
  ball(H,0x2a2a2a,0,173.6,0,3.6,1.2,3,0,12);
  side(s=>{line(H,0x9a9a9a,[s*1,174,0],[s*9,192,-3],.3);ball(H,0x9a9a9a,s*9,192,-3,.6,.6,.6,0,6)});
  block(H,shade(wood,.6),0,154.6,1,10,.6,9);
  break;
 }
 case 'headlesshunter':{
  // HEADLESS HUNTER. A man in a dark suit with no head: the collar ends in a raw stump. His shirt front is
  // soaked, his tie hangs loose, and he carries a crowbar that has been used.
  fitRig();
  const suit=0x1e1c22,shirt=0xd8d2c8,blood=0x5a0a10,bloodL=0x8a1218,skin=0xb89880,shoe=0x0a0808;
  trousers(suit);oxfords(shoe,null);
  loft('hips',suit,[[80,14.8,10],[87,15.4,10.4],[93,15.2,10.2]],.75);hoop('hips',0x0a0a0a,0,92,.2,15.4,10.5,1);
  const JR=[[86,16,10.8,0],[94,15.4,10.4,.4],[104,15.2,10.2,.8],[116,16.4,10.6,1],[128,17.8,10.6,.6],[135,18.2,9.8,0],[139.5,14.8,7.8,0],[142,7,6,.6]];
  const jz=(x,y)=>zOn(JR,.8,x,y);
  loft('torso',suit,JR,.8,.004);
  // the shirt front, soaked from the collar down, the tie pulled loose
  many(9,(i,t)=>{const y=139-t*25,w=5.6-t*4.8;block('torso',t<.55?shade(blood,1+t):shirt,0,y,jz(0,y)+.15,w,1.5,.25)});
  tube('torso',0x2a3a5a,path(8,t=>{const y=135-t*20;return [1.6*sin(t*2),y,jz(0,y)+.6]}),path(8,t=>.9+1*t),.3,0,8);
  side(s=>{spike('torso',shade(suit,1.25),[s*6.6,139,jz(s*6.6,139)+.4],[s*.6,112,jz(.6,112)+.5],3,.5,0,.22);
   block('torso',shade(suit,.8),s*10,100,jz(s*10,100)+.25,5,.8,.4)});
  ball('torso',0x0a0a0a,0,108,jz(0,108)+.3,.8,.8,.3,0,8);
  many(8,()=>{const x=(rnd()-.5)*22,y=110+rnd()*26;ball('torso',blood,x,y,jz(x,y)+.05,1+rnd()*1.6,1.4+rnd()*2.4,.3,0,8)});
  // the neck stump: the open collar, torn skin, the cut, a stub of spine
  hoop('torso',shirt,0,141.6,1.2,5.8,5.6,.9);
  limb('torso',skin,[0,138,1.2],[0,145,1.6],5,4.8);
  ball('torso',blood,0,145,1.6,4.7,1,4.5,0,16);ball('torso',0x2a0204,0,145.5,1.6,3.4,.7,3.2,0,12);ball('torso',bloodL,1.6,145.6,2.6,1.2,.5,1,0,8);
  many(7,(i,t)=>{const a=t*tau;spike('torso',skin,[4.6*cos(a),144.4,1.6+4.4*sin(a)],[5.2*cos(a+.2),146.6+rnd(),1.6+5*sin(a+.2)],1.6,0,0,.3)});ball('torso',0xe8dcc0,0,146.2,-.6,1.2,1,1.2,0,8);
  many(5,(i,t)=>{const a=t*tau;tube('torso',blood,[[4.4*cos(a),144.6,1.6+4.2*sin(a)],[4.8*cos(a),141-rnd()*3,1.6+4.6*sin(a)]],[.5,.2],1,0,5)});
  sleevesOf(suit,skin,{cuff:shirt,nail:0xb08878,each:(s,a,f,A,F,Wr)=>{if(s<0){
   // the crowbar, gripped in the right hand
   tube(f,0x3a3a40,[at(Wr,0,-4,1),at(Wr,0,-30,4),at(Wr,0,-36,6),at(Wr,0,-37,9)],.7,1,0,8);
   tube(f,0x3a3a40,[at(Wr,0,-4,1),at(Wr,0,8,0),at(Wr,0,11,-1.6),at(Wr,0,10.4,-4)],.7,1,0,8);
   many(4,i=>ball(f,blood,Wr[0],Wr[1]-26-i*2.6,Wr[2]+3.6+i*.6,1,1.2,1,0,8))}}});
  break;
 }
 case 'drowners':{
  // DROWNERS. Something in a long yellow raincoat with the hood up, wet through: rubber boots, toggles,
  // weed caught on it. Under the hood the face is swollen and blue-grey, the eyes milky, and water still drips.
  fitRig();
  const coat=0xd8a820,coatD=0x8a6a18,skin=0x7a8a8c,bootC=0x2a3a2a,weed=0x2a4a22,water=0x6ab8d0;
  side(s=>{const {l,k,D,K,A}=legsOf(s);limb(l,0x2a2a30,D,K,7,5.2);
   loft(k,bootC,[[0,5.2,12.4,4.2,A[0]],[2,5.4,12.8,4.4,A[0]],[6,5.2,10.6,3.4,A[0]],[10,5.6,6.4,1,A[0]],[34,6.4,7,1.4,A[0]],[38,7.2,7.8,1.6,A[0]]],.65);
   hoop(k,shade(bootC,.6),A[0],37.6,1.6,7.2,7.8,.6)});
  // the long coat, down past the knees
  const CR=[[40,21,16,1],[56,19.6,14.6,.8],[72,18,13,.6],[88,16.8,11.6,.4],[100,16.6,11.4,.8],[114,17.2,11.8,1.2],[126,18.4,11.4,.8],[134,18.6,10.4,0],[139,15.4,8.4,0],[143,8,7,.6]];
  const cz=(x,y)=>zOn(CR,.84,x,y);
  loft('hips',coat,CR.filter(r=>r[0]<=92),.84,.04);loft('torso',coat,CR.filter(r=>r[0]>=86),.84,.01);
  hoop('hips',coatD,0,40.6,1,21.2,16.2,.6);
  line('hips',coatD,[0,40,cz(0,40)+.2],[0,90,cz(0,90)+.2],.3);line('torso',coatD,[0,86,cz(0,86)+.2],[0,140,cz(0,140)+.2],.3);
  [[56,'hips'],[72,'hips'],[100,'torso'],[116,'torso'],[130,'torso']].forEach(([y,b])=>{block(b,0x3a2a14,2.2,y,cz(2.2,y)+.7,1.8,.6,.6);line(b,0x1a1a1a,[0,y,cz(0,y)+.4],[2,y,cz(2,y)+.8],.2)});
  side(s=>{block('hips',coatD,s*11,78,cz(s*11,78)+.3,4,.8,.5);line('torso',0xe8e8e0,[s*14,132,cz(s*14,132)],[s*16,102,cz(s*16,102)],.3)});
  // weed caught on the coat, water dripping off the hem
  many(7,()=>{const x=(rnd()-.5)*30,y=44+rnd()*40;tube('hips',weed,path(5,t=>[x+2*sin(t*3),y-8*t,cz(x,y)+.6]),path(5,t=>.6-.4*t),1,0,5)});
  many(10,(i,t)=>{const a=t*tau;ball('hips',water,21.4*cos(a),37+rnd()*2,1-16.4*sin(a),.5,.9,.5,.4,6)});
  sleevesOf(coat,skin,{w:1.12,k:1.15,nail:0x4a5a5a,each:(s,a,f,A,F,Wr)=>{hoop(f,coatD,Wr[0],Wr[1]+4.4,Wr[2],5,5,.5);many(3,i=>ball(f,water,Wr[0]+(i-1),Wr[1]-15-i*2,Wr[2]+1,.4,.8,.4,.4,6))}});
  neckOf(skin);
  // swollen drowned face, milky eyes, a slack mouth
  loft(H,skin,HEAD.map(([y,w,l,z])=>[y,w*1.08,l*1.02,z]),.88,0,0,40);
  noseOf(skin,1.1);
  eyesOf({skin,white:0xd0dcd8,iris:0xb0c0c0,r:1.4,lid:.25});
  side(s=>ball(H,shade(skin,.75),s*3.4,164.4,hzOf(s*3.4,164.4)-.3,1.8,.8,.5,0,10));
  ball(pos.jaw?'jaw':H,0x1a1418,0,157,hzOf(0,157),2.2,1.4,.7,0,12);hoop(pos.jaw?'jaw':H,0x4a5a5c,0,157,hzOf(0,157)-.2,2.4,.8,.45);
  many(8,(i,t)=>{const x=-6+12*t;tube(H,0x1a1a14,[[x,175,hzOf(x,175)-.8],[x*1.1,166,hzOf(x*1.1,166)-.6],[x*1.2,158,hzOf(x*1.2,158)-1.4]],[.7,.5,.2],1,0,5)});
  many(4,()=>{const x=(rnd()-.5)*8,y=153+rnd()*4;ball(H,water,x,y,hzOf(x,y)+.3,.4,.7,.4,.5,6)});
  // the hood, up, with a stiff brim
  loft(H,coat,[[152,10.4,10.4,-3],[159,11.6,11.4,-2.4],[166,12,12,-2],[172,11.2,11.4,-2],[177,9.4,9.8,-2.2],[180.6,6,6.4,-2.4],[182,1.4,1.4,-2.4]],.86,.02);
  tube(H,coatD,path(26,t=>{const a=PI*(-.12+1.24*t);return [11*cos(a),163+18*sin(a),8.6+1.6*sin(a)]}),1.6,1,0,8);
  side(s=>{line(H,0xe8e8e0,[s*5,153,hzOf(s*5,153)+1],[s*5.4,146,hzOf(s*5.4,150)+1],.25);ball(H,0x2a2a2a,s*5.4,145.6,hzOf(s*5.4,150)+1,.7,.9,.7,0,6)});
  break;
 }
 case 'wretches':{
  // WRETCHES. What is left of a wanderer who stayed too long: hunched and starved, the shirt rotted to rags,
  // torn jeans, bare feet, sores, matted hair over a sunken face and a mouth that hangs open to moan.
  fitRig();
  const skin=0x9a6a54,skinD=0x6a3a2c,rag=0x5a5240,jean=0x34404a,hairC=0x2a1a14,sore=0x6a1a1a;
  side(s=>{const {l,k,D,K,A}=legsOf(s);limb(l,jean,D,K,7.2,5);limb(k,skin,K,A,4.6,3.4);
   many(6,(i,t)=>spike(l,shade(jean,.8),at(K,s*(4*cos(t*tau)),0,4*sin(t*tau)),at(K,s*(4.6*cos(t*tau)),-4-rnd()*3,4.6*sin(t*tau)),1.4,0,0,.3));
   ball(k,skinD,K[0],K[1]-3,K[2]+4,3.4,4,2.4,0,10);
   loft(k,skin,[[0,3.6,10.4,3.6,A[0]],[2,3.8,10.6,3.6,A[0]],[4,3.4,8,2.4,A[0]],[6,2.8,4,.6,A[0]]],.7);
   many(5,i=>ball(k,skin,A[0]+(i-2)*1.4,1,13.4-abs(i-2)*.7,.7,.7,1.1,0,6))});
  loft('hips',jean,[[80,14.6,9.8],[87,15,10],[93,14.8,9.8]],.75);hoop('hips',0x2a1a10,0,91,.2,15,10,.8);
  // a starved trunk: ribs, a sunken belly, sores, the shirt in rags over one shoulder
  const TR=[[86,14,9.2,0],[96,12.8,8,1],[106,13.4,8.6,1.4],[118,15.6,9.8,1.6],[128,16.6,9.8,1],[135,16.8,9,0],[140,13,7.4,.2],[143,6.4,5.6,.8]];
  const tz=(x,y)=>zOn(TR,.82,x,y);
  loft('torso',skin,TR,.82);
  side(s=>many(6,i=>{const y=110+i*3.8;tube('torso',shade(skin,1.15),path(8,t=>{const x=s*(1.6+11*t);return [x,y-3*t*t,tz(x,y-3*t*t)+.3]}),.55,1,0,5)}));
  many(7,i=>ball('torso',shade(skin,1.1),0,98+i*6,zBack(TR,98+i*6)-.2,1.3,1.4,1,0,8));
  many(6,()=>{const x=(rnd()-.5)*24,y=96+rnd()*36;ball('torso',sore,x,y,tz(x,y),1.2+rnd(),1+rnd(),.4,0,8)});
  panel('torso',rag,TR,.82,y=>6.6,104,138,.4,6);
  many(5,(i,t)=>spike('torso',rag,[-6.6+t*13,104.4,tz(-6.6+t*13,104)+.4],[-6.6+t*13+(rnd()-.5)*3,96-rnd()*6,tz(-6.6+t*13,98)+.6],2.2,0,0,.3));
  tube('torso',rag,[[-8,140,1],[-14,136,-2],[-16,128,-5]],2.6,.4,0,8);
  sleevesOf(skin,skin,{w:.78,k:1.15,nail:0x2a1a10,pad:skin,each:(s,a,f,A,F,Wr)=>{ball(f,skinD,F[0],F[1]-1,F[2]-2,2.2,2.6,2,0,8);ball(a,sore,A[0]+s*2,122,A[2]+4,1,1.4,.4,0,6)}});
  limb('torso',skin,[0,138,1.2],[0,153,2],4.4,4);
  // a long sunken head, hollow cheeks, little lit eyes, the jaw hanging open
  const SK=HEAD.map(([y,w,l,z])=>[y,w*.92,l,z]);
  loft(H,skin,SK,.88,0,0,40);earsOf(skin);noseOf(skinD,1.1);
  side(s=>{ball(H,0x1a0e0a,s*3.4,166.2,hzOf(s*3.4,166.2)-1,1.8,1.4,.8,0,12);ball(H,0xffe8b0,s*3.4,166.2,hzOf(s*3.4,166.2)-.4,.45,.45,.3,1.6,8);
   ball(H,shade(skin,.6),s*5,160,hzOf(s*5,160)-1.4,1.6,2.4,1,0,10)});
  const JW=pos.jaw?'jaw':H;
  ball(JW,0x1a0808,0,155.6,hzOf(0,155.6)-.6,2.6,3.4,1.2,0,12);
  many(6,(i,t)=>{const x=-2+4*t;spike(JW,0xc8b890,[x,158.6,hzOf(x,158.6)+.1],[x,157.4,hzOf(x,157.4)+.3],.4,0,0,.8);spike(JW,0xa89870,[x,152.4,hzOf(x,152.4)],[x,153.6,hzOf(x,153.6)+.2],.4,0,0,.8)});
  // matted hair hanging in clumps
  loft(H,hairC,[[165,8,9,.4],[170,8,9.4,.7],[174,7,8.4,.5],[177,4.6,5.6,.3],[178.4,1,1.2,.2]],.86,.08);
  many(18,(i,t)=>{const a=PI*(-.04+1.08*t),x=8.4*cos(a),z=.4-9.2*sin(a),len=12+rnd()*12,w=(rnd()-.5)*2;tube(H,shade(hairC,.8+.4*rnd()),path(5,u=>[x*(1+.12*u)+w*u,172-len*u,z-1.2*u]),path(5,u=>1.9-.9*u),1,0,6)});
  break;
 }
 case 'scarecrows':{
  // SCARECROWS. Thin, stuffed and tied: a burlap body in a patched flannel shirt and overalls, straw at the
  // cuffs, collar and ankles, a crossbar behind the shoulders, a wide straw hat. The face is a blank white mask.
  fitRig();
  for(const b of ['armL','foreL','armR','foreR'])warp[bones.indexOf(b)]=null;
  const burlap=0xa88a5a,flannel=0x8a2a22,check=0x2a1a1a,denim=0x3a4e6e,straw=0xd8b860,rope=0x8a7040,mask=0xf2eee4;
  const strawTuft=(b,p,dir,n=9)=>many(n,()=>spike(b,shade(straw,.8+.4*rnd()),p.map(v=>v+(rnd()-.5)*3),[p[0]+dir[0]+(rnd()-.5)*5,p[1]+dir[1]+(rnd()-.5)*4,p[2]+dir[2]+(rnd()-.5)*5],.6,0,0,.5));
  side(s=>{const {l,k,D,K,A}=legsOf(s);limb(l,denim,D,K,6.4,4.6);limb(k,denim,K,at(A,0,8,0),4.6,4.2);
   ball(l,shade(denim,.7),D[0],70,6,3,3.4,.3,0,8);
   hoop(k,rope,A[0],16,.5,4.3,4.3,.5);strawTuft(k,[A[0],12,.5],[0,-10,2]);
   loft(k,burlap,[[0,3.4,8,3,A[0]],[3,3.6,8.4,3,A[0]],[7,3.2,5,1,A[0]],[12,3.6,4,.5,A[0]]],.8)});
  loft('hips',denim,[[80,13.4,9.2],[87,14,9.6],[93,13.8,9.4]],.75);
  const TR=[[86,14,9.4,0],[96,13,8.6,.6],[108,13.2,8.8,1],[120,14.4,9.2,1],[131,15.4,9,.4],[137,15.4,8.4,0],[141,11.6,7,.2],[144,6,5.4,.8]];
  const tz=(x,y)=>zOn(TR,.8,x,y);
  loft('torso',flannel,TR,.8,.02);
  many(6,i=>hoop('torso',check,0,96+i*8,TR[0][3]+.4,14.4,9.6,.3));
  many(8,(i,t)=>{const a=t*tau;line('torso',check,[13.6*cos(a),90,.6-9*sin(a)],[14.6*cos(a),140,.4-8.6*sin(a)],.3)});
  // overall bib and straps, a patch, buttons
  panel('torso',denim,TR,.8,y=>7.2,90,122,.5,8);
  side(s=>{tube('torso',denim,[[s*6.4,121,tz(6.4,121)+.5],[s*8.6,138,tz(8.6,138)-.4],[s*8,140,-6],[s*3,130,zBack(TR,130)-.4],[s*.5,108,zBack(TR,108)-.4]],[1.2,1.2,1.2,1.2,1.2],.3,0,6);ball('torso',0xc8b070,s*6.4,121,tz(6.4,121)+1,.8,.8,.4,.2,8)});
  block('torso',0xc89a3a,-9,108,tz(-9,108)+.4,3,3,.2);many(10,(i,t)=>{const a=t*tau;ball('torso',check,-9+3*cos(a),108+3*sin(a),tz(-9,108)+.7,.25,.25,.2,0,4)});
  // crossbar behind the shoulders, lashed on
  line('torso',0x5a3a1e,[-44,136,-8],[44,136,-8],1.8);line('torso',0x5a3a1e,[0,90,-9],[0,150,-9],1.8);
  hoop('torso',rope,0,136,-8,2.4,2.4,.5);
  // arms, straight out along the bar, built on this skeleton's own arm bones
  side(s=>{const f=s>0?'L':'R',a='arm'+f,fo='fore'+f,A=pos[a],F=pos[fo],d=F.map((v,i)=>v-A[i]),W=at(F,d[0]*.72,d[1]*.72,d[2]*.72);
   ball(a,flannel,A[0],A[1],A[2],5.6,5,5.6,0,14);limb(a,flannel,A,F,5,4.4);limb(fo,flannel,F,W,4.4,4);
   many(4,i=>{const p=mix(A,W,(i+.5)/4);hoop(i<2?a:fo,check,p[0],p[1],p[2],4.7,4.7,.3)});
   hoop(fo,rope,W[0],W[1],W[2],4,4,.5);strawTuft(fo,W,[d[0]*.2,d[1]*.2-3,0],12);
   const n=Math.hypot(...d),u=d.map(v=>v/n);hand5(fo,burlap,at(W,u[0]*2,u[1]*2,u[2]*2),s,u,[0,0,1],[0,-1,0],.9)});
  strawTuft('torso',[0,141,1],[0,6,3],14);
  // burlap sack head, gathered and tied at the neck; the blank mask; the straw hat
  limb('torso',burlap,[0,138,1.2],[0,152,2],4,3.8);hoop('torso',rope,0,146,2,4.2,4.2,.6);
  loft(H,burlap,HEAD.map(([y,w,l,z])=>[y,w*1.06,l*.96,z]),.86,.05,0,40);
  many(5,i=>line(H,shade(burlap,.6),[-8,152+i*5,1],[-6,154+i*5,hzOf(-6,154+i*5)-.6],.2));
  loft(H,mask,[[153,4.6,1,0],[156,6.4,1.4,0],[162,7,1.6,0],[168,6.8,1.6,0],[172.6,5.4,1.4,0],[175,2.6,1,0]].map(([y,w,l])=>[y,w,l,hzOf(0,y)-.4]),.8,0,0,32);
  side(s=>ball(H,0x1a1a1a,s*2.8,166,hzOf(0,166)+1,.35,.35,.2,0,6));
  side(s=>{line(H,0x6a5a4a,[s*6.6,166,hzOf(0,166)-1],[s*8.4,166,1],.2)});
  loft(H,straw,[[173,16,16.6,0],[173.8,16.2,16.8,0],[174.4,9,9.6,0]],.9,.04,0,40);
  loft(H,straw,[[174,8.6,9.2,0],[180,8,8.6,0],[182.6,6,6.4,0],[183,.5,.5,0]],.9,.04,0,40);
  hoop(H,0x7a2a1a,0,175.6,0,8.7,9.3,.6);
  many(14,(i,t)=>{const a=t*tau;spike(H,straw,[16*cos(a),173.4,16.6*sin(a)],[(17.4+rnd()*1.6)*cos(a+.05),172.6,(18+rnd()*1.6)*sin(a+.05)],.5,0,0,.5)});
  break;
 }
 case 'numbed':{
  // NUMBED. He tore out his own eyes and burned off his skin so he would only feel vibration. Raw muscle,
  // charred patches, empty sockets, lips gone from the teeth, a scorched rag at the waist. Hunched, listening.
  fitRig();
  const raw=0x9a3a34,rawL=0xc06050,sinew=0xd8b0a0,char=0x1e1410,tooth=0xd8ccaa;
  const fibre=(b,p,q,n,r)=>many(n,(i,t)=>{const o=(t-.5)*r*2;line(b,shade(raw,.85+.3*(i%2)),at(p,o,0,0),at(q,o*.8,0,0),.35)});
  side(s=>{const {l,k,D,K,A}=legsOf(s);limb(l,raw,D,K,7,5);limb(k,raw,K,A,5,3.6);
   line(l,sinew,at(D,s*2,-6,6),at(K,s*1,4,5),.45);line(k,sinew,at(K,0,-3,5),at(A,0,6,3.6),.5);
   ball(k,char,K[0]+s*2,30,K[2]+2,3.4,5,2,0,10);ball(l,char,D[0],72,-4,4,6,2,0,10);
   loft(k,raw,[[0,3.6,10.4,3.6,A[0]],[2,3.8,10.6,3.6,A[0]],[4,3.4,8,2.4,A[0]],[6,2.8,4,.6,A[0]]],.7);
   many(5,i=>ball(k,rawL,A[0]+(i-2)*1.4,1,13.4-abs(i-2)*.7,.7,.7,1.1,0,6))});
  loft('hips',char,[[80,14.6,10],[87,15,10.2],[92,14.6,10]],.75,.12);
  many(9,(i,t)=>{const a=t*tau;spike('hips',char,[15*cos(a),82,.2-10.2*sin(a)],[15.6*cos(a),74-rnd()*4,.2-10.6*sin(a)],2.2,0,0,.3)});
  const TR=[[86,14.4,9.6,0],[96,13.6,9,1],[108,14.4,9.6,1.4],[120,16.4,10.6,1.6],[130,17.2,10.4,1],[136,17,9.4,0],[140,13.4,7.6,.2],[143,6.6,5.6,.8]];
  const tz=(x,y)=>zOn(TR,.82,x,y);
  loft('torso',raw,TR,.82,.03);
  // pectoral and abdominal muscle, sinew bands, charred patches
  side(s=>{ball('torso',rawL,s*6,126,tz(s*6,126)-1.6,6,4,2.4,0,14);many(3,i=>ball('torso',rawL,s*2.6,98+i*7,tz(s*2.6,98+i*7)-.8,2.4,3,1.4,0,10));
   tube('torso',sinew,path(8,t=>{const y=134-34*t,x=s*(12-6*t);return [x,y,tz(x,y)+.2]}),.4,1,0,5)});
  line('torso',sinew,[0,96,tz(0,96)+.4],[0,124,tz(0,124)+.4],.4);
  many(6,()=>{const x=(rnd()-.5)*26,y=96+rnd()*38;ball('torso',char,x,y,tz(x,y),2+rnd()*2,2+rnd()*2.6,.5,0,10)});
  many(7,i=>ball('torso',sinew,0,98+i*6,zBack(TR,98+i*6)-.2,1.2,1.4,1,0,8));
  sleevesOf(raw,raw,{w:.9,k:1.05,nail:char,pad:rawL,each:(s,a,f,A,F,Wr)=>{line(a,sinew,at(A,0,-4,4.4),at(F,0,3,4),.4);line(f,sinew,at(F,0,-3,3.8),at(Wr,0,4,3.4),.4);ball(f,char,F[0],F[1]-8,F[2]-3,2.6,4,1.4,0,8)}});
  limb('torso',raw,[0,138,1.2],[0,153,2],4.8,4.4);many(4,i=>line('torso',sinew,[(i-1.5)*2,138,5.2],[(i-1.5)*1.6,153,5.6],.3));
  // the head: raw and charred, two empty bleeding sockets, a lipless mouth full of teeth
  loft(H,raw,HEAD,.88,0,0,40);
  ball(H,char,-3,173,hzOf(-3,173)-1.4,5,4,2,0,12);ball(H,char,6,160,hzOf(6,160)-1.6,3,4.4,2,0,10);
  side(s=>{const x=s*3.4,y=166.4,z=hzOf(x,y);ball(H,0x0c0404,x,y,z-1,1.9,1.6,1.2,0,12);ball(H,0x5a0a0c,x,y-.6,z-.6,1.4,1,.8,0,10);
   tube(H,0x6a0a0e,path(5,t=>[x+s*.2*t,y-1.6-6*t,hzOf(x,y-1.6-6*t)+.2]),path(5,t=>.4-.25*t),1,0,5)});
  ball(H,0x1a0808,0,163,hzOf(0,163)+.2,1,1.4,.6,0,8);side(s=>ball(H,0x1a0808,s*.7,162.2,hzOf(.7,162.2)+.4,.5,.6,.4,0,6));
  const JW=pos.jaw?'jaw':H;
  ball(JW,0x2a0606,0,157.4,hzOf(0,157.4)-.4,3.4,2.4,1,0,12);
  many(10,(i,t)=>{const x=-3+6*t;block(JW,tooth,x,158.4,hzOf(x,158.4)+.3,.28,.8,.2);block(JW,shade(tooth,.85),x,156.2,hzOf(x,156.2)+.3,.28,.7,.2)});
  side(s=>ball(H,0x4a0a0c,s*7.6,165,1.2,1,2.2,1.4,0,8));
  break;
 }
 case 'hazmat':{
  // HAZMAT. A yellow hazmat suit stretched far past human height and stooping under the ceiling: a hood with
  // a wide visor and nothing clear behind it, twin filter canisters, an air tank and hose, taped black gloves
  // and boots, a warning label. Every seam is pulled thin.
  fitRig();
  const suit=0xe0b422,suitD=0x9a7a14,rub=0x141414,tape=0x3a3a3a,glass=0x1a2628,tank=0x8a8a84;
  side(s=>{const {l,k,D,K,A}=legsOf(s);limb(l,suit,D,K,8.4,6.4);limb(k,suit,K,at(A,0,10,0),6.4,5.8);
   many(4,i=>{const p=mix(D,K,.2+i*.2);hoop(l,suitD,p[0],p[1],p[2],8-i*.5,8-i*.5,.3)});
   loft(k,rub,[[0,5.2,12.6,4.4,A[0]],[2,5.4,13,4.6,A[0]],[6,5.2,11,3.6,A[0]],[10,5.6,6.6,1,A[0]],[20,6.4,7,1.2,A[0]]],.6);
   hoop(k,tape,A[0],19,1.2,6.6,7.2,1.4)});
  loft('hips',suit,[[80,16,11],[87,16.6,11.4],[93,16.4,11.2]],.75,.04);
  const SR=[[86,17,11.6,0],[96,16.6,11.4,.6],[108,16.8,11.6,1],[120,18,12,1],[131,19,11.6,.4],[137,18.8,10.6,0],[141,14.6,8.6,.2],[144,8,7,.8]];
  const sz=(x,y)=>zOn(SR,.8,x,y);
  loft('torso',suit,SR,.8,.03);
  // stretch creases, the zip, a belt, the warning label
  many(9,i=>{const y=94+i*5.4;line('torso',suitD,[-12,y,sz(-12,y)],[12,y+2,sz(12,y+2)],.22)});
  tube('torso',0x6a6a64,path(10,t=>{const y=90+50*t;return [0,y,sz(0,y)+.3]}),.5,1,0,6);
  hoop('hips',rub,0,92,.2,16.8,11.6,1.6);block('hips',0x8a8a8a,0,92,12.6,2,1.6,.5);
  block('torso',0xf0f0e8,8.4,124,sz(8.4,124)+.3,4,3,.2);block('torso',0xd02020,8.4,125.2,sz(8.4,125)+.5,3.2,.6,.1);
  ball('torso',0x111111,8.4,123,sz(8.4,123)+.5,1.2,1.2,.1,0,3);
  // air tank and hose on the back
  loft('torso',tank,[[100,5,5,-16],[103,5.6,5.6,-16],[132,5.6,5.6,-16],[135,5,5,-16],[137,1.6,1.6,-16]],1,0,0,24);
  side(s=>tube('torso',rub,[[s*6,128,-12],[s*6,128,-6]],.9,1,0,6));
  tube('torso',0x2a2a2a,path(12,t=>[-6-7*sin(PI*t),136-8*t,-14+9*t]),.9,1,0,6);
  sleevesOf(suit,rub,{glove:rub,w:1.15,k:1.15,each:(s,a,f,A,F,Wr)=>{hoop(f,tape,Wr[0],Wr[1]+3.4,Wr[2],4.6,4.6,1.4);hoop(a,suitD,F[0],F[1]+6,F[2],5.6,5.6,.3)}});
  // the hood: a loose bag over the head, a broad curved visor, canisters, a hose to the tank
  limb('torso',suit,[0,138,1.2],[0,153,2],6.6,6.4);
  loft(H,suit,[[148,9,9.6,1],[154,11,11.4,1.4],[162,12,12.4,1.4],[170,11.6,12,1],[176,9.6,10,.4],[180,6,6.6,0],[181.6,1,1.2,0]],.85,.05,0,40);
  const vz=(x,y)=>zOn([[148,9,9.6,1],[154,11,11.4,1.4],[162,12,12.4,1.4],[170,11.6,12,1],[176,9.6,10,.4]],.85,x,y);
  loft(H,glass,[[158,8,1,0],[161,9,1.4,0],[166,9.4,1.6,0],[171,8.8,1.4,0],[174,7,1,0]].map(([y,w,l])=>[y,w,l,vz(0,y)-.6]),.7,0,.1,32);
  ring(H,rub,0,166,vz(0,166)+.6,9.6,8.4,.6);
  line(H,0xd8f0f0,[-6,171,vz(-6,171)+.8],[-2,172.4,vz(-2,172)+.8],.25,1.2);
  side(s=>{loft(H,tank,[[153,3.6,3.6,vz(s*6,154)+1.6,s*6.4],[159,3.8,3.8,vz(s*6,154)+1.4,s*6.4],[159.6,3,3,vz(s*6,154)+1.4,s*6.4]],1,0,0,20);
   ring(H,rub,s*6.4,156,vz(s*6,154)+1.5,3.9,3.9,.4)});
  tube(H,0x2a2a2a,path(10,t=>[-9-3*sin(PI*t),154-6*t,4-12*t]),.9,1,0,6);
  break;
 }
 case 'transporter':{
  // THE TRANSPORTER. A long coat and a hat with no one in them, hanging in the air. The collar is turned
  // up around darkness, and from under the brim one eye looks out. The sleeves are empty; the hem is torn.
  fitRig();
  const coat=0x1c1a20,coatL=0x2c2830,lining=0x4a1a22,brass=0xb08a40,eyeC=0xffb43a;
  const CR=[[54,20,15,1],[66,19,14,.8],[78,17.6,12.6,.6],[90,16.4,11.2,.4],[100,16,11,.8],[114,17,11.6,1.2],[126,18.4,11.2,.8],[134,18.8,10.2,0],[139,15.4,8.4,0],[143,9,8,.4]];
  const cz=(x,y)=>zOn(CR,.84,x,y);
  loft('hips',coat,CR.filter(r=>r[0]<=92),.84,.05);loft('torso',coat,CR.filter(r=>r[0]>=86),.84,.01);
  // inside of the hem: dark lining, nothing inside it
  loft('hips',0x050506,[[54.4,19,14,1],[60,17,12,1]],.84);
  many(12,(i,t)=>{const a=t*tau,x=20*cos(a),z=1-15*sin(a);spike('hips',coat,[x,56,z],[x*1.05,44-rnd()*8,z*1.05],3.4,0,0,.25)});
  line('hips',coatL,[0,54,cz(0,54)+.3],[0,90,cz(0,90)+.3],.4);
  // belt with a brass buckle, two rows of buttons, the collar up
  hoop('torso',coatL,0,100,.8,16.4,11.4,1.6);block('torso',brass,0,100,cz(0,100)+1.2,2.6,2.2,.4,.2);
  side(s=>many(4,i=>ball('torso',brass,s*5,108+i*7,cz(s*5,108+i*7)+.4,.9,.9,.4,.2,8)));
  side(s=>{spike('torso',coatL,[s*7.6,139,cz(7.6,139)+.2],[s*11,110,cz(11,110)+.2],4,.4,0,.22);
   loft('torso',coat,[[138,8.4,7.6,.6,s*2],[150,9,8.2,1.4,s*2.4],[153,8.6,7.8,1.6,s*2.6]],.8,.04,0,20)});
  loft('torso',0x020203,[[141,7.4,6.4,1],[152,7.8,6.8,1.4]],.8,0,0,24);
  // empty sleeves: open cuffs, dark inside
  side(s=>{const {a,f,A,F,Wr}=armsOf(s);ball(a,coat,s*16.5,136.5,0,7,5.6,7,0,16);limb(a,coat,A,F,6,5.4);limb(f,coat,F,at(Wr,0,1,0),5.4,5.6);
   hoop(f,coatL,Wr[0],Wr[1]+3,Wr[2],5.8,5.8,.8);ball(f,0x030304,Wr[0],Wr[1]+1,Wr[2],5,.6,5,0,14)});
  // under the hat: shadow, and one eye
  ball(H,0x020203,0,165,1.6,7,9,7.4,0,16);
  ball(H,0x2a1004,1.6,167,8.2,1.8,1.4,.8,0,12);ball(H,eyeC,1.6,167,8.8,1.2,1,.6,2.6,12);ball(H,0x0a0400,1.6,167,9.4,.35,.8,.2,0,6);
  // the hat: a wide brim, a pinched crown, a band
  loft(H,coat,[[172.6,15,15.6,0],[173.6,15.4,16,0],[174.4,9.2,9.8,0]],.9,0,0,40);
  loft(H,coat,[[174,8.8,9.4,0],[182,8.6,9.2,0],[184.6,7.6,8,0],[185.2,1.6,1.6,0]],.9,0,0,40);
  loft(H,lining,[[174.6,8.9,9.5,0],[177.4,8.85,9.45,0]],.9,0,0,40);
  line(H,0x0a0a0c,[0,185,6],[0,182,-6],.9);
  break;
 }
 case 'cameraman':{
  // THE CAMERAMAN. A Still Life fused to a wheelchair: a man in a cardigan and slacks who no longer gets up,
  // an old shoulder camcorder grown into his face with the REC light on, and a fringed red lamp on a pole
  // bolted to the chair, still lit.
  fitRig();
  const skin=0xc0a090,card=0x5a4a3a,slack=0x3a3a40,shoe=0x1a1210,metal=0x8a8a8c,frame=0x2a2a2e,seat=0x1a1a1c;
  // the wheelchair, built on the floor
  side(s=>{const x=s*29,wheel=path(44,t=>[x,34+32*sin(t*tau),-4+32*cos(t*tau)]);
   tube('root',0x111111,wheel,2.4,1,0,8);tube('root',metal,path(44,t=>[x-s*1.6,34+28*sin(t*tau),-4+28*cos(t*tau)]),.7,1,0,6);
   many(16,(i,t)=>line('root',metal,[x-s*.8,34,-4],[x-s*.8,34+28*sin(t*tau),-4+28*cos(t*tau)],.2));
   ball('root',frame,x-s*.6,34,-4,1.8,1.8,1.8,0,8);
   ring('root',0x111111,s*20,8,30,8,8,1.6,0,0);
   line('root',frame,[s*22,46,-14],[s*22,46,30],1);line('root',frame,[s*22,46,30],[s*20,10,30],1);
   line('root',frame,[s*22,46,-14],[s*22,110,-18],1);tube('root',0x111111,[[s*22,108,-18],[s*22,110,-24]],1.4,1,0,6);
   line('root',frame,[s*22,66,-14],[s*22,66,22],.9);block('root',seat,s*22,66.4,4,1.6,.8,13);
   block('root',metal,s*16,6,36,5,.6,4)});
  block('root',seat,0,48,4,20,2.2,20);block('root',seat,0,80,-16,20,24,1.6);line('root',frame,[-22,46,0],[22,46,0],.8);
  // the lamp: a pole up from the chair, a red fringed shade, the bulb lit
  line('root',metal,[24,46,-16],[24,170,-14],.9);line('root',metal,[24,170,-14],[14,176,-4],.8);
  loft('root',0xa01a1e,[[160,13,13,0,14],[168,9,9,0,14],[174,5,5,0,14],[175,1.6,1.6,0,14]],1,.08,.3,24);
  many(30,(i,t)=>{const a=t*tau;line('root',0xc83a2a,[14+13*cos(a),160,13*sin(a)],[14+13.2*cos(a),153.6,13.2*sin(a)],.3,.4)});
  ball('root',0xfff0c0,14,163,0,3.2,3.6,3.2,3,12);
  // the sitter: slacks over bent knees, shoes on the footrests, a cardigan
  side(s=>{tube('hips',slack,[[s*9,89,2],[s*10,88,22],[s*10.4,87,40]],[8,7.2,6.4],1,0,16);ball('hips',slack,s*10.4,87,40,6.4,6.6,6.4,0,14);
   tube('hips',slack,[[s*10.4,86,41],[s*10.4,66,43],[s*10.4,52,44]],[6,5.2,4.6],1,0,16);
   loft('hips',shoe,[[44,4.4,11.4,47,s*10.4],[46,4.6,11.8,47.2,s*10.4],[49,4.3,10.6,46.8,s*10.4],[51.6,3.4,6.6,45,s*10.4]],.55)});
  loft('hips',slack,[[84,15,10.4],[90,15.6,10.8],[94,15.4,10.6]],.75);
  const CR=[[88,16.4,11.6,.6],[100,16.4,11.6,1.4],[114,17.4,12,2],[126,18.2,11.4,1.4],[134,18.4,10.4,0],[139,14.4,8.2,0],[143,7.4,6.4,.6]];
  const cz=(x,y)=>zOn(CR,.8,x,y);
  loft('torso',card,CR,.8,.03);
  side(s=>{tube('torso',shade(card,.7),path(10,t=>{const y=142-52*t,x=s*(3.6-1.6*min(1,t*3));return [x,y,cz(x,y)+.35]}),.6,1,0,6);
   block('torso',shade(card,.85),s*9,98,cz(s*9,98)+.3,4,4,.35)});
  many(10,(i,t)=>{const y=140-t*16,w=3-t*2.4;block('torso',0xc8c0a8,0,y,cz(0,y)+.15,w,1,.2)});
  [128,118,108,98].forEach(y=>ball('torso',0x2a2018,.6,y,cz(.6,y)+.5,.75,.75,.3,0,8));
  sleevesOf(card,skin,{nail:0xb89888});
  neckOf(skin);
  // the head: a man's jaw and ears, and over the eyes the camcorder he has become
  loft(H,skin,HEAD,.88,0,0,40);earsOf(skin);
  lipsOf(0x9a6a5a,2.4,157.4,-.2);
  side(s=>tube(H,shade(skin,.7),path(5,t=>[s*(2.4+3*t),156.4-2*t,hzOf(s*3,156)-.3]),.18,1,0,4));
  block(H,0x1e1e22,0,167,6,7.4,5.6,8);
  block(H,0x2e2e34,0,167,-4,6,5,4);
  tube(H,0x111114,[[0,167,13],[0,167,18],[0,167,21]],[3.8,4.2,4.4],1,0,20);
  ring(H,0x444448,0,167,21.2,4.3,4.3,.4);ball(H,0x1a3048,0,167,21.2,3.6,3.6,.6,.3,16);ball(H,0xffffff,-1.2,168.2,21.8,.6,.6,.2,1,6);
  ball(H,0xff2020,5.4,172,10,.8,.8,.8,3,8);
  block(H,0x1e1e22,0,174.4,6,2.6,1.8,6);tube(H,0x111114,[[0,174,10],[0,176.6,10],[0,176.6,1]],.5,1,0,6);
  side(s=>line(H,0x2a2a2a,[s*7.6,164,4],[s*7.9,165,1],.6));
  many(12,(i,t)=>{const x=-6+12*t;tube(H,0x8a8278,[[x,176,hzOf(x,174)-3],[x*1.1,168,-6],[x*1.05,160,-7]],[.8,.7,.4],1,0,5)});
  break;
 }
 case 'chupavidas':{
  // CHUPAVIDAS. Tall pale hooded figures in long cloaks that drag and fray on the floor, rimed with frost.
  // A gaunt white face in the hood, blank ice-blue eyes, a round dark mouth breathing cold. Long pale hands.
  fitRig();
  const cloak=0xb8c4c8,cloakD=0x7a8a90,skin=0xdce6e8,ice=0x9ae8ff,frost=0xf0fbff;
  const CR=[[2,24,19,1],[20,22,17,1],[44,19.6,15,.8],[70,17.6,12.8,.5],[92,16.4,11.2,.3],[106,16.4,11.2,.8],[120,17.4,11.4,1],[131,18.2,10.8,.6],[137,17.8,9.8,0],[141,13,7.8,0],[144,7.4,6.6,.6]];
  const cz=(x,y)=>zOn(CR,.86,x,y);
  loft('hips',cloak,CR.filter(r=>r[0]<=92),.86,.09);loft('torso',cloak,CR.filter(r=>r[0]>=86),.86,.05);
  // the frayed hem trailing on the floor
  many(24,(i,t)=>{const a=t*tau,x=24*cos(a),z=1-19*sin(a);tube('hips',shade(cloakD,.8+.4*rnd()),path(5,u=>[x*(1+.22*u),3-2.6*u,z*(1+.22*u)-(z<0?6*u:0)]),path(5,u=>2.6-2*u),.35,0,5)});
  many(10,(i,t)=>{const a=t*tau;line('hips',cloakD,[23*cos(a),6,1-18*sin(a)],[16.6*cos(a),88,.3-11.4*sin(a)],.4)});
  // frost: crystals along the shoulders and hem
  many(26,()=>{const a=rnd()*tau,y=rnd()<.5?6+rnd()*14:126+rnd()*10,[w,l,z]=rowAt(CR,y),x=w*cos(a),zz=z-l*sin(a);spike(y<92?'hips':'torso',frost,[x,y,zz],[x*1.08,y+2+rnd()*3,zz*1.08],.9,0,.3,.5)});
  rope:{ hoop('torso',cloakD,0,104,.8,16.6,11.4,.8);ball('torso',0xa8b8c0,0,140,cz(0,140)+1.2,1.6,1.6,.8,0,10) }
  // long sleeves, long pale hands with blue nails
  sleevesOf(cloak,skin,{w:1.1,k:1.3,nail:0x5a8aaa,each:(s,a,f,A,F,Wr)=>{loft(f,cloak,[[Wr[1]+2,6.8,6.8,Wr[2]+1,Wr[0]],[Wr[1]+14,5.4,5.4,Wr[2],Wr[0]]],1,.1,0,20);many(6,(i,t)=>{const g=t*tau;spike(f,cloakD,[Wr[0]+6.4*cos(g),Wr[1]+2.6,Wr[2]+1+6.4*sin(g)],[Wr[0]+7*cos(g),Wr[1]-3,Wr[2]+1+7*sin(g)],1.4,0,0,.3)})}});
  // the hood first: drawn before the face so the ghost-glass shows the face over it
  /* an open cowl: arches from one shoulder over the crown to the other, front to back, so the ghost-glass shows no shell over the face */
  many(11,(j,u)=>{const zz=8.6-21*u,r=10.6+1.6*sin(PI*u);tube(H,shade(cloak,.9+.12*(j%2)),path(22,t=>{const a=PI*(-.1+1.2*t);return [r*cos(a),161+(r+7)*sin(a),zz]}),2.2,.45,0,6)});
  tube(H,cloakD,path(26,t=>{const a=PI*(-.12+1.24*t);return [10.6*cos(a),162+18*sin(a),9]}),1.4,1,0,8);
  many(9,(i,t)=>{const a=PI*(.1+.8*t);spike(H,cloakD,[10.6*cos(a),162+18*sin(a),8.8],[11.4*cos(a),160+18*sin(a)-3,9.6],1.2,0,0,.3)});
  neckOf(skin);
  // the face: gaunt, white, a round open mouth, blank lit eyes
  loft(H,skin,HEAD.map(([y,w,l,z])=>[y,w*.88,l,z]),.88,0,0,40);
  noseOf(skin,.8);
  side(s=>{const x=s*3.3,y=166.4,z=hzOf(x,y);ball(H,0x4a5a64,x,y,z-1,1.9,1.5,1,0,12);ball(H,ice,x,y,z-.3,1.1,.8,.6,2.2,12);
   ball(H,shade(skin,.7),s*4.4,160.4,hzOf(s*4.4,160.4)-1.2,1.4,2.4,1,0,10)});
  ball(pos.jaw?'jaw':H,0x0a1218,0,156.6,hzOf(0,156.6)-.2,1.8,2.4,1,0,12);hoop(pos.jaw?'jaw':H,0x8aa0a8,0,156.6,hzOf(0,156.6)-.4,1.9,.9,.45);
  many(8,(i,t)=>ball(H,frost,(rnd()-.5)*3,156.6+(rnd()-.5)*2,hzOf(0,156.6)+1.2+t*5,.5+t*1.2,.5+t*1.2,.5+t*1.2,.6,8));
  break;
 }
 case 'mother':{
  // MOTHER. A soft shape of light at the window: a woman in a long pale gown, arms opened toward the glass,
  // long hair loose, eyes closed, the corners of her mouth lifted, humming. She gives off her own light.
  fitRig();
  for(const b of ['armL','foreL','armR','foreR'])warp[bones.indexOf(b)]=null;
  const L=.9,gown=0xf4e8d4,glow=0xfff4dc,skin=0xf8e4d0,hairC=0xe8d0a0,gold=0xf0d080;
  const GR=[[1,23,18,1],[18,21,16.4,1],[40,18.4,14,.8],[66,16.4,12,.5],[92,15.2,10.6,.3],[104,14.2,9.8,.8],[118,15.8,11.2,1.6],[130,16.6,10.6,1],[137,16.8,9.4,0],[141,12.6,7.4,0],[144,6.6,5.8,.6]];
  const gz=(x,y)=>zOn(GR,.86,x,y);
  loft('hips',gown,GR.filter(r=>r[0]<=92),.86,.08,L);loft('torso',gown,GR.filter(r=>r[0]>=86),.86,.03,L);
  many(14,(i,t)=>{const a=t*tau;line('hips',shade(gown,.92),[22.6*cos(a),3,1-17.6*sin(a)],[15*cos(a),90,.3-10.4*sin(a)],.4,L)});
  hoop('hips',gold,0,1.6,1,23.2,18.2,.5,1.2);hoop('torso',gold,0,104,.8,14.4,10,.5,1.2);
  many(10,(i,t)=>{const a=PI*(.05+.9*t);ball('torso',gold,6.4*cos(a),142.4-4*sin(a),gz(6.4*cos(a),142.4-4*sin(a))+.4,.5,.5,.5,1.2,6)});
  // arms open toward you, sleeves falling away from them, hands open
  side(s=>{const f=s>0?'L':'R',a='arm'+f,fo='fore'+f,A=pos[a],F=pos[fo],d=F.map((v,i)=>v-A[i]),W=at(F,d[0]*.9,d[1]*.9,d[2]*.9);
   ball(a,gown,A[0],A[1],A[2],5.4,4.8,5.4,L,14);limb(a,skin,A,F,4.4,3.8);limb(fo,skin,F,W,3.8,3.2);
   tube(a,gown,[A,mix(A,F,.5),at(mix(A,F,.9),0,-9,0)],[5.6,6.6,9],.3,L,14);
   const n=Math.hypot(...d),u=d.map(v=>v/n);hand5(fo,skin,at(W,u[0]*1.5,u[1]*1.5,u[2]*1.5),s,u,[0,1,0],[0,0,1],.9,0xf0d0c0)});
  // long loose hair, lit from within
  many(24,(i,t)=>{const a=PI*(.02+.96*t),x=cos(a),z=-sin(a),len=30+rnd()*14;tube(H,shade(hairC,.85+.3*rnd()),path(8,u=>{const y=178-(len+6)*u,r=u<.15?2+u/.15*6.6:8.6*(1+.3*(u-.15));return [x*r,y,.4+z*(u<.15?2+u/.15*7.4:9.4*(1+.2*u))-2*u]}),path(8,u=>1.5-.9*u),1,L*.7,6)});
  side(s=>tube(H,hairC,path(8,u=>[s*(7.6+1.6*u),176-26*u,3.6-1.6*u]),path(8,u=>1.4-.8*u),1,L*.7,6));
  // a ring of light behind her head
  ring(H,glow,0,168,-12,15,15,.6,2.4);
  many(24,(i,t)=>{const a=t*tau;spike(H,glow,[15.6*cos(a),168+15.6*sin(a),-12],[(19+2*(i%2))*cos(a),168+(19+2*(i%2))*sin(a),-12],.5,0,2,1)});
  limb('torso',skin,[0,138,1.2],[0,153,2],4.4,4);
  loft(H,skin,HEAD.map(([y,w,l,z])=>[y,w*.93,l*.97,z]),.88,0,L*.6,40);
  earsOf(skin);noseOf(skin,.85);
  // closed eyes, soft brows, the hum in a closed smile
  side(s=>{const x=s*3.4,y=166.4;tube(H,shade(skin,.7),path(8,t=>[x+s*1.4*(-1+2*t),y-.4*sin(PI*t),hzOf(x,y)+.15]),.2,1,0,5);
   many(4,i=>line(H,0x8a6a4a,[x+s*(.2+i*.4),y-.3,hzOf(x,y)+.2],[x+s*(.3+i*.45),y-1,hzOf(x,y)+.4],.08));
   tube(pos.brow?'brow':H,0xc8a870,path(6,t=>[x+s*1.8*(-1+2*t),y+2.4+.4*sin(PI*t),hzOf(x,y+2.4)+.2]),.24,1,0,5)});
  lipsOf(0xd08a80,2,157.6,.45);
  break;
 }
 case 'puzzlemaker':{
  // THE PUZZLEMAKER. A jester put together from old jigsaw pieces, faded and mismatched, with a ruff of
  // pieces, bells on the collar and the toes, and a twisting cube for a head: one layer turned, two cold
  // eyes in the middle face, a little three-pointed cap on top.
  fitRig();
  const C=[0xb83a32,0x2a7a78,0xd0a040,0x2a4a8a,0xe8e2d0,0x6a2a5a],bell=0xd8b050,glove=0xf0ece0;
  // jigsaw piece: a flat tile with a knob on two sides and two sockets
  const piece=(b,x,y,z,w,c,nz)=>{block(b,c,x,y,z,w,w,.9);ball(b,c,x+w,y,z,w*.32,w*.32,.85,0,10);ball(b,c,x,y+w,z,w*.32,w*.32,.85,0,10);
   ball(b,shade(c,.45),x-w*.72,y,z+.6*nz,w*.3,w*.3,.3,0,8);ball(b,shade(c,.45),x,y-w*.72,z+.6*nz,w*.3,w*.3,.3,0,8)};
  side(s=>{const {l,k,D,K,A}=legsOf(s);limb(l,C[s>0?0:1],D,K,6.6,5);limb(k,C[s>0?1:0],K,A,5,4.2);
   many(3,i=>{const p=mix(D,K,.25+i*.25);piece(l,p[0],p[1],p[2]+5.6,2.4,C[(i+(s>0?2:4))%6],1)});
   loft(k,C[3],[[0,4,10,4,A[0]],[2,4.2,10.4,4.2,A[0]],[5,3.6,9,3.6,A[0]],[7,2.8,5,1.6,A[0]]],.6);
   tube(k,C[3],path(8,t=>[A[0],2+6*t*t,13+6*t-3*t*t*t]),path(8,t=>2.4-2*t),1,0,8);ball(k,bell,A[0],8.6,16,1.2,1.2,1.2,.4,8)});
  loft('hips',C[5],[[80,14.6,10],[87,15.2,10.4],[93,15,10.2]],.75);
  const TR=[[86,15.4,10.4,0],[96,14.6,10,.6],[108,15,10.4,1],[120,16.2,10.8,1],[131,17.2,10.4,.4],[137,17,9.6,0],[141,13,7.8,.2],[144,6.6,6,.8]];
  const tz=(x,y)=>zOn(TR,.8,x,y);
  loft('torso',C[4],TR,.8);
  // a patchwork of pieces over the body, front and back
  many(5,j=>many(5,i=>{const x=-10+i*5,y=94+j*9,c=C[(i*3+j*2)%6];piece('torso',x,y,tz(x,y)+.3,2.3,c,1);piece('torso',x,y,zBack(TR,y)*abs(cos(x/18))-.3,2.3,C[(i+j*4+1)%6],-1)}));
  // a ruff of pieces, bells on the points
  many(14,(i,t)=>{const a=t*tau,x=12*cos(a),z=.6-9*sin(a);spike('torso',C[i%6],[x*.5,141,z*.5],[x,138.6,z],3.2,0,0,.25);ball('torso',bell,x*1.05,138,z*1.05,1,1,1,.4,8)});
  sleevesOf(C[2],glove,{glove,each:(s,a,f,A,F,Wr)=>{piece(a,A[0]+s*1,120,A[2]+5.4,2.2,C[s>0?3:5],1);piece(f,F[0],95,F[2]+5.2,2.2,C[s>0?0:4],1);many(8,(i,t)=>spike(f,C[i%6],[Wr[0]+4*cos(t*tau),Wr[1]+4,Wr[2]+4*sin(t*tau)],[Wr[0]+5.4*cos(t*tau),Wr[1]+1,Wr[2]+5.4*sin(t*tau)],1.6,0,0,.3))}});
  limb('torso',C[4],[0,138,1.2],[0,155,2],3.6,3.4);
  // the cube: 3x3 of stickered blocks on each face, the top layer turned
  const K=4.6,G=.3,cy=161.6;
  many(27,i=>{const ix=i%3-1,iy=Math.floor(i/3)%3-1,iz=Math.floor(i/9)-1;const turn=iy===1?.32:0,c=cos(turn),sn=sin(turn);
   const x0=ix*K,z0=iz*K,x=x0*c-z0*sn,z=x0*sn+z0*c+2,y=cy+iy*K;
   block(H,0x14141a,x,y,z,K/2-G*.2,K/2-G*.2,K/2-G*.2);
   if(iz===1)block(H,C[(i*5)%6],x+sn*K*.5,y,z+c*K*.5,K/2-G,K/2-G,.2);
   if(iz===-1)block(H,C[(i*3+2)%6],x-sn*K*.5,y,z-c*K*.5,K/2-G,K/2-G,.2);
   if(ix===1)loft(H,C[(i+1)%6],[[y-K/2+G,.2,K/2-G,z+sn*0,x+c*K*.5],[y+K/2-G,.2,K/2-G,z,x+c*K*.5]],.16,0,0,16);
   if(ix===-1)loft(H,C[(i+4)%6],[[y-K/2+G,.2,K/2-G,z,x-c*K*.5],[y+K/2-G,.2,K/2-G,z,x-c*K*.5]],.16,0,0,16);
   if(iy===1)block(H,C[(i*7+1)%6],x,y+K*.5,z,K/2-G,.2,K/2-G)});
  side(s=>{ball(H,0x050608,s*2.3,cy,2+K*1.5+.4,1.2,1,.6,0,12);ball(H,0x9af0ff,s*2.3,cy,2+K*1.5+.7,.6,.5,.4,2.4,10)});
  // the cap: three soft points with bells
  many(3,(i,t)=>{const a=-PI/2+(i-1)*.9;spike(H,C[[0,3,2][i]],[0,cy+K*1.5+.4,2],[9*cos(a)*-1*(i-1)*1.2,cy+K*1.5+7+2*(i===1),2-1.6*(i!==1)],3.2,0,0,.7);
   ball(H,bell,9*cos(a)*-1*(i-1)*1.2,cy+K*1.5+7.4+2*(i===1),2-1.6*(i!==1),1.2,1.2,1.2,.4,8)});
  break;
 }
 case 'partyhost':{
  // THE PARTYHOST. A Partygoer dyed party-purple and dressed to receive guests: smooth rubbery skin with no
  // features but two black eyes and the carved smile, a gold paper crown, a gold ruff, a host's sash with a
  // rosette, and a bunch of balloons in one hand.
  fitRig(fitK());
  const P=0x8a3ad0,PD=0x5a1a98,gl=0xe8b830,glD=0xa87818,nk=0x0a0408,blood=0x8a0a14;
  side(s=>{const {l,k,D,K,A}=legsOf(s);limb(l,P,D,K,8.4,6.4);ball(k,P,K[0],K[1],K[2]+.6,6.6,6.2,6.4,0,14);limb(k,P,K,at(A,0,3,0),6.4,5);
   loft(k,P,[[0,5,11,3.6,A[0]],[2.4,5.4,11.6,3.8,A[0]],[6,5.2,9,3,A[0]],[9,5,6,1.4,A[0]]],.6)});
  const HR=[[80,15.6,11],[87,16.2,11.4],[93,16,11.2]];
  loft('hips',P,HR,.78);
  const TR=[[86,16.4,11.6,0],[96,15.4,11,.8],[108,15.6,11.4,1.4],[120,16.8,11.6,1.6],[130,17.4,10.8,.8],[136,17,9.6,0],[141,12.4,7.6,.2],[144,6.4,5.8,.8]];
  const tz=(x,y)=>zOn(TR,.82,x,y);
  loft('torso',P,TR,.82);
  // soft creases where the rubber folds
  side(s=>{tube('torso',PD,path(8,t=>{const x=s*(4+7*t),y=99-2*t;return [x,y,tz(x,y)+.1]}),.3,1,0,5);
   tube('hips',PD,path(8,t=>{const x=s*(3+9*t),y=84+4*t;return [x,y,zOn(HR,.78,x,y)+.1]}),.3,1,0,5)});
  // the host's sash, shoulder to hip, and a rosette
  [-1.7,0,1.7].forEach(o=>tube('torso',o?glD:gl,path(16,t=>{const x=12-24*t+o*.85,y=137-38*t+o*.52;return [x,y,tz(x,y)+.6]}),.95,1,0,6));
  many(12,(i,t)=>{const a=t*tau;ball('torso',gl,-5.4+2.6*cos(a),112.4+2.6*sin(a),tz(-5.4,112.4)+1.4,1.3,1.3,.6,0,8)});
  ball('torso',0xc01020,-5.4,112.4,tz(-5.4,112.4)+2,1.6,1.6,.8,0,10);
  side(s=>spike('torso',gl,[-5.4+s*1,110,tz(-5.4,110)+1.6],[-5.4+s*3,102,tz(-5.4,102)+1.6],1.4,0,0,.2));
  // a gold ruff
  many(18,(i,t)=>{const a=t*tau,x=12*cos(a),z=.6-9*sin(a);spike('torso',i%2?gl:glD,[x*.5,141.4,z*.5],[x,139,z],3.4,0,0,.22)});
  sleevesOf(P,P,{w:1.15,pad:P,k:1.15});
  limb('torso',P,[0,138,1.2],[0,153,2],5.2,4.8);
  const HD=HEAD.map(([y,w,l,z])=>[y,w*1.06,l*1.02,z]),hz=(x,y)=>zOn(HD,.88,x,y);
  loft(H,P,HD,.88,0,0,40);
  side(s=>ball(H,nk,s*3.6,167,hz(s*3.6,167)-.5,1.5,2.4,.9,0,14));
  // the carved smile: a wide black crescent, wet red along its lower lip, dripping
  many(15,i=>{const u=-1+2*(i+1)/16,x=6.4*u,top=158.8+3.4*u*u,bot=158.8-2.8*(1-u*u)+3*u*u;
   tube(H,nk,[[x,top,hz(x,top)-.15],[x,bot,hz(x,bot)-.15]],.6,1,0,5)});
  tube(H,blood,path(14,t=>{const u=-.94+1.88*t,x=6.4*u,y=158.8-2.8*(1-u*u)+3*u*u-.3;return [x,y,hz(x,y)]}),.32,1,0,5);
  [-3.6,-1.2,1.6,4].forEach((x,i)=>{const u=x/6.4,y=158.8-2.8*(1-u*u)+3*u*u-.4;spike(H,blood,[x,y,hz(x,y)+.1],[x+.2,y-2-i%2*1.6,hz(x,y-2)+.1],.5,0,0,.9)});
  // a gold paper crown
  hoop(H,gl,0,172.2,1.1,8.6,9.8,1.1);hoop(H,glD,0,174.2,1.1,8.5,9.6,1);
  many(8,(i,t)=>{const a=t*tau,x=8.6*cos(a),z=1.1-9.8*sin(a);spike(H,gl,[x,174.6,z],[x*.96,180.6,z*.96],1.8,0,0,.25);ball(H,i%2?0xc01020:0x2a90c8,x*.97,175,z*.97+(z>0?.6:-.6),.6,.6,.6,.2,6)});
  // the balloons: carried on the balloon bone in the skeleton's own coordinates
  const g=[pos.balloon[0]-1,pos.balloon[1]-1,pos.balloon[2]+3];
  [[40,222,8,0xd02028],[56,236,-4,gl],[22,242,-12,0x2aa0a0]].forEach(([x,y,z,c])=>{
   ball('balloon',c,x,y,z,12,15,12,0,20);ball('balloon',0xffffff,x-4,y+6,z+7.6,2,3,1,.5,8);
   spike('balloon',c,[x,y-14.4,z],[x,y-17.4,z],1.6,0,0,1);
   tube('balloon',0xe8e4d8,path(10,t=>[x+(g[0]-x)*t+1.6*sin(t*9),y-17-(y-17-g[1])*t,z+(g[2]-z)*t]),.18,1,0,4)});
  break;
 }
 case 'wallchild':{
  // CHILD OF THE WALLS. A pale boy of about sixteen, shirtless and barefoot in worn jeans, dark untidy hair,
  // brown eyes, and a burn scar spreading over his left cheek, shoulder and upper chest. Plaster dust on his
  // shoulders and scraps of yellow wallpaper stuck to him from the walls that carry him.
  fitRig(fitK());
  const skin=0xe8d6c8,skinD=0xc8a898,scar=0xc07a70,scar2=0x9a4c48,jean=0x3a4a62,paper=0xc9b46a,hairC=0x1a1210,dust=0xc8c0b0;
  side(s=>{const {l,k,D,K,A}=legsOf(s);limb(l,jean,D,K,7.4,5.6);limb(k,jean,K,at(A,0,4.6,0),5.5,4.9);
   ball(l,shade(jean,1.25),D[0],D[1]-20,D[2]+5.6,4.4,8,.8,0,10);
   if(s>0){ball(k,0xd8d0c4,K[0],K[1]-1,K[2]+5.1,2.6,2,.5,0,10);many(4,i=>line(k,0xe8e4dc,[K[0]-2.6,K[1]-2.2+i*1.2,K[2]+5.4],[K[0]+2.6,K[1]-2+i*1.2,K[2]+5.4],.12))}
   many(12,(i,t)=>{const a=t*tau;spike(k,shade(jean,1.3),[A[0]+4.8*cos(a),A[1]+5,A[2]+4.8*sin(a)],[A[0]+5*cos(a),A[1]+3+rnd()*1.2,A[2]+5*sin(a)],.9,0,0,.3)});
   limb(k,skin,at(A,0,6,0),at(A,0,2,0),3.6,3.3);
   loft(k,skin,[[0,3.6,10.4,3.6,A[0]],[2,3.8,10.6,3.6,A[0]],[4,3.4,8,2.4,A[0]],[6,2.8,4,.6,A[0]]],.7);
   many(5,i=>ball(k,skin,A[0]+(i-2)*1.4,1,13.4-abs(i-2)*.7,.7,.7,1.1,0,6))});
  const HR=[[80,14.4,9.8],[87,14.8,10],[93,14.6,9.8]];
  loft('hips',jean,HR,.75);hoop('hips',shade(jean,.8),0,92.4,.2,14.8,10,1.1);
  ball('hips',0xb09a68,0,92.4,zOn(HR,.75,0,92)+1,.8,.8,.4,0,8);line('hips',shade(jean,.7),[0,91,zOn(HR,.75,0,91)+.3],[0,82,zOn(HR,.75,0,82)+.3],.2);
  side(s=>block('hips',shade(jean,.9),s*6,86,zOn(HR,.75,6,86)-19.6,4,4.4,.4));
  // a lean bare torso: collarbones, a little chest, ribs under the skin, the navel
  const TR=[[86,14,9.4,0],[96,13,8.6,.8],[106,13.4,9,1.2],[118,15.4,9.8,1.4],[128,16.4,9.8,.8],[135,16.6,9,0],[140,12.6,7.2,.2],[143,6,5.4,.8]];
  const tz=(x,y)=>zOn(TR,.82,x,y);
  loft('torso',skin,TR,.82);
  side(s=>{tube('torso',shade(skin,1.05),path(8,t=>{const x=s*(1.6+11*t),y=139.6-2.4*t;return [x,y,tz(x,y)+.25]}),.55,1,0,5);
   ball('torso',shade(skin,.97),s*6,126,tz(s*6,126)-.6,6,3.6,1,0,12);ball('torso',skinD,s*6.4,124.2,tz(s*6.4,124.2)+.1,.5,.5,.2,0,6);
   many(3,i=>tube('torso',shade(skin,.92),path(6,t=>{const x=s*(5+8*t),y=115-i*4-3*t*t;return [x,y,tz(x,y)+.05]}),.3,1,0,4))});
  ball('torso',skinD,0,100,tz(0,100)-.2,.7,.9,.4,0,8);line('torso',shade(skin,.93),[0,136,tz(0,136)],[0,112,tz(0,112)],.3);
  // the burn: rough patches over his left shoulder, chest and upper arm
  many(26,()=>{const x=2+rnd()*14,y=118+rnd()*22,c=rnd()<.35?scar2:scar;ball('torso',c,x,y,tz(x,y)-.05,1+rnd()*1.4,.9+rnd()*1.3,.35,0,8)});
  many(8,()=>{const x=10+rnd()*6,y=136+rnd()*4;ball('torso',scar,x,y,.5+rnd()*2,1.4,.5,1.4,0,8)});
  // plaster dust and wallpaper scraps
  side(s=>many(5,()=>ball('torso',dust,s*(10+rnd()*6),137+rnd()*2,-2+rnd()*5,1.6+rnd(),.3,1.6+rnd(),0,8)));
  [[-9,110,-1],[6,98,1]].forEach(([x,y,f])=>{const z=f<0?2*rowAt(TR,y)[2]-tz(x,y)-.3:tz(x,y)+.3;block('torso',paper,x,y,z,2.6,3,.15);line('torso',0xa88a40,[x-1,y-3,z-.2],[x-1,y+3,z-.2],.18)});
  block('hips',paper,-8,84,zOn(HR,.75,-8,84)+.4,2.2,2.6,.15);
  sleevesOf(skin,skin,{w:.86,pad:skin,nail:skinD,each:(s,a,f,A,F,Wr)=>{if(s>0)many(7,()=>ball(a,rnd()<.4?scar2:scar,A[0]+4.2,A[1]-3-rnd()*12,A[2]+(rnd()-.4)*4,.5,1.2+rnd(),1.2+rnd(),0,8))}});
  neckOf(skin);
  loft(H,skin,HEAD,.88,0,0,40);earsOf(skin);noseOf(skin,.95);
  eyesOf({skin,iris:0x4a2a14,r:1.25,brow:hairC,bw:.42});
  lipsOf(0xb88478,2.3,157.4,-.1);
  many(12,()=>{const x=2.6+rnd()*4.4,y=158+rnd()*7,c=rnd()<.35?scar2:scar;ball(H,c,x,y,hzOf(x,y)-.2,.9+rnd()*.8,.8+rnd()*.8,.35,0,8)});
  // dark untidy hair
  const HC=[[163,8.2,9.2,.6],[168,8.4,9.6,.9],[172,7.9,9.2,.8],[175.6,6.4,7.8,.5],[177.8,4,5,.3],[178.8,1,1.2,.2]];
  loft(H,hairC,HC,.86,.06);
  many(44,i=>{const front=i<12,a=front?PI*(1.22+.56*rnd()):rnd()*tau,y=front?174+rnd()*2:165+rnd()*13,[w,l,zo]=rowAt(HC,y),x=w*cos(a),z=zo-l*sin(a);
   spike(H,shade(hairC,.8+.5*rnd()),[x,y,z],front?[x*1.05+(rnd()-.5)*2,y-6-rnd()*3,z+1.6]:[x*1.18,y-2-rnd()*4,z*1.14],1.5,0,0,.3)});
  break;
 }
 case 'camocrawlers':{
  // CAMO CRAWLERS. Hunched, splay-legged things with four strong arms, skin like dried crusted clay in the
  // grey-brown of an office wall, patches of fur, huge blind white eyes, and insect pincers around the mouth.
  fitRig();
  for(const b of ['armL','foreL','armR','foreR','legL','shinL','legR','shinR'])warp[bones.indexOf(b)]=null;
  const skin=0x6e665a,skinD=0x46403a,crust=0x8e8676,fur=0x4e463c,eye=0xe8e4d8,chit=0x1e1612;
  const basis=(P,Q)=>{const d=[0,1,2].map(i=>Q[i]-P[i]),n=Math.hypot(...d),u=d.map(v=>v/n),a=abs(u[1])<.9?[0,1,0]:[1,0,0];
   const cr=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],c1=cr(u,a),m=Math.hypot(...c1),e1=c1.map(v=>v/m);return [u,e1,cr(u,e1)]};
  const crusty=(b,P,Q,r,n)=>{const [,e1,e2]=basis(P,Q);many(n,()=>{const t=rnd(),a=rnd()*tau,p=mix(P,Q,t);
   ball(b,rnd()<.55?crust:skinD,...[0,1,2].map(i=>p[i]+r*(cos(a)*e1[i]+sin(a)*e2[i])),.8+rnd(),.8+rnd(),.8+rnd(),0,6)})};
  const arm=(a,fo,A,E,W,s,r)=>{limb(a,skin,A,E,r,r*.82);ball(a,skin,...E,r*.85,r*.85,r*.85,0,12);limb(fo,skin,E,W,r*.8,r*.6);
   crusty(a,A,E,r,10);crusty(fo,E,W,r*.75,8);hand5(fo,skin,W,s,basis(E,W)[0],[0,0,1],[-s,0,0],1.15,chit)};
  side(s=>{const f=s>0?'L':'R',A=pos['arm'+f],F=pos['fore'+f];ball('arm'+f,skin,...A,6.4,5.6,6.4,0,14);
   arm('arm'+f,'fore'+f,A,F,at(F,s*4,-26,10),s,5.4);
   const P=pos['arm2'+f],E=at(P,s*22,-8,12);arm('arm2'+f,'arm2'+f,P,E,at(E,s*8,-22,9),s,4.2);
   const L=pos['leg'+f],K=pos['shin'+f],Ft=[K[0]-s*1,8,K[2]+3];
   limb('leg'+f,skin,L,K,7.2,5.4);ball('shin'+f,skin,...K,5.6,5.6,5.6,0,12);limb('shin'+f,skin,K,Ft,5.2,3.6);
   crusty('leg'+f,L,K,6.4,12);crusty('shin'+f,K,Ft,4.4,8);
   loft('shin'+f,skin,[[0,4,10,Ft[2]+1,Ft[0]],[2,4.2,10.6,Ft[2]+1.2,Ft[0]],[4.4,3.6,8,Ft[2],Ft[0]],[7,2.8,4,Ft[2]-1.6,Ft[0]]],.7);
   many(4,i=>spike('shin'+f,chit,[Ft[0]+(i-1.5)*2,1.2,Ft[2]+10],[Ft[0]+(i-1.5)*2.6,.2,Ft[2]+14],.8,0,0,.6))});
  loft('hips',skin,[[80,14,9.6],[87,14.6,10],[93,14.4,9.8]],.78,.06);
  const TR=[[86,14.6,10,0],[98,14,9.8,1],[110,15,10.4,1.6],[122,16.6,11,1.4],[132,17.4,10.4,.4],[137,16.4,9.2,0],[141,11.6,7.4,.4],[144,6,5.6,1]];
  loft('torso',skin,TR,.82,.06);
  // a crust of dried skin, a ridge of knuckled spine, fur on the shoulders and back
  many(80,()=>{const y=88+rnd()*52,a=rnd()*tau,[w,l,zo]=rowAt(TR,y),x=w*cos(a)*.97,z=zo-l*sin(a)*.97;ball('torso',rnd()<.55?crust:skinD,x,y,z,.8+rnd()*1.2,.6+rnd()*.9,.8+rnd()*1.2,0,6)});
  many(9,i=>ball('torso',crust,0,96+i*5,zBack(TR,96+i*5)+.2,1.8,1.6,1.4,0,8));
  many(60,()=>{const y=118+rnd()*22,a=PI*(rnd()*1.1-.05),[w,l,zo]=rowAt(TR,y),x=w*cos(a),z=zo+l*sin(a)*-.95;spike('torso',shade(fur,.8+.4*rnd()),[x,y,z],[x*1.12,y-2-rnd()*3,z-1.6],.8,0,0,.4)});
  limb('torso',skin,[0,138,2],[0,153,5],5,4.6);
  // head: a thick crusted skull, two huge blind eyes, pincers that close around the mouth
  const SK=HEAD.map(([y,w,l,z])=>[y,w*1.04,l*.96,z]),hz=(x,y)=>zOn(SK,.86,x,y);
  loft(H,skin,SK,.86,.06,0,40);
  many(26,()=>{const y=158+rnd()*19,a=PI*(-.1+1.2*rnd()),[w,l,zo]=rowAt(SK,y),x=w*cos(a),z=zo-l*sin(a);ball(H,rnd()<.5?crust:skinD,x,y,z,.8+rnd(),.6+rnd()*.7,.8+rnd(),0,6)});
  side(s=>{const x=s*3.9,y=167;ball(H,skinD,x,y,hz(x,y)-1,3,2.8,1.4,0,14);ball(H,eye,x,y,hz(x,y)-.4,2.5,2.3,1.5,.25,16);
   tube(H,crust,path(8,t=>{const xx=x+s*3*(-1+2*t);return [xx,y+3+.8*sin(PI*t),hz(xx,y+3)+.3]}),.9,1,0,5)});
  side(s=>ball(H,0x140e0a,s*.8,162.4,hz(.8,162.4)-.1,.35,.9,.3,0,6));
  ball(H,0x140806,0,157,hz(0,157)-.5,2.2,1.4,.9,0,12);
  side(s=>[1,-1].forEach(u=>{tube(H,chit,path(10,t=>[s*(5.4-4.6*t),157+u*(2.8-2*t*t),hz(s*4,157)-.4+5*sin(PI*t*.85)]),path(10,t=>1.5-1.2*t),1,0,7);
   ball(H,chit,s*5.4,157+u*2.8,hz(s*5,157)-.6,1.7,1.5,1.7,0,10)}));
  break;
 }
 case 'animations':{
  // ANIMATIONS. A rubber-hose cartoon done in black clay and filmed a frame at a time: a bean of a body,
  // bendy hose limbs, big white gloves and big round shoes, a round head with tall pie-cut eyes and a wide grin,
  // a little bowler, a red bow tie. Thumbprints all over it from the hands that moved it.
  fitRig(fitK());
  const clay=0x262222,clayL=0x3e3636,glove=0xf2eee2,rd=0xc01818,eyeW=0xf4f0e4,shoe=0x141010,mz=0xe8d8c0;
  side(s=>{const {l,k,D,K,A}=legsOf(s);limb(l,clay,at(D,-s*2,0,0),K,2.8,2.5);limb(k,clay,K,at(A,0,6,1),2.5,2.4);
   ball(k,shoe,A[0],4.6,A[2]+5.4,5.6,4.4,9.4,0,18);ball(k,0xffffff,A[0]-1.4,7.4,A[2]+11,1.2,.7,1.6,.6,8);
   hoop(k,glove,A[0],7.4,A[2]+1,2.8,2.8,.9)});
  const TR=[[78,9,8,0],[86,13,10.6,.4],[96,14.2,11.6,.8],[108,14,11.2,.8],[120,13.4,10.4,.4],[130,12.6,9,0],[137,9,6.6,.4],[141,4,3.6,.6]];
  const tz=(x,y)=>zOn(TR,.92,x,y);
  loft('hips',clay,TR.slice(0,3),.92);loft('torso',clay,TR.slice(1),.92);
  side(s=>ball('torso',rd,s*2.6,139.6,tz(s*2.6,139.6)+1.6,2.6,1.8,1.1,0,10));ball('torso',rd,0,139.6,tz(0,139.6)+2.2,1.1,1.1,.9,0,8);
  [118,106].forEach(y=>{ball('torso',eyeW,0,y,tz(0,y)+.2,1.5,1.5,.6,0,12);side(s=>ball('torso',clay,s*.5,y,tz(0,y)+.8,.25,.25,.2,0,5))});
  const prints=(b,rows,p,y0,y1,n)=>many(n,()=>{const y=y0+rnd()*(y1-y0),a=rnd()*tau,[w,l,zo]=rowAt(rows,y),x=w*cos(a)*.99,z=zo-l*sin(a)*.99,fl=abs(cos(a))>.7;
   ball(b,clayL,x,y,z,fl?.3:1.3+rnd()*.5,1.1+rnd()*.5,fl?1.3+rnd()*.5:.3,0,10)});
  prints('torso',TR.slice(1),.92,88,134,26);
  sleevesOf(clay,glove,{w:.5,glove,k:1.5,pad:clay,each:(s,a,f,A,F,Wr)=>{limb(a,clay,[s*9,132,0],A,2.8,2.8);
   loft(f,glove,[[Wr[1]+1,2.6,2.6,Wr[2],Wr[0]],[Wr[1]+5,4.4,4.4,Wr[2],Wr[0]]],1,0,0,20);
   many(3,i=>line(f,0x8a8478,[Wr[0]+s*(-.8+i*.8),Wr[1]-2,Wr[2]-2.6],[Wr[0]+s*(-.8+i*.8),Wr[1]-5.4,Wr[2]-2.8],.18))}});
  limb('torso',clay,[0,137,.4],[0,152,1],3.4,3.4);
  // the head: a round ball of clay
  const C=[0,163,2],R=[13.4,12.8,12.4],sz=(x,y)=>C[2]+R[2]*sqrt(max(0,1-((x-C[0])/R[0])**2-((y-C[1])/R[1])**2));
  ball(H,clay,...C,...R,0,30);
  many(16,()=>{const a=rnd()*tau,b=(rnd()-.5)*2.6;ball(H,clayL,C[0]+R[0]*cos(a)*cos(b)*.99,C[1]+R[1]*sin(b)*.99,C[2]+R[2]*sin(a)*cos(b)*.99,1.2,1.2,1.2,0,8)});
  ball(H,mz,0,155.4,sz(0,155.4)-2.8,8.4,5.6,3.4,0,20);
  side(s=>{const x=s*3.5,y=166;ball(H,eyeW,x,y,sz(x,y)-1.4,3,4.8,2,0,16);
   const px=x-s*.3,py=164.8;ball(H,0x050505,px,py,sz(px,py)+.35,1.5,2.7,.6,0,12);
   spike(H,eyeW,[px+1.2,py+1.4,sz(px,py)+.9],[px+.2,py+.4,sz(px,py)+.9],.9,0,0,.15)});
  ball(H,rd,0,159.6,sz(0,159.6)+.6,1.9,1.5,1.6,0,12);ball(H,0xffffff,-.5,160.2,sz(0,159.6)+2,.4,.3,.2,.6,6);
  tube(H,0x5a0a0a,path(14,t=>{const u=-1+2*t,x=6*u,y=155.6-2.4*(1-u*u)+.8*u*u;return [x,y,sz(x,y)+.4]}),.7,1,0,6);
  ball(H,0x5a0a0a,0,154,sz(0,154)-.1,4.2,2.2,.8,0,14);ball(H,0xd84a5a,0,153.2,sz(0,153.2)+.3,2.2,1.1,.5,0,10);
  block(H,0xf8f4ea,0,155.4,sz(0,155.4)+.15,3.4,.45,.3);
  side(s=>ball(H,mz,s*6.4,156.8,sz(s*6.4,156.8)-.6,1.6,1.6,1.2,0,10));
  // the bowler, tipped
  ball(H,0x0e0c0c,2,175.4,1,7.4,5.4,7.4,0,22);hoop(H,0x0e0c0c,2,172.2,1,9.6,9.6,1.1);hoop(H,rd,2,173.2,1,7.6,7.6,.9);
  break;
 }
 case 'husks':{
  // THE FROWNING HUSKS. Former people grown into blue Partygoer bodies: rubbery, leathery blue skin creased
  // like old hide, huge heavy legs, and a blue frowning mask strapped over the face. They cook and craft for
  // their commune, so this one wears a stained apron tied at the back.
  fitRig(fitK());
  const BL=0x3a68c0,BLD=0x24448a,mk=0x5a86da,mkD=0x2a4c9a,nk=0x0a0c18,apron=0xc8b490,stain=0x8a6a4a,strap=0x3a2a1a;
  side(s=>{const {l,k,D,K,A}=legsOf(s);limb(l,BL,D,K,9.8,7.8);ball(k,BL,K[0],K[1],K[2]+.6,8,7.4,7.8,0,14);limb(k,BL,K,at(A,0,3,0),7.6,6);
   loft(k,BL,[[0,6,13,4.4,A[0]],[2.6,6.4,13.6,4.6,A[0]],[6.4,6,10.6,3.6,A[0]],[9.6,5.8,7,1.6,A[0]]],.6);
   many(4,i=>ball(k,BL,A[0]+(i-1.5)*2.6,1.4,17-abs(i-1.5)*1.2,1.3,1.3,1.6,0,8));
   many(4,i=>line(k,BLD,[K[0]-5,K[1]-2.4-i*1.6,K[2]+6.6],[K[0]+5,K[1]-2.8-i*1.6,K[2]+6.4],.26));
   many(3,i=>line(l,BLD,[D[0]-6,D[1]-10-i*7,D[2]+8.4],[D[0]+5,D[1]-12-i*7,D[2]+8.2],.24))});
  const HR=[[78,16,11.4],[87,16.6,11.8],[93,16.4,11.4]];
  loft('hips',BL,HR,.8);
  const TR=[[86,16.6,11.8,0],[98,16,11.4,1],[110,16.4,11.6,1.6],[122,17,11.6,1.4],[131,17.4,10.6,.6],[137,16.8,9.4,0],[141,12,7.4,.2],[144,6.4,5.8,.8]];
  const tz=(x,y)=>zOn(TR,.82,x,y);
  loft('torso',BL,TR,.82,.03);
  // leathery creases
  many(14,()=>{const y=96+rnd()*40,x0=(rnd()-.5)*22,x1=x0+(rnd()-.5)*10;line('torso',BLD,[x0,y,tz(x0,y)+.05],[x1,y+(rnd()-.5)*3,tz(x1,y)+.05],.22)});
  // the apron, its neck strap, its ties
  many(11,i=>{const f=-1+2*i/10;tube('torso',shade(apron,.93+.1*(i%2)),path(12,u=>{const y=132-62*u,w=y>112?8:8+(112-y)*.16,x=w*f,z=y>88?tz(x,y):max(zOn(HR,.8,x,max(y,80)),10.6+(88-y)*.04);return [x,y,z+.5]}),1.1,.3,0,5)});
  side(s=>{tube('torso',apron,path(8,t=>{const x=s*(8-2*t),y=132+9*t;return [x,y,tz(x,y)+.6]}),.6,1,0,5);
   tube('torso',apron,path(10,t=>{const a=PI*(.06+.9*t),x=s*16.8*cos(a),z=1.2-11.8*sin(a);return [x,104,z]}),.5,1,0,5)});
  side(s=>spike('torso',apron,[s*1,104,zBack(TR,104)-.2],[s*4,96,zBack(TR,96)-1.4],1.6,0,0,.25));
  many(6,()=>{const x=(rnd()-.5)*12,y=84+rnd()*40;ball('torso',stain,x,y,(y>88?tz(x,y):11)+.9,1+rnd()*1.6,.9+rnd()*1.2,.2,0,8)});
  block('torso',shade(apron,.9),0,98,tz(0,98)+1.1,5,3,.2);
  sleevesOf(BL,BL,{w:1.18,pad:BL,k:1.2});
  limb('torso',BL,[0,138,1.2],[0,153,2],5.6,5.2);
  // the head under the mask, and the mask: a smooth pale-blue face that frowns
  const HD=HEAD.map(([y,w,l,z])=>[y,w*1.06,l*1.02,z]),hz=(x,y)=>zOn(HD,.88,x,y);
  loft(H,BL,HD,.88,0,0,40);
  hoop(H,strap,0,167,.6,8.6,10,.6);
  const mz=hz(0,166)+.4;
  ball(H,mk,0,166,mz-1.6,7,9.2,2.6,0,30);ring(H,mkD,0,166,mz+.5,7,9.2,.4);
  side(s=>{ball(H,nk,s*3,168,mz+.9,1.3,1,.5,0,12);
   tube(H,mkD,path(6,t=>[s*(1.2+3.6*t),171.6-1.2*t,mz+.85]),.35,1,0,5)});
  tube(H,nk,path(12,t=>{const u=-1+2*t;return [3.8*u,159.6-1.8*u*u,mz+.85-.4*u*u]}),.42,1,0,5);
  break;
 }
 case 'leggers':{
  // LEGGERS. A person carried off the ground by four long black spider legs that have grown out from between
  // the shoulder blades, through a torn hole in the shirt. Their own legs hang. Their face is wet from crying,
  // the eyes red, the mouth open.
  fitRig();
  const skin=0xe4ddd4,skinD=0xc4b0a4,blk=0x060606,blkL=0x24202a,shirt=0x9a9890,shorts=0x4a4a50,hairC=0x3a2a1e,wound=0x5a0a0a,tear=0xd8f0ff;
  side(s=>{const {l,k,D,K,A}=legsOf(s);limb(l,shorts,D,at(D,0,-14,.6),7.6,7);limb(l,skin,at(D,0,-12,.6),K,6,5);limb(k,skin,K,at(A,0,2,0),5,3.4);
   ball(k,skin,K[0],K[1],K[2]+1.4,4.6,4.4,4,0,12);
   ball(k,skin,A[0],A[1]-4,A[2]+2.6,3.4,6,3.6,0,12);many(5,i=>ball(k,skin,A[0]+(i-2)*1.3,A[1]-10+abs(i-2)*.5,A[2]+4,.7,1,.7,0,6))});
  const TR=[[86,14.6,10,0],[96,14,9.6,.8],[108,14.6,10,1.2],[120,16,10.4,1.2],[130,16.8,10,.6],[136,16.6,9,0],[141,12.4,7.4,.2],[144,6.2,5.6,.8]];
  const tz=(x,y)=>zOn(TR,.82,x,y);
  loft('hips',shorts,[[80,14.8,10],[87,15.2,10.2],[93,15,10]],.76);
  loft('torso',shirt,TR,.82,.04);
  hoop('torso',shade(shirt,.85),0,86.6,0,14.8,10.2,.8);
  many(5,()=>{const x=(rnd()-.5)*20,y=92+rnd()*36;ball('torso',shade(shirt,.75),x,y,tz(x,y)+.1,1.4+rnd()*2,1+rnd()*1.6,.2,0,8)});
  // the hole: torn cloth curled back around a raw wound between the shoulder blades
  const wy=132,wz=zBack(TR,wy);
  ball('torso',wound,0,wy,wz+.6,6,5,1.6,0,14);ball('torso',0x2a0404,0,wy,wz-.2,3.6,3,1,0,10);
  many(12,(i,t)=>{const a=t*tau;spike('torso',shirt,[6.2*cos(a),wy+5.2*sin(a),wz+.4],[8.6*cos(a),wy+7.6*sin(a),wz+1.2],2.2,0,0,.25)});
  // the legs, from the back bones, in the skeleton's own coordinates
  many(4,i=>{const b='back'+i,s=i%2?1:-1,rear=i<2,P0=pos[b];
   const P1=[s*40,214,-18],P2=[s*(rear?98:74),rear?252:204,-36],P3=[s*92,112,rear?-72:50],P4=[s*70,0,rear?-74:62];
   tube(b,blk,[P0,mix(P0,P1,.5),P1],[7.4,6.8,6.2],1,0,12);tube(b,blk,[P1,mix(P1,P2,.5),P2],[6,5.6,5],1,0,12);
   tube(b,blk,[P2,mix(P2,P3,.5),P3],[5,4.4,3.6],1,0,12);spike(b,blk,P3,P4,3.6,0,0,1);
   [[P1,7],[P2,5.8],[P3,4.2]].forEach(([p,r])=>{ball(b,blkL,...p,r,r,r,0,12);ball(b,0x5a5060,p[0]-s*.8,p[1]+r*.6,p[2]+r*.4,r*.3,r*.2,r*.3,.15,6)});
   [[P1,P2],[P2,P3],[P3,P4]].forEach(([p,q],j)=>{line(b,blkL,at(p,0,1.6-j*.4,0),at(q,0,1.2-j*.4,0),.3);many(9,()=>{const t=.1+.8*rnd(),m=mix(p,q,t);spike(b,blk,m,at(m,(rnd()-.5)*10,(rnd()-.2)*8,(rnd()-.5)*10),.5,0,0,1)})})});
  sleevesOf(skin,skin,{pad:shirt,nail:skinD,each:(s,a,f,A,F)=>limb(a,shirt,at(A,0,1,0),mix(A,F,.38),6.4,5.8)});
  neckOf(skin);
  loft(H,skin,HEAD,.88,0,0,40);earsOf(skin);noseOf(shade(skin,.95));
  // crying: swollen red eyelids, brows pulled up in the middle, tears down both cheeks, the mouth open
  side(s=>ball(H,0xd09088,s*3.4,166.4,hzOf(s*3.4,166.4)-.8,2.2,1.8,.9,0,12));
  eyesOf({skin:0xd8a8a0,iris:0x4a5a6a,r:1.2,white:0xe8c8c0,lid:.3});
  side(s=>{tube(pos.brow?'brow':H,hairC,path(6,t=>{const x=s*(1.6+3.6*t);return [x,169.6+.8*(1-t)-.2*t,hzOf(x,169.6)+.3]}),.36,1,0,5);
   tube(H,tear,path(10,t=>{const x=s*(3+.6*t),y=165-8*t;return [x,y,hzOf(x,y)+.2]}),path(10,t=>.18+.08*t),1,.5,4)});
  const JW=pos.jaw?'jaw':H;
  ball(JW,0x2a0a0a,0,156.4,hzOf(0,156.4)-.3,2.1,1.7,.8,0,12);
  tube(JW,0xb07a74,path(18,t=>{const a=t*tau;return [2.4*cos(a),156.4+1.9*sin(a),hzOf(2.4*cos(a),156.4)+.1]}),.42,1,0,5);
  loft(H,hairC,[[163,8.2,9.2,.6],[168,8.4,9.6,.9],[172,7.9,9.2,.8],[175.6,6.4,7.8,.5],[177.8,4,5,.3],[178.8,1,1.2,.2]],.86,.06);
  many(30,i=>{const a=PI*(-.15+1.3*rnd()),x=8.4*cos(a),z=.6-9.4*sin(a),y=168+rnd()*8;spike(H,shade(hairC,.8+.4*rnd()),[x,y,z],[x*1.12,y-6-rnd()*8,z*1.08],1.5,0,0,.3)});
  break;
 }
 case 'partypooper':{
  // THE PARTYPOOPER. Not a Partygoer: someone in a black hoodie with the hood up, black gloves, navy joggers
  // and trainers, and over the face a flat round blue mask with two tall slit eyes and a flat, unimpressed
  // mouth. Runs the party-supplies stall.
  fitRig(fitK());
  const hood=0x1c1c22,hoodL=0x34343c,glv=0x121214,pants=0x1e2448,mk=0x1a3cc0,mkD=0x0e2470,nk=0x04060e,sole=0xe0dcd2;
  side(s=>{const {l,k,D,K,A}=legsOf(s);limb(l,pants,D,K,7.8,6);limb(k,pants,K,at(A,0,6,0),5.9,5.2);
   tube(k,shade(pants,.75),[at(A,0,7.4,0),at(A,0,4,0)],[4.8,4.6],1,0,16);line(l,shade(pants,1.5),at(D,s*7,-2,0),at(K,s*5.6,0,0),.28)});
  oxfords(0x2a2a32,0xe8e4dc,1.06);
  side(s=>{const {k,A}=legsOf(s);hoop(k,sole,A[0],1.5,4.4,4.9,12.6,.9)});
  const HR=[[80,15,10.2],[87,15.4,10.4],[93,15.2,10.2]];
  loft('hips',pants,HR,.76);
  const TR=[[80,15.6,11,0],[86,16,11.4,.2],[98,15.6,11.2,.8],[110,16,11.4,1.2],[122,17,11.2,1.2],[131,17.6,10.4,.6],[137,17,9.4,0],[141,12.6,7.6,.2],[144,6.4,5.8,.8]];
  const tz=(x,y)=>zOn(TR,.8,x,y);
  loft('torso',hood,TR,.8,.04);
  // ribbed hem, a kangaroo pocket, the drawstrings
  hoop('torso',shade(hood,.85),0,81.6,.2,15.8,11.2,1.8);
  many(24,(i,t)=>{const a=t*tau,x=15.9*cos(a),z=.2-11.3*sin(a);line('torso',shade(hood,.7),[x,80.2,z],[x,83,z],.18)});
  tube('torso',hoodL,path(16,t=>{const x=-9+18*t,y=t<.15?96+(t/.15)*10:t>.85?96+((1-t)/.15)*10:106;return [x,y,tz(x,y)+.3]}),.3,1,0,5);
  side(s=>line('torso',hoodL,[s*9,96,tz(9,96)+.3],[s*9,88,tz(9,88)+.3],.3));
  line('torso',hoodL,[-9,88,tz(-9,88)+.3],[9,88,tz(9,88)+.3],.3);
  side(s=>{tube('torso',0xd8d4cc,path(8,t=>{const x=s*(2.4+.4*sin(t*3)),y=141-14*t;return [x,y,tz(x,y)+.6]}),.32,1,0,5);ball('torso',0xa8a49c,s*2.6,126.4,tz(2.6,126.4)+.7,.45,1,.45,0,6)});
  sleevesOf(hood,glv,{w:1.1,glove:glv,cuff:shade(hood,.8)});
  limb('torso',hood,[0,138,1.2],[0,153,2],5.4,5);
  // inside the hood: no face, only the mask
  loft(H,nk,HEAD,.88,0,0,40);
  loft(H,hood,[[148,10.6,11,-2.6],[155,11.6,11.8,-2.4],[163,12,12.2,-2],[170,11.4,11.8,-1.6],[176,9.4,10,-1.8],[180,6,6.8,-2.2],[182.6,1.4,1.6,-2.6]],.86,.05);
  tube(H,shade(hood,1.3),path(26,t=>{const a=PI*(-.14+1.28*t);return [10.4*cos(a),161+17*sin(a),9]}),1.5,1,0,8);
  const mz=hzOf(0,165)+.8;
  ball(H,mk,0,165,mz-1,7.4,7.4,1.6,0,32);ring(H,mkD,0,165,mz+.4,7.4,7.4,.5);
  side(s=>ball(H,nk,s*2.8,167.2,mz+.55,.55,2.6,.3,0,10));
  tube(H,nk,path(10,t=>{const u=-1+2*t,e=max(0,abs(u)-.7)/.3;return [3.4*u,160.6-1*e,mz+.55-.2*e]}),.36,1,0,5);
  break;
 }
 case 'gamemaster':{
  // THE GAME MASTER. A jester marionette sewn from blue and yellow patchwork and stuffed with cotton, with
  // wooden hands and feet, a glass screen for a face showing two red Xs and a cartoon smile, a three-tailed hat
  // with red balls on the tips, more on her toes and the middle of her chest, and red strings at every joint.
  fitRig(fitK());
  const bl=0x1a3cb0,yl=0xe8b010,wd=0x9a6030,wdD=0x6a3a18,rd=0xc01010,dk=0x08080c,sm=0x05050a,cot=0xf4f0e8;
  const str=(b,p)=>line(b,rd,p,[p[0],236,p[2]],.12);
  side(s=>{const {l,k,D,K,A}=legsOf(s),c=s>0?yl:bl;limb(l,c,D,K,7.2,5.6);limb(k,c,K,at(A,0,5,0),5.4,4.6);
   ball(k,wd,K[0],K[1],K[2],5.2,5.2,5.2,0,14);
   many(8,i=>line(l,sm,at(D,s*7,-4-i*4.6,0),at(D,s*7.4,-6-i*4.6,0),.2));
   hoop(k,sm,A[0],A[1]+5,A[2],4.8,4.8,.4);
   loft(k,wd,[[0,3.6,9.6,3.4,A[0]],[2,3.8,10,3.6,A[0]],[5,3.2,8,2.6,A[0]],[7,2.6,4,1,A[0]]],.6);
   tube(k,wd,path(8,t=>[A[0],2+6*t*t,12+5*t-2*t*t*t]),path(8,t=>2.4-1.8*t),1,0,8);ball(k,rd,A[0],8.4,15.4,1.6,1.6,1.6,0,10);
   str(k,[K[0],K[1]+1,K[2]+5]);str(k,[A[0],A[1]+5,A[2]+5])});
  const HR=[[80,14.2,9.8],[87,14.8,10.2],[93,14.6,10]];
  loft('hips',bl,HR,.78,.04);
  const TR=[[86,14.8,10.2,0],[96,14,9.6,.8],[108,14.6,10.2,1.4],[120,15.8,10.6,1.6],[130,16.6,10,.8],[136,16.4,9.2,0],[141,12.2,7.4,.2],[144,6,5.6,.8]];
  const tz=(x,y)=>zOn(TR,.82,x,y),tb=(x,y)=>2*rowAt(TR,y)[2]-tz(x,y);
  loft('torso',bl,TR,.82,.04);
  // harlequin halves: yellow on her left front and right back, stitched down the middle and the sides
  many(9,i=>{const f=(i+.5)/9;tube('torso',shade(yl,.94+.1*(i%2)),path(12,u=>{const y=88+50*u,x=rowAt(TR,y)[0]*f*.98;return [x,y,tz(x,y)+.15]}),path(12,u=>rowAt(TR,88+50*u)[0]/9*.62),.3,0,5);
   tube('torso',shade(yl,.94+.1*(i%2)),path(12,u=>{const y=88+50*u,x=-rowAt(TR,y)[0]*f*.98;return [x,y,tb(x,y)-.15]}),path(12,u=>rowAt(TR,88+50*u)[0]/9*.62),.3,0,5)});
  many(12,i=>{const y=89+i*4.2;line('torso',sm,[-.8,y,tz(0,y)+.5],[.8,y+1,tz(0,y)+.5],.2);line('torso',sm,[-.8,y,tb(0,y)-.5],[.8,y+1,tb(0,y)-.5],.2)});
  many(5,()=>ball('torso',cot,-rowAt(TR,104)[0]-.2,100+rnd()*8,(rnd()-.5)*4,.9+rnd()*.6,.9+rnd()*.6,.9+rnd()*.6,0,8));
  ball('torso',rd,0,112,tz(0,112)+1.2,2.2,2.2,2,0,14);
  many(12,(i,t)=>{const a=t*tau,x=11.6*cos(a),z=.6-8.6*sin(a);spike('torso',i%2?yl:bl,[x*.5,141.2,z*.5],[x,137.4,z],3.6,0,0,.22)});
  side(s=>{const {a,f,A,F,Wr}=armsOf(s),c=s>0?bl:yl;ball('torso',c,s*16.5,136.5,0,6,5,6,0,16);
   limb(a,c,A,F,5,4.4);ball(f,wd,...F,4.4,4.4,4.4,0,12);limb(f,c,F,at(Wr,0,3.5,0),4.4,4);
   many(8,(i,t)=>{const g=t*tau;spike(f,i%2?yl:bl,[Wr[0]+4*cos(g),Wr[1]+3.6,Wr[2]+4*sin(g)],[Wr[0]+5.6*cos(g),Wr[1]+1,Wr[2]+5.6*sin(g)],1.8,0,0,.25)});
   hand5(f,wd,Wr,s,[0,-1,0],[0,0,1],[-s,0,0],1,wdD);
   str(f,[Wr[0],Wr[1]+1,Wr[2]+3]);str(a,[F[0],F[1]+2,F[2]+4])});
  limb('torso',yl,[0,138,1.2],[0,153,2],4.6,4.2);
  // her head: a stuffed cloth head, and a glass screen for a face
  loft(H,bl,HEAD,.88,.03,0,40);
  const fz=hzOf(0,165)+.2;
  ball(H,dk,0,165,fz-1.4,6.4,7.6,2.2,0,30);ring(H,wdD,0,165,fz+.6,6.4,7.6,.5);
  ball(H,0xffffff,-3.2,169.4,fz+.75,1.2,.6,.15,.4,8);
  side(s=>{const x=s*2.8,y=167.4,z=fz+.85;line(H,0xff2020,[x-1.3,y+1.3,z],[x+1.3,y-1.3,z],.28,2.6);line(H,0xff2020,[x-1.3,y-1.3,z],[x+1.3,y+1.3,z],.28,2.6)});
  tube(H,0xf8f0d0,path(12,t=>{const u=-1+2*t;return [3.6*u,161+1.8*u*u,fz+.85]}),.3,1,2,5);
  // a three-tailed jester hat: the cap on the head, the tails on their own bones
  loft(H,bl,[[165,8.6,10,.6],[170,8.6,10,.9],[174,7.4,8.8,.6],[177.4,5,6,.3],[179,1,1.2,.2]],.86,.03);
  hoop(H,yl,0,165.6,.6,8.8,10.2,1.2);
  for(const b of ['hatL','hatR','hatC']){const s=b==='hatC'?0:b==='hatL'?1:-1,P=pos[b],c=s>0?yl:s<0?bl:yl,Y=P[1];
   const T=s?[s*22.4,Y+3,0]:[0,Y+13.4,-13];
   tube(b,c,path(14,t=>s?[s*(4+19*sin(t*PI*.62)),Y+3+15*sin(PI*t)-1*t,-2*sin(PI*t)]:[0,Y+4+16*sin(PI*t*.7)-3.6*t,-2-11*t]),path(14,t=>3.4-2.6*t),1,0,10);
   ball(b,rd,...T,2.2,2.2,2.2,0,12)}
  str(H,[0,179,0]);
  break;
 }
 case 'hazmatheadless':{
  // BEARDED STILL LIFE. A heavy, grey-bearded copy of a man, seated at his dinner table, perfectly still.
  // Six eyes: the real pair, a smaller pair up on the forehead and a pair low in the cheeks beside the nose.
  // Every pair has its own lid bone (lid0 low, lid1 main, lid2 high) so the game can open them one pair at a time.
  const skin=0x9c6a52,ruddy=0x8a5244,shirt=0x56708e,pants=0x24242a,wood=0x3a2414,cloth=0xbdb5a3;
  const grey=0xbcb6aa,hairC=0x7d786f,sclera=0xc9bea8,irisC=0x34506c;
  const surf=(rows,p,x,y)=>{
   let i=0;while(i<rows.length-2&&rows[i+1][0]<y)i++;
   const [y0,w0,l0,z0]=rows[i],[y1,w1,l1,z1]=rows[i+1],t=max(0,min(1,(y-y0)/(y1-y0||1)));
   const w=w0+(w1-w0)*t,l=l0+(l1-l0)*t,zo=z0+(z1-z0)*t,c=pow(min(1,abs(x)/w),1/p),sn=sqrt(max(0,1-c*c));
   return zo+l*pow(sn,p)
  };
  // ---------------- the chair
  const seatY=45;
  block('root',wood,0,seatY,-1,23,2.2,21);
  line('root',shade(wood,.7),[-23,seatY+2.3,20],[23,seatY+2.3,20],.45);
  side(s=>side(v=>block('root',shade(wood,.86),s*20.5,(seatY-2)/2,v*18-1,1.9,(seatY-2)/2,1.9)));
  side(s=>block('root',shade(wood,.92),s*19,seatY+3,-1,1.2,1.2,18));
  side(s=>block('root',wood,s*19,seatY+28,-20.5,2,28,2));
  many(3,i=>block('root',shade(wood,1.1-.05*i),0,seatY+23+i*10.5,-20.5,17.5,2.7,1.1));
  block('root',wood,0,seatY+55,-20.5,22,1.8,2.4);
  // ---------------- hips and legs, seated, feet flat under the table
  const TR=[[47,17.5,15.5,4],[50,18.5,15.5,4],[55,21,17,5],[63,23,19.5,7],[72,22.6,18.6,6],[82,21.6,15.6,3.5],[91,21.6,13.4,2],[97,21,11.8,1.2],[101,18.5,10.4,.8],[104,13,9,.6],[106,8.6,7.6,.9],[108,6.8,6.4,1]];
  const fz=(x,y)=>surf(TR,.72,x,y);
  loft('hips',pants,[[46,16,13,3],[50,18,15,4],[54,18.6,15.6,4.4]],.7);
  side(s=>{
   const hip=[s*10.5,51,6],knee=[s*11.5,50.5,42],ankle=[s*12.5,8,44];
   limb('hips',pants,hip,knee,9.2,7.4);
   limb('hips',pants,knee,ankle,7,5.2);
   line('hips',shade(pants,.62),at(knee,0,-3,6.8),at(ankle,0,5,5.2),.32);
   line('hips',shade(pants,.62),at(hip,0,8.6,8),at(knee,0,7.2,0),.32);
   tube('hips',shade(pants,.85),[at(ankle,0,2.2,0),at(ankle,0,4.2,0)],[5.5,5.3],1,0,16);
   loft('hips',0x2a1e16,[[0,4.8,12.4,48,ankle[0]],[1.4,5,12.8,48.4,ankle[0]],[4.6,4.6,12,48,ankle[0]],[7.6,3.6,8,46,ankle[0]],[9,2.8,4.5,44.5,ankle[0]]],.5);
   hoop('hips',0x15100c,ankle[0],1.2,48.4,5.05,12.85,.5);
   many(4,i=>line('hips',0x1a1410,[ankle[0]-2,6.4-i*.35,53+i*2],[ankle[0]+2,6.4-i*.35,53+i*2],.28))
  });
  // ---------------- the shirt: a big frame and a bigger belly, strained buttons, a chest pocket
  loft('torso',shirt,TR.slice(1),.72,.004);
  hoop('torso',0x2a1c14,0,55.4,5.3,21.4,17.6,1.35);
  block('torso',0x8a7650,0,55.4,23.1,2.6,1.9,.6);block('torso',0x2a1c14,0,55.4,23.6,1.5,.9,.3);
  tube('torso',shade(shirt,.88),path(14,t=>{const y=57+46*t;return [.2,y,fz(.2,y)+.15]}),.85,1,0,8);
  [61,69.5,78,86.5,95,102].forEach((y,i)=>{
   ball('torso',0xe6e3d8,.2,y,fz(.2,y)+.95,.9,.9,.38,0,10);
   ball('torso',0x9a978c,.2,y,fz(.2,y)+1.25,.32,.32,.14,0,6);
   if(i<3)side(s=>line('torso',shade(shirt,.74),[s*.8,y+1,fz(s*.8,y+1)+.5],[s*5.5,y+3.4,fz(s*5.5,y+3.4)+.25],.3))
  });
  // pull lines across the belly and creases where the shirt tucks in
  many(5,(i,t)=>side(s=>tube('torso',shade(shirt,.8),path(6,u=>{const x=s*(3+u*16),y=64+i*3.4-u*6;return [x,y,fz(x,y)+.15]}),.32,1,0,6)));
  many(9,(i,t)=>{const x=-18+t*36,y=58.3;line('torso',shade(shirt,.75),[x,y,fz(x,y)+.1],[x+1.4,y+5,fz(x+1.4,y+5)+.1],.36)});
  { const x=-9.5,y=88.5,z=fz(x,y)+.25;
   block('torso',shade(shirt,.95),x,y,z,4.3,4.8,.45);block('torso',shade(shirt,.86),x,y+4.3,z+.35,4.5,1.1,.45);
   line('torso',0x1d2c4a,[x+2,y+1,z+.6],[x+2,y+6.7,z+.9],.42);ball('torso',0xc0c0c0,x+2,y+6.9,z+.95,.5,.6,.5) }
  // open collar, a T-shirt under it, and the shoulder seams
  hoop('torso',shade(shirt,1.04),0,105.6,1.4,7.6,7.1,1.05);
  side(s=>spike('torso',shade(shirt,1.1),[s*2.2,106.2,8.4],[s*9.8,100,11],3.1,.4,0,.28));
  ball('torso',0xe9e6dc,0,103.2,9.3,3.6,2.4,1.2);
  side(s=>tube('torso',shade(shirt,.8),[[s*7,105,0],[s*14,103.3,.4],[s*19.5,100.5,.6]],.36,1,0,6));
  // the tear at his side and what is inside him: white foam
  { const cx=22.6,cy=65.5,cz=8.5;
   tube('torso',shade(shirt,.5),path(22,t=>[cx+.4*sin(t*tau*3),cy+5.4*sin(t*tau)+.9*sin(t*tau*5),cz+4.6*cos(t*tau)+.6*sin(t*tau*4)]),.5,1,0,6);
   many(26,(i,t)=>{const a=rnd()*tau,r=rnd()*4.2;ball('torso',i%3?0xf4f2ea:0xe0ddd2,cx+.8+rnd()*1.6,cy+r*sin(a),cz+r*cos(a)*.9,1.1+rnd()*1.3,1+rnd()*1.2,1.1+rnd()*1.2,0,10)});
   many(4,(i,t)=>tube('torso',0xe4e1d6,[[cx+1.2,cy-3+i,cz-2+i*1.5],[cx+1.6,cy-5-i*.8,cz-1.6+i*1.4],[cx+1.4,cy-6.5-i*1.2,cz-1.3+i*1.4]],[.8,.55,.12],1,0,7)) }
  // ---------------- arms: rolled-up sleeves, heavy forearms, both hands flat on the cloth
  side(s=>{
   const a='arm'+(s>0?'L':'R'),f='fore'+(s>0?'L':'R'),A=pos[a],F=pos[f],Wr=[s*17.5,79.6,31];
   tube('torso',shade(shirt,.82),path(8,t=>[s*(17.2+3*sin(t*PI)),99.5+4.2*sin(t*PI*.9),-6+12*t]),.3,1,0,5);
   limb(a,shirt,at(A,-.8,-3.5,0),F,5.9,5.7);
   many(3,i=>tube(a,shade(shirt,.74),path(6,t=>{const p=mix(A,F,.78+i*.05);return [p[0]+s*5.2*cos(PI*(.2+.6*t)),p[1]+.6*sin(PI*t),p[2]+5.4*sin(PI*(.2+.6*t))]}),.28,1,0,5));
   line(a,shade(shirt,.78),at(A,s*6.5,-2,0),at(F,s*5.8,2,0),.3);
   tube(f,shade(shirt,1.12),[mix(F,Wr,.0),mix(F,Wr,.07),mix(F,Wr,.14)],[6.5,6.8,6.3],1,0,18);
   tube(f,shade(shirt,.72),[mix(F,Wr,.068),mix(F,Wr,.074)],[6.9,6.9],1,0,18);
   limb(f,skin,mix(F,Wr,.1),Wr,5.6,4.1);
   many(9,(i,t)=>{const p=mix(F,Wr,.22+t*.62);line(f,0x8a7a6a,at(p,s*(rnd()-.5)*3,4.9,0),at(p,s*(rnd()-.5)*3,5.3,1.6),.12)});
   // a steel watch on the left wrist
   if(s>0){tube(f,0x2b2b2e,[mix(F,Wr,.86),mix(F,Wr,.905)],[4.45,4.45],1,0,18);ball(f,0xb8bcc0,Wr[0]-.3,Wr[1]+3.9,Wr[2]-3.4,1.9,.6,1.9);ball(f,0xe8e4d4,Wr[0]-.3,Wr[1]+4.4,Wr[2]-3.4,1.4,.2,1.4)}
   // the hand: a broad palm, knuckles, four fingers and a thumb, nails
   ball(f,skin,Wr[0],78.7,Wr[2]+5.4,4.7,1.9,5.6,0,16);
   ball(f,shade(skin,1.05),Wr[0],79.6,Wr[2]+4.6,4.1,1.1,4.4,0,12);
   many(4,i=>{const len=[7.3,8.1,7.7,6.2][i],rr=[1.05,1.08,1.02,.88][i],bx=Wr[0]+s*(-2.95+i*1.95),bs=[bx,78.6,Wr[2]+9.8],tip=[bx+s*(i-1.5)*.45,77.9,Wr[2]+9.8+len];
    ball(f,shade(skin,1.08),bx,79.5,Wr[2]+9.4,rr*1.05,.8,1.1,0,8);
    tube(f,skin,[bs,mix(bs,tip,.36),mix(bs,tip,.7),tip],[rr,rr*.95,rr*.88,rr*.72],1,0,10);
    tube(f,shade(skin,.76),[at(mix(bs,tip,.36),0,rr*.84,-.2),at(mix(bs,tip,.36),0,rr*.84,.2)],.18,1,0,5);
    tube(f,shade(skin,.76),[at(mix(bs,tip,.7),0,rr*.78,-.2),at(mix(bs,tip,.7),0,rr*.78,.2)],.16,1,0,5);
    ball(f,0xe3b8a8,tip[0],tip[1]+rr*.55,tip[2]-.7,rr*.62,.22,rr*.8,0,8)});
   const tb=[Wr[0]-s*4.3,78.6,Wr[2]+3.5],tt=[Wr[0]-s*7.4,78,Wr[2]+9.3];
   tube(f,skin,[tb,mix(tb,tt,.5),tt],[1.6,1.35,1.08],1,0,10);ball(f,0xe3b8a8,tt[0]+s*.25,tt[1]+.7,tt[2]-.5,.7,.24,.8,0,8)
  });
  // ---------------- the dinner table: cloth, plate, the meal, cutlery, a glass of water
  const tY=76,tZ=62;
  side(s=>side(v=>block('root',wood,s*50,tY/2-2,tZ+v*26,2.3,tY/2-2,2.3)));
  side(v=>block('root',shade(wood,.8),0,tY-5.5,tZ+v*26,47,3.2,1.1));side(s=>block('root',shade(wood,.8),s*50,tY-5.5,tZ,1.1,3.2,24));
  block('root',wood,0,tY-1.4,tZ,55,1.3,31);
  block('root',cloth,0,tY+.25,tZ,57,.45,33);
  side(v=>many(12,(i,t)=>{const x=-52.5+i*9.55,f=.95+.08*sin(i*2.7);block('root',shade(cloth,f),x,tY-5.8,tZ+v*(33.1+.55*sin(i*1.9)),4.9,6.1,.42)}));
  side(s=>many(7,(i,t)=>{const z=tZ-28.5+i*9.5,f=.95+.08*sin(i*2.1);block('root',shade(cloth,f),s*(57.1+.5*sin(i*2.3)),tY-5.8,z,.42,6.1,4.9)}));
  side(v=>line('root',0xc8b8a0,[-57,tY-11.5,tZ+v*33.5],[57,tY-11.5,tZ+v*33.5],.3));
  const pz=44.5;
  loft('root',0xf1efe8,[[76.8,8.5,8.5,pz],[77.3,12.2,12.2,pz],[78.1,13.4,13.4,pz],[78.35,12.9,12.9,pz],[77.65,9.2,9.2,pz]],1,0,0,40);
  hoop('root',0x5f7f9e,0,78.36,pz,12.2,12.2,.2);hoop('root',0x5f7f9e,0,78.3,pz,11.3,11.3,.1);
  block('root',0x6a3620,-2.5,79.2,pz+1,5,1.15,3.6);many(4,i=>line('root',0x4a2414,[-6.6+i*2.7,80.4,pz-2],[-6.8+i*2.7,80.4,pz+4],.18));
  ball('root',0x5a3016,-2.5,78.5,pz+1,6.4,.4,4.6,0,16);
  ball('root',0xeee2c0,4.2,79.6,pz-3.4,3.4,2,3,0,14);ball('root',0xe9c95a,4.2,81.4,pz-3.4,.9,.2,.9,0,8);
  many(11,(i,t)=>ball('root',0x5f8a2e,3.3+2.6*cos(t*tau*1.3)+rnd(),78.9,pz+4.3+1.6*sin(t*tau*1.3),.72,.72,.72,0,8));
  block('root',0xe8d7b0,-20,76.9,pz-1,4.6,.3,8.6);
  line('root',0xb7bcc2,[-19,77.6,pz-8],[-19,77.7,pz+2.4],.36);block('root',0xb7bcc2,-19,77.6,pz+3.6,1.05,.18,1.4);
  many(4,i=>line('root',0xb7bcc2,[-19.8+i*.55,77.6,pz+5],[-19.8+i*.55,77.65,pz+8.6],.13));
  line('root',0xb7bcc2,[18.5,77.2,pz-8],[18.5,77.25,pz+1],.42);block('root',0xc9ccd0,18.5,77.15,pz+5.2,.9,.12,4.4);
  { const gx=21,gz=63;
   tube('root',0xc6d6da,path(6,t=>[gx,77+t*12,gz]),path(6,t=>2.6+.5*t),1,0,20);
   hoop('root',0xe6f0f2,gx,89,gz,3.1,3.1,.18);ball('root',0x9fbfc6,gx,85.5,gz,2.75,.25,2.75,0,14) }
  side(s=>{const x=s*-7-28;tube('root',s>0?0xe8e8e2:0x3a3634,[[x,77,82],[x,81.5,82]],[1.3,1.15],1,0,10);ball('root',0xb4b8bc,x,82,82,1.2,.8,1.2,0,8)});
  // ---------------- neck and head
  limb('torso',skin,[0,102,1.4],[0,117,2.8],7,6.4);
  const HR=[[115.5,5.9,6.6,1.6],[119.5,7.4,8.6,3.2],[124,8.5,10,3.1],[129,8.9,10.5,2.6],[134,8.8,10.2,2],[138.5,7.9,9.1,1.3],[141.8,5.6,6.6,.8],[143.3,2.2,2.6,.6],[143.7,.3,.4,.6]];
  const hz=(x,y)=>surf(HR,.9,x,y);
  loft(H,skin,HR,.9,0,0,40);
  // ears
  side(s=>{ball(H,skin,s*8.9,128.4,1.4,1.5,3.5,2.5,0,12);ball(H,shade(skin,.62),s*9.5,128.2,1.9,.6,2.3,1.5,0,10);tube(H,shade(skin,.9),path(8,t=>[s*9.9,128.4+3.1*cos(PI*t*1.1-.1),1.4+2.2*sin(PI*t*1.1-.1)]),.42,1,0,6)});
  // the nose: heavy, ruddy, broken once
  tube(H,skin,[[0,132.6,hz(0,132.6)-.5],[0,130,hz(0,130)+.7],[.25,127.8,hz(0,127.8)+2.1],[0,126.6,hz(0,126.6)+2.8]],[1.2,1.25,1.45,1.6],1,0,12);
  ball(H,ruddy,0,126.3,hz(0,126.3)+2.7,1.95,1.75,1.8,0,14);
  side(s=>{ball(H,shade(ruddy,1.04),s*1.85,125.8,hz(1.85,125.8)+1.3,1.25,1.05,1.2,0,10);ball(H,0x2a1612,s*.95,125,hz(.95,125)+2.05,.55,.32,.5,0,8)});
  // six eyes. (y, x, r) for the low, main and high pairs; the lids hinge at the top of each eye.
  const EYES=[[125.4,5.15,1.2],[130.6,3.65,1.38],[137.1,3.05,1.08]];
  EYES.forEach(([y,x0,r],k)=>side(s=>{
   const x=s*x0,z=hz(x,y)-r*.5,lid='lid'+k;
   ball(H,shade(skin,.5),x,y,z-r*.2,r*1.5,r*1.2,r*.8,0,14);
   ball(H,sclera,x,y,z,r,r*.98,r,0,16);
   many(3,(i,t)=>line(H,0xc0584e,[x+s*r*(.95-.1*i),y+r*(.3-.3*i),z+r*.25],[x+s*r*.55,y+r*(.18-.2*i),z+r*.8],r*.035));
   ball(H,irisC,x,y,z+r*.8,r*.56,r*.56,r*.26,0,14);
   ball(H,shade(irisC,.6),x,y,z+r*.86,r*.45,r*.45,r*.2,0,12);
   ball(H,0x0a0a0c,x,y,z+r*.95,r*.26,r*.26,r*.12,0,10);
   ball(H,0xffffff,x-r*.18,y+r*.22,z+r*1.02,r*.1,r*.1,r*.05,1.4,6);
   tube(H,shade(skin,.86),path(10,t=>{const a=PI*(1.06+.88*t);return [x+r*1.12*cos(a),y+r*.8*sin(a)-r*.02,z+r*(.6+.3*sin(PI*t))]}),r*.24,1,0,7);
   tube(H,shade(skin,.72),path(10,t=>{const a=PI*(1.12+.76*t);return [x+r*1.15*cos(a),y+r*1.15*sin(a)-r*.15,z+r*(.3+.25*sin(PI*t))]}),r*.09,1,0,5);
   tube(H,0xb06a5e,path(10,t=>{const a=PI*(1.1+.8*t);return [x+r*.98*cos(a),y+r*.76*sin(a),z+r*(.62+.3*sin(PI*t))]}),r*.07,1,0,5);
   tube(H,shade(skin,.7),path(10,t=>{const a=PI*(.08+.84*t);return [x+r*1.18*cos(a),y+r*1.22*sin(a)+r*.12,z+r*(.35+.3*sin(PI*t))]}),r*.11,1,0,5);
   many(3,(i,t)=>line(H,shade(skin,.74),[x+s*r*1.35,y-r*(.2-.4*i),z+r*.2],[x+s*r*2.1,y-r*(.45-.62*i),z-r*.15],r*.06));
   // the lid (on its own bone): a closed lid with a lash line; the game folds it up into the crease
   ball(lid,skin,x,y+r*.03,z+r*.1,r*1.14,r*1.08,r*1.05,0,16);
   tube(lid,0x2e221c,path(10,t=>{const a=PI*(1.08+.84*t);return [x+r*1.02*cos(a),y-r*.18+r*.32*sin(a),z+r*(.82+.3*sin(PI*t))]}),r*.08,1,0,5);
   tube(lid,shade(skin,.82),path(10,t=>{const a=PI*(1.1+.8*t);return [x+r*.98*cos(a),y+r*.32+r*.2*sin(a),z+r*(.95+.15*sin(PI*t))]}),r*.06,1,0,5)
  }));
  // bushy grey brows over the main pair only; the others have none
  side(s=>many(9,(i,t)=>{const x0=s*(1.6+t*.6),x1=s*(5.4+t*.9),y0=132.5+t*.9,y1=133.3+(rnd()-.3)*.9;
   tube('brow',shade(0x9c978d,.8+rnd()*.45),[[x0,y0,hz(x0,y0)+.25],[mix([x0],[x1],.5)[0],(y0+y1)/2+.5,hz((x0+x1)/2,(y0+y1)/2)+.75],[x1,y1,hz(x1,y1)+.3]],[.5,.42,.08],.6,0,5)}));
  // lines: between the brows, the crow's feet, the folds from the nose down into the beard
  side(s=>{line(H,shade(skin,.72),[s*.9,131.4,hz(.9,131.4)+.12],[s*.6,133.6,hz(.6,133.6)+.12],.14);
   tube(H,shade(skin,.7),path(8,t=>{const x=s*(2.4+t*3.8),y=124.8-t*5;return [x,y,hz(x,y)+.12]}),.22,1,0,5)});
  many(3,(i,t)=>tube(H,shade(skin,.76),path(10,u=>{const x=(u-.5)*7.6,y=139.6+i*1.15+.35*sin(u*PI);return [x,y,hz(x,y)+.08]}),.13,1,0,5));
  // ruddy cheeks and a lower lip under the moustache
  tube('jaw',0x9e5a4e,path(8,t=>{const x=(t-.5)*5.6,y=121.9-.5*sin(t*PI);return [x,y,hz(x,y)+.35]}),.55,1,0,7);
  tube('jaw',0x231210,path(8,t=>{const x=(t-.5)*5.8,y=122.7;return [x,y,hz(x,y)+.2]}),.22,1,0,5);
  // short grey hair, thinner on top
  many(640,(i,t)=>{const a=rnd()*tau,y=119.5+rnd()*23.8;if(sin(a)<-.2&&y<142.4)return;if(y<129&&(sin(a)<.25||abs(cos(a))>.92))return;
   const row=HR.find(r=>r[0]>=y)||HR[HR.length-1],w=row[1],l=row[2],zo=row[3],c=cos(a),sn=sin(a);
   const px=w*Math.sign(c)*pow(abs(c),.9)*1.0,pz=zo-l*Math.sign(sn)*pow(abs(sn),.9);
   if(y>141.5&&rnd()<.5)return;
   const nx=px/(w||1),nz=(pz-zo)/(l||1),len=2.3+rnd()*1.8;
   spike(H,shade(hairC,.7+rnd()*.6),[px*.96,y+.3,pz-(pz-zo)*.04],[px+nx*len*.45,y-len*.85,pz+nz*len*.45],.62,0,0,.5)});
  side(s=>many(14,(i,t)=>{const y=132-t*6.5,x=s*8.55,z=1.6+rnd()*2.6;spike(H,shade(hairC,.85+rnd()*.4),[x,y,z],[x+s*.25,y-2.8,z+.6],.75,0,0,.38)}));
  // the moustache, yellowed under the nose
  side(s=>many(13,(i,t)=>{const x0=s*(.3+t*2.6),y0=124.4-t*.5,x1=s*(3.6+t*2.9),y1=121.3-t*1.8;
   tube(H,i<4?0xcfc5a8:shade(grey,.82+rnd()*.3),[[x0,y0,hz(x0,y0)+1.1],[(x0+x1)/2,(y0+y1)/2+.3,hz((x0+x1)/2,(y0+y1)/2)+1.9],[x1,y1,hz(x1,y1)+1.2]],[.62,.55,.08],.55,0,6)}));
  // the beard: a solid grey core and three layers of locks over it, longest at the chin, down onto his chest
  const BR=[[99.5,1.5,1.2,14.4],[103,5.6,3,13.6],[108,8.2,4.4,12.4],[113,9,5.2,10.8],[118,9.1,5.8,8.8],[122,8.7,6,6.2]],bz=(x,y)=>surf(BR,.85,x,y);
  loft('jaw',shade(grey,.4),BR,.85,.02);
  [[40,.56,.92],[52,.82,1],[44,1.02,.86]].forEach(([n,lum,lenK],layer)=>many(n,(i,t)=>{
   const u=(t+.5/n)*2-1+(rnd()-.5)*.04,a=u*1.42,x=8.1*sin(a),y=120.4+5.2*pow(abs(u),1.5),z=hz(x,y)-.9+layer*.25;
   const L=lenK*(24-15*pow(abs(u),1.3))*(.84+.3*rnd()),ty=max(99.8,y-L),tx=x*1.1+(rnd()-.5)*2.4,lift=.7+layer*.75+rnd()*.4;
   const m1x=x*1.04+(rnd()-.5),m1y=y-(y-ty)*.3,m2x=(x+tx)/2*1.05+(rnd()-.5)*1.5,m2y=y-(y-ty)*.66;
   const m1=[m1x,m1y,max(z+1.2,bz(m1x,m1y)+lift)],m2=[m2x,m2y,bz(m2x,m2y)+lift],tz=max(bz(tx,ty)+lift*.8,fz(tx,ty)+1.2);
   const c=rnd()<.14?0x6e6a62:rnd()<.25?0xe4e0d6:shade(grey,lum*(.8+.4*rnd()));
   const w=1.2-.25*layer+rnd()*.45;
   tube('jaw',c,[[x,y,z],m1,m2,[tx,ty,tz]],[w*.8,w,w*.75,.1],.5,0,7);
   if(layer===2&&i%2)tube('jaw',shade(c,.62),[at(m1,.3,0,.5),at(m2,.3,0,.55),[tx+.3,ty+1,tz+.5]],[.22,.2,.05],1,0,4)}));
  side(s=>many(26,(i,t)=>{const v=t+(rnd()-.5)*.03,x=s*(8.5-1.4*v),y=127-9*v,z=1.2+5.8*v+(rnd()-.5)*.8;
   const ty=y-(10+12*v)*(.85+.3*rnd()),tx=s*(9.4-1.2*v+rnd()*.8),tz=z+2.2+4*v;
   const c=rnd()<.15?0x6e6a62:shade(grey,(.62+.4*rnd())*(.85+.15*v));
   tube('jaw',c,[[x,y,z],[x+s*.9,y-(y-ty)*.35,z+.9],[tx+s*.3,y-(y-ty)*.72,tz],[tx,ty,tz+.4]],[.95,1.15,.85,.1],.5,0,7)}));
  break;
 }
case 'furniturecrab':
  // Run the grain lengthwise on each board, in rest space so it follows the walk.
  for(let i=0;i<P.length;i+=3){
   const x=P[i],y=P[i+1],z=P[i+2],post=y<.582&&abs(x)>.224&&abs(z)>.157;
   const rail=y<.582&&abs(x)>.23;
   const along=post?y:rail?z:x, across=post?x+z:rail?x+y:z+y;
   const phase=across*365+1.25*sin(along*14+across*21)+.45*sin(along*34+across*29);
   const f=.98+.072*sin(phase)+.043*sin(phase*2.12)+.042*sin(across*73+along*5);
   for(let j=0;j<3;j++)C[i+j]=min(255,C[i+j]*f);
  }
  return true;
 case 'skinstealer':
  // Keep Second Shift's mask. Pull the loose side into a second, irregular seam.
  side(s=>{many(7,(i,t)=>{let x=s*(10+4*t),y=221-15*t,z=36-5*t;
    spike(H,i%2?0xb18757:0x7c5037,[x*.76,y+1,z-5],[x,y-4,z+1],1.25,1)});
   for(let i=0;i<4;i++)curl(H,0x231714,[s*11,228,23],[s*(13+i),195-i*3,29+i],.67,.45,1.5)});
  braid(B,bark,[-20,189,17],[-4,158,25],1);studs(B,ivory,[-17,183,21],[-5,159,26],9,.57);
  fur(0x382b25,60,7,.66,(x,y,z,b)=>b==='head'&&x<-8&&y>224);break;

 case 'hound':{
  loft(B,0x513c3b,[[46,7,20,-3],[57,17,42,-2],[73,21,51,0],[87,26,39,7],[101,13,20,16],[106,4,6,20]],.97,.044);
  ribs(B,0x9e7060,87,17,23,33,7);
  side(s=>{
   let a='arm'+(s>0?'L':'R'),f=a.replace('arm','fore'),l=a.replace('arm','leg'),k=a.replace('arm','shin');
   limb(a,0x734b43,pos[a],pos[f],11,6);let p=[s*37,7,73];
   limb(f,0x95685d,pos[f],p,7,4);ball(f,bark,...p,8,5,11);
   many(5,i=>spike(f,ivory,at(p,i*3-6,1,5),at(p,i*4-8,-6,20),1.8));
   limb(l,bark,pos[l],pos[k],13,7);tube(k,0x654741,[pos[k],[s*21,18,-53],[s*21,4,-41],[s*21,3,-29]],[7,4,4,3]);
   eye(H,s*9,84,65,5,cream);spike(H,ink,[s*13,90,47],[s*27,114,35],7)
  });
  ball(H,0x402a29,0,78,48,20,25,21);mouth(H,0,68,68,13,17,21);
  many(115,(i,t)=>{let a=.71+t*4.86,x=sin(a),v=cos(a);
   tube(H,shade(0x2b2027,.58+rnd()),[[0,99,45],[x*19,96,48+v*23],[x*23,69,48+v*25],[x*26+3*sin(i),18+38*rnd(),51+v*26]],[2,3.3,2,.08],.55)});break}
 case 'smiler':
  side(s=>{
   tube(H,white,[[s*4,223,19],[s*9,225,20],[s*14,228,18],[s*17,231,16]],[.3,4.2,2,.06],.39,3);
   many(4,i=>spike(H,white,[s*10,225,20],[s*(12+i),231+i,19],.53,0,2))
  });
  many(33,(i,t)=>{let u=2*t-1,y=215+9*u*u,z=22-7*u*u;
   spike(H,white,[u*24,y,z],[u*23,y-6*(1-u*u)-1-rnd()*2,z+1],1.05,0,3);
   spike(H,white,[u*24,y-9*(1-u*u),z],[u*24,y-3*(1-u*u),z+.7],.91,0,2)});break;
 case 'deathmoths':case 'miniMoth':{
  let k=id==='miniMoth'?.42:1,start=extra.position.length;
  tube(B,bark,[[0,0,-40],[0,-1,-21],[0,0,4],[0,3,15]],[.5,7,10,6]);
  many(8,i=>ball(B,i%2?bark:brass,0,0,-4*i,8-i*.62,8-i*.62,3));
  ball(B,soot,0,3,14,8,8,8);mouth(B,0,1,22,5,5,9);
  side(s=>{let b=s>0?'wingL':'wingR';
   wing(b,0x9c6542,[s*5,2,0],s,54,39,cream);
   ball(b,ink,s*29,5,-4,9,8,4);eye(b,s*29,5,0,6,0xffab38);
   eye(B,s*5,6,20,3,red);tube(B,brass,[[s*4,8,14],[s*12,21,17],[s*22,28,14]],[1.4,.8,.04]);
   many(3,i=>tube(B,iron,[[s*3,0,6-i*5],[s*13,-6,11-i*6],[s*10,-18,20-i*7]],[1.6,1,.2]))});
  for(let i=start;i<extra.position.length;i++)extra.position[i]*=k;break}
 case 'jerry':
  tube(B,0x185fd4,[[0,-17,-38],[0,-6,-19],[0,-3,1],[0,5,12]],[3,10,13,9]);
  many(11,i=>spike(B,i%2?blue:0x2246cc,[0,-2,-12],[(i-5)*3,-26+rnd()*9,-61+rnd()*9],5));
  ball(H,0x176aca,0,8,17,12,13,12);
  side(s=>{let b=s>0?'wingL':'wingR';wing(b,0x2062dd,[s*7,3,2],s,55,27,ice);
   ball(H,cream,s*8,8,24,5,6,3);eye(H,s*8,10,26,3,white);fan(H,blue,[0,17,14],s,7,14,.63,1,2,-10)});
  tube(H,soot,[[0,9,25],[0,8,32],[0,4,37],[0,-5,34]],[6,6,4,.2]);
  ball(H,iron,0,0,28,5,5,6);break;
 case 'clump':
  ball(B,0x81413a,0,74,0,40,41,42);mouth(B,0,74,43,21,22,21);
  many(21,(i,t)=>{let a=t*tau,r=65+32*rnd(),s=sin(a),v=cos(a),z=sin(i*7)*36;
   let p=[s*28,74+v*28,z*.49],q=[s*51+v*21,74+v*55-s*21,z],end=[r*s,max(13,74+r*v),z+20];
   let c=shade(0xc2886b,.71+.44*rnd());limb(B,c,p,q,10,6);limb(B,c,q,end,7,4);digits(B,c,end,s<0?-1:1,1.16,2)});break;
 case 'bursters':case 'crawlers':{
  let big=id==='bursters',c=big?0xb9a279:0x50332c,y=big?51:27;
  tube(B,c,[[0,y,-53],[0,y+4,-27],[0,y,2],[0,y,31]],[7,23,19,13],1,0,20);
  ball(H,shade(c,.77),0,37,35,16,17,17);mouth(H,0,32,50,12,14,16);
  side(s=>{eye(H,s*9,44,48,4,flame);let a=s>0?'armL':'armR',k=big?a.replace('arm','leg'):a.replace('arm','fore');
   if(big){for(let b of [a,k]){let p=pos[b];tube(b,c,[p,at(p,s*14,-22,8),[s*27,4,p[2]],[s*27,2,p[2]+18]],[9,7,4,2])}}
   else{limb(a,c,pos[a],pos[k],8,5);limb(k,c,pos[k],[s*42,5,90],6,3);many(5,i=>spike(k,ivory,[42*s,5,89],[s*(37+i*3),1,107],1.5))}});
  many(24,i=>{let x=rnd()*29-14,z=rnd()*51-38,r=3+rnd()*6,b=big?'pods':B;
   line(b,ivory,[x,y+8,z],[x,y+26+r,z],2);ball(b,big?0xd3bd42:white,x,y+25+r,z,r,r*.67,r,.25);
   ball(b,bark,x,y+26+1.5*r,z,r*.45,r*.19,r*.45)});break}
 case 'deathrats':
  ball('root',0x65423a,0,7,-5,9,7,16);ball(H,bark,0,7,10,7,6,9);
  tube('root',0x996256,[[0,6,-16],[-6,2,-29],[-17,3,-34],[-13,2,-48]],[1.7,1.2,.8,.02]);
  side(s=>{ball(H,plum,s*6,12,7,4,5,2);eye(H,s*4,8,16,3,flame);
   for(let z of [-12,4])tube('root',bark,[[s*5,6,z],[s*8,1,z],[s*9,1,z+5]],[2,1.3,.5]);
   many(7,i=>line(H,ivory,[s*3,6,18],[s*18,1+i*1.7,19+i],.11));
   spike(H,cream,[s,6,19],[s,2,21],1)});break;
 case 'wranglers':
  tube(B,0x703333,path(24,t=>[14*sin(t*7),198*t,-21*t]),path(24,t=>24+7*sin(t*12)),1,0,22);
  many(11,i=>hoop(B,i%2?iron:ivory,14*sin(i*.67),i*18,-i*2,32,34,5));
  ball(H,ivory,8,217,-20,34,32,36);side(s=>eye(H,8+s*13,224,12,10,cream));mouth(H,8,205,14,20,10,21);break;
 case 'watch':
  ball(H,0xeee1c2,0,160,0,61,60,61,0,40);eye('pupil',0,160,55,36,brass);
  many(86,(i,t)=>{let a=t*tau,x=cos(a),y=sin(a);
   tube(H,wine,[[39*x,160+39*y,46],[54*x,160+54*y,29],[61*x,160+61*y,1],[50*x,160+50*y,-43],[32*x,154+32*y,-94]],[.39,.77,1.33,2,.06]);
   line('pupil',i%3?cream:bark,[19*x,160+19*y,85],[30*x,160+30*y,78],.56)});break;
 case 'screameater':
  mantle(B,0x291e35,154,0,13,84,47,plum,12,45);
  ring(H,0x372a45,0,190,8,37,48,12);ball(H,coal,0,190,8,36,48,23);
  many(25,(i,t)=>{let x=sin(t*tau)*31;
   curl(H,i%2?plum:iron,[x,181+24*cos(t*tau),18],[x*1.5,59+rnd()*83,51],5,1.2,9)});
  mouth(H,0,193,31,16,27,18);break;
 case 'balloons':
  loft(H,0x286eaa,[[1,2,2],[6,5,5],[21,21,20],[37,26,24],[49,21,21],[56,12,12],[59,1,1]],1,.021);
  many(9,i=>curl(H,blue,[0,4,0],[sin(i)*21,-93+rnd()*48,cos(i)*21],1.33,1.5,5));
  side(s=>line(H,ice,[s*9,26,22],[s*12,43,20],1.1,1));break;
 case 'nightstalker':case 'scramby':case 'livingsheds':case 'mangled':{
  let tiny=id==='livingsheds',tall=id==='mangled',dark=id==='nightstalker',k=tiny?.26:tall?1.25:dark?1:.68,y=pos[B][1],c=tiny?gold:tall?bark:soot;
  ball(B,c,0,y,-12*k,25*k,25*k,47*k);
  for(let b of bones.filter(b=>/^(leg|l)\d$/.test(b))){
   let p=pos[b],s=Math.sign(p[0])||1,j=+b.slice(-1)%4,h=(1.5-j)*43*k;
   let knee=[s*(71+9*j)*k,y+(49-j*8)*k,h],foot=[s*(113-j*11)*k,1,h*1.26];
   tube(b,c,[p,knee,mix(knee,foot,.74),foot],[7*k,4*k,2*k,.2]);ball(b,shade(c,1.9),...knee,5*k)
  }
  if(tall){
   tube(B,bark,[[0,127,0],[-13,182,0],[0,239,10]],[26,17,27]);many(23,(i,t)=>{let a=t*tau;
    spike(H,bark,[0,208,7],[sin(a)*61,239+rnd()*57,cos(a)*48],9,6);eye(B,16*sin(a),139+86*t,21,5,cream)});
   mouth(H,0,223,34,19,33,18)
  }else{
   let p=dark?[0,100,33]:pos.head;ball(H,c,...p,21*k,22*k,21*k);
   for(let i=0;i<(dark?8:2);i++)eye(H,(i%2?1:-1)*(7+4*sin(i))*k,p[1]+(9-6*Math.floor(i/2))*k,p[2]+18*k,5*k,dark?red:white);
   mouth(H,0,p[1]-10*k,p[2]+20*k,9*k,10*k,9);
   if(!dark&&!tiny)limb(B,ink,pos.torso,p,10,9)
  }break}

 case 'windows':
  block('root',0x709491,0,150,-7,62,67,2,1);
  ball('root',0xffde8c,29,178,-3,16,16,1,2);
  for(let y of [83,150,217])block('root',bark,0,y,3,66,4,6);
  for(let x of [-61,0,61])block('root',bark,x,150,3,4,70,6);
  many(7,i=>block('root',ivory,0,212-i*4,11,64,1,4));
  ball(H,ink,-12,158,6,12,15,8);eye(H,-12,158,14,5,white);
  tube(H,ink,[[-8,88,1],[-9,126,4],[-12,150,7]],[15,19,7]);
  tube(H,ink,[[-10,138,6],[23,123,36],[27,141,74]],[9,7,4]);digits(H,ink,[27,141,74],1,1.6,3);break;
 case 'mimic':{
  side(s=>{block('root',bark,s*50,110,0,6,112,10);
   many(14,i=>spike('root',ivory,[s*44,8+i*15,3],[s*(13+rnd()*15),i*15,19],3.5,3))});
  block('root',bark,0,220,0,56,6,9);block('root',plum,0,109,-21,46,109,4);
  mouth('root',0,106,-13,41,99,22);
  let door=(x,y,z)=>[-45+.87*x-.49*z,y,.49*x+.87*z];
  many(11,i=>{let x=3+i*7.5;line(H,shade(bark,.93+rnd()*.56),door(x,2,0),door(x,214,0),5.2)});
  for(let y of [5,84,189,210])line(H,brass,door(2,y,5),door(79,y,5),2);
  for(let x of [5,76])line(H,brass,door(x,3,5),door(x,214,5),2);
  eye(H,...door(43,152,7),12,cream);ball(H,gold,...door(72,95,10),6);
  side(s=>curl('root',wine,[s*44,10,0],[s*83,4,67],5,1,12));break}
 case 'mimicTeeth':
  side(s=>{line('root',wine,[0,0,s*72],[0,219,s*72],5);
   many(17,i=>spike('root',ivory,[1,6+i*13,s*71],[5,13*i,s*(33+21*rnd())],4.3,7))});
  line('root',wine,[0,216,-72],[0,216,72],5);many(15,i=>spike('root',pearl,[0,216,i*10-70],[4,181+17*rnd(),i*10-66],4));break;
 case 'dullerArm':
  limb('arm',iron,[0,0,0],[0,0,100],4,3);ball('hand',iron,0,0,105,6,3,9);
  many(5,i=>tube('hand',iron,[[(i-2)*2,0,108],[(i-2)*4,2,119],[(i-2)*4,-5,131-abs(i-2)*4],[(i-2)*3,-9,127-abs(i-2)*4]],[1.6,1.3,.94,.21]));break;
 case 'xeroxes':
  loft(H,ivory,[[14,14,13],[21,19,18],[46,20,19],[54,15,14],[56,2,2]],.52);
  block(H,blue,0,52,0,22,4,19);block(H,ink,0,35,18,17,12,3);mouth(H,0,34,22,14,12,16);
  many(6,i=>{let a=tau*i/6; tube(H,iron,[[0,22,0],[28*sin(a),26,28*cos(a)],[37*sin(a),1,37*cos(a)]],[4,2,.1])});break;
 case 'volts':
  block(H,iron,0,93,0,52,85,33);ring(H,brass,0,123,38,54,54,7);eye(H,0,123,40,28,ice);
  many(14,(i,t)=>line(H,iron,[28*sin(t*tau),123+28*cos(t*tau),45],[51*sin(t*tau),123+51*cos(t*tau),44],3));
  side(s=>{block(H,soot,s*33,16,0,28,16,39);line(H,brass,[s*42,145,0],[s*85,221,0],6);
   many(7,i=>ball(H,ivory,s*(53+4*i),165+i*7,0,14,5,14));
   many(4,i=>fault(H,ice,[s*85,221,0],[s*(52+13*i),103,39],1.3,3));
   wire(H,ink,[s*77,206,0],[s*51,60,0],4,104)});break;
 case 'greenlight':
  // cracks straight in the office wall: no slab of its own, just dark split plaster with green light leaking out
  many(12,i=>{let y=26+i*16,x=sin(i*3)*12;
   fault(B,ink,[x,y,1],[sin((i+1)*3)*12,y+16,1],4,0);
   fault(B,0x57ff83,[x,y,3],[sin((i+1)*3)*12,y+16,3],1.6,3);
   fault(B,ink,[x,y,1],[i%2?56:-56,y-22,1],1.8,0);
   fault(B,0x72f782,[x,y,2.4],[i%2?56:-56,y-22,2.4],.7,2);
   many(3,j=>spike(B,0x6e6a3e,[x+9*rnd()-4,y+6*rnd(),1],[x+14*rnd()-7,y-10*rnd(),3+rnd()*5],1.6))});break;
 case 'elevator':
  block(B,coal,0,110,-12,82,110,10);
  side(s=>{block(B,0x58403c,44*s,108,0,39,106,4);block(B,brass,86*s,112,1,6,112,9);
   many(10,i=>line(B,gold,[s*7,14+i*18,5],[s*80,46+i*18,5],1.4));
   many(14,i=>spike(B,ivory,[s*7,9+i*14,4],[s,5+i*14,7],2))});
  block(B,brass,0,221,0,94,6,8);clock(H,225,11,24);block(B,ink,97,109,0,7,16,5);ball(B,flame,97,115,6,4,4,2,3);break;
 case 'ballexe':
  ball(H,white,0,130,0,33,33,33,0,36);block(H,ink,0,131,27,26,17,9);
  side(s=>{ball(H,ice,s*11,133,36,4,9,2,3);ball(H,iron,s*32,130,0,7,14,14);ring(H,blue,s*32,131,11,6,9,1)});
  line(H,iron,[0,155,0],[9,174,0],1.5);ball(H,ice,9,174,0,4,4,4,3);break;
 case 'chronowisp':
  clock(H,141,9,32);ring(H,gold,0,177,4,7,7,1.6);line(H,gold,[0,115,8],[-12,69,9],1.3);ball(H,brass,-12,68,9,7);
  many(14,(i,t)=>curl(B,ice,[21*sin(t*tau),121,7*cos(t*tau)],[41*sin(t*tau),39+42*rnd(),19*cos(t*tau)],3,1,9,1.4));break;
 case 'tgochi':
  loft(H,0xca5681,[[91,4,4],[95,19,9],[112,29,14],[139,24,13],[154,16,9],[158,1,1]],.77);
  block(H,ink,0,129,13,18,16,3);block(H,0x97c990,0,129,16,16,14,1,.7);
  for(let [x,y] of [[-2,1],[2,1],[0,0],[-1,-2],[0,-2],[1,-2]])block(H,ink,x*4,129+y*4,18,1.9,1.9,1);
  for(let x of [-10,0,10])ball(H,white,x,105,13,3);many(6,i=>ring(H,gold,9+i*5,153+i*4,0,4,5,1));break;
 case 'realitybugs':
  many(63,i=>{let a=i*2.4,r=12+rnd()*25,x=r*sin(a),y=59+rnd()*134,z=r*cos(a),b=y>126?H:B;
   block(b,ink,x,y,z,4,3,2);
   side(s=>{block(b,s>0?ice:flame,x+s*3,y+1,z+2,2,1,1,2);
    many(3,j=>line(b,iron,[x,y,z],[x+s*7,y+j*3-4,z-2],.37))})});break;
 case 'junkhunk':
  block(B,0x453b33,0,52,1,69,25,139);loft(B,0x303638,[[74,69,89,-12],[112,53,59,-26],[117,49,55,-26]],.23);
  block(H,ink,0,55,141,39,19,4);many(19,i=>line(H,iron,[i*4-36,38,146],[i*4-36,72,146],1.35));
  side(s=>{for(let z of [-89,86]){let x=s*65;tube(B,ink,path(40,t=>[x,30+21*sin(t*tau),z+21*cos(t*tau)]),10);
   line(B,iron,[x,30,z],[s*75,30,z],15)}
   eye(H,s*53,60,141,13,s>0?flame:cream);
   line(B,brass,[s*64,77,80],[s*51,116,33],3);
   many(9,i=>spike(H,ivory,[s*(5+i*4),69,148],[s*(4+i*4),48+8*rnd(),152],2))});
  block(B,iron,0,29,144,73,5,6);many(5,i=>tube(B,bark,[[i*9-19,75,94],[i*9-19,99+i*5,94],[i*9-19,105+i*5,81]],[4,4,5]));break;

 case 'goblins':
  ball(H,plum,0,24,0,13,18,12);ball(H,0x835b3a,0,45,5,17,15,14);
  side(s=>{fan(H,bark,[s*11,46,3],s,16,19,.03,1.12,3,-6);eye(H,s*7,48,17,5,cream);
   spike(H,ivory,[s*7,36,18],[s*11,43,21],2);
   limb(H,bark,[s*9,32,0],[s*17,13,10],4,2);digits(H,bark,[s*17,13,10],s,.62,2);
   tube(H,ink,[[s*6,18,0],[s*9,3,0],[s*9,2,9]],[5,4,3])});
  mouth(H,0,39,19,7,5,9);break;
 case 'seer':
  ball(H,teal,0,14,0,4.2,4,4.2,.6);eye(H,0,14,3,2,ice,2);
  many(17,(i,t)=>{let x=sin(t*tau),z=cos(t*tau),c=[ice,0xff85fa,0x767dff][i%3];
   tube(H,c,[[0,18,0],[x*4.2,16,z*4.2],[x*4.5,13,z*4.5],[x*3.4,11,z*3.4]],[.2,.3,.27,.16],1,2);
   curl(H,c,[x*3.4,11,z*3.4],[x*5,rnd()*6,z*5],.22,2,1,2)});break;
 case 'dunks':
  ball('root',0x625343,0,52,-9,31,35,43);ball(H,bark,0,57,28,24,25,23);
  side(s=>{ball(H,0x897054,s*25,56,20,15,22,7);eye(H,s*12,61,46,5,cream);
   spike(H,ivory,[s*11,48,44],[s*19,28,79],4,6);
   for(let z of [-29,12])limb('root',bark,[s*17,47,z],[s*17,6,z],11,8)});
  tube(H,bark,[[0,55,43],[0,46,62],[0,22,73],[0,14,93],[0,23,104]],[11,9,7,5,6],1,0,20);
  many(10,i=>ring(H,iron,0,47-i*3,62+i*2,9-i*.3,8-i*.3,.69));break;
 case 'bulbbugs':
  ball(B,brass,0,92,0,17,16,32);ball(B,0xfed271,0,92,25,19,20,19,1.4);
  side(s=>{let b=s>0?'wingL':'wingR';wing(b,brass,[s*6,97,9],s,55,32,cream);eye(B,s*9,94,39,7,ink);
   many(3,i=>tube(B,iron,[[s*9,92,-i*7],[s*(21+i*6),68,-19+i*17],[s*26,33,12+i*11],[s*35,19,18+i*11]],[3.4,2.1,1.7,.2]));
   tube(B,ink,[[s*3,107,26],[s*14,127,29],[s*24,131,26]],[2,1,.2])});break;
 case 'growth':
  ball(B,wine,0,66,0,52,57,48);mouth(H,0,86,49,30,37,26);
  many(44,(i,t)=>{let x=sin(t*tau),v=cos(t*tau),r=55+64*rnd(),z=20*rnd();
   tube(B,i%2?plum:red,[[x*29,66+v*31,0],[x*54,66+v*54,z],[x*r,66+v*r,z+17],[x*r+12,66+v*r-10,z+26]],[9,6,2,.1]);
   if(i%3===0)eye(B,x*36,66+v*38,41,4+rnd()*5,flame)});break;
 case 'ducks':
  ball(B,ivory,0,15,0,16,13,22);ball(H,white,0,32,11,13,13,13);
  block(H,0xe79628,0,29,25,10,2,9);
  side(s=>{eye(H,s*7,35,21,3,ink);block(B,gold,s*7,2,6,6,2,9);fan(B,white,[s*12,19,6],s,14,11,-1.7,1.41,2,-23)});
  hoop(H,brass,0,39,11,12,12,2);fan(H,red,[0,42,10],1,18,15,1.1,.92,2,-11);break;
 case 'leechadders':{
  let p=path(93,t=>[sin(t*15)*29*(1-t*.68),7+t*t*58,cos(t*15)*29*(1-t*.68)]);
  p.push([0,73,15],[0,75,25]);tube(B,0x37425d,p,path(95,t=>1+9*sin(t*2)),1,0,20);
  many(42,i=>spike(B,i%2?teal:blue,p[i*2+7],at(p[i*2+7],1,13,-5),2.1));
  ball(H,plum,0,75,25,14,14,11);mouth(H,0,75,35,12,12,16);
  side(s=>fan(H,plum,[s*8,75,25],s,14,17,-1,2.4,2));break}
 case 'snatcher':
  tube(B,0x422133,[[0,0,0],[14,26,1],[-9,77,0],[0,137,5],[0,160,6]],[19,7,4,7,12]);
  many(18,(i,t)=>{let a=t*tau,x=cos(a),v=sin(a),r=i%2?54:41;
   tube(H,i%2?red:plum,[[x*15,160+v*15,6],[x*32,160+v*32,5],[x*r,160+v*r,16]],[7,12,.2],.29);
   spike(H,cream,[x*17,160+v*17,23],[x*7,160+v*7,31],2,4)});
  mouth(H,0,160,20,21,22,12);side(s=>many(6,i=>spike(B,wine,[0,21+i*15,0],[s*27,46+i*15,5],6)));break;
 case 'reviooks':
  ball(B,bark,0,57,0,43,42,53);ball(H,0x412827,0,72,53,35,33,35);
  side(s=>{let b=s>0?'armL':'armR';tube(b,bark,[pos[b],[s*56,45,54],[s*48,13,76]],[21,16,11]);digits(b,ink,[s*48,12,76],s,1.4,2);
   limb(B,bark,[s*26,55,-27],[s*27,9,-44],17,13);eye(H,s*13,79,82,7,flame);
   spike(H,ivory,[s*19,61,75],[s*33,30,96],7,6);fan(H,bark,[s*17,75,62],s,37,28,-1.6,2.5,6)});
  mouth(H,0,61,86,14,12,16);break;
 case 'memorywyrm':
  many(14,i=>{let t=i/13;ball(B,i%2?0x936854:0xaa8169,sin(t*6)*17,10+174*t,25*t,55-8*t,18,47)});
  ball(H,wine,0,190,35,52,50,38);
  for(let j=0;j<4;j++){let r=48-j*11,z=64+j*4;ring(H,j===0?ivory:wine,0,190,z,r,r,5);
   many(33,(i,t)=>{let a=tau*t+j,x=sin(a),v=cos(a);
    spike(H,ivory,[r*x,190+r*v,z],[(r-14)*x,190+(r-14)*v,z+9],3,2)})}break;
 case 'xmastree':
  line(B,bark,[0,0,0],[0,184,0],9);
  many(9,i=>{let y=36+i*17,r=64-i*6;
   mantle(B,i%2?0x17432d:0x286342,y+35,0,4,35,r,teal,12,12,.96);
   many(15,(j,t)=>ball(B,[red,gold,ice][j%3],r*sin(t*tau),y-2,r*cos(t*tau),2,3,2,2))});
  eye(H,0,144,25,11,red);many(5,(i,t)=>spike(H,gold,[0,204,0],[18*sin(t*tau),204+18*cos(t*tau),0],5,0,2));break;
 case 'snail':
  ball(B,0xb68a2c,0,6,0,12,6,24);ball(B,brass,0,18,-6,14,15,15);
  side(s=>{tube(B,cream,path(70,t=>[s*13,18+13*t*sin(t*14),-6+13*t*cos(t*14)]),1.5);
   line(H,gold,[s*3,13,18],[s*8,31,24],1.2);eye(H,s*8,31,24,3,cream)});
  ball(H,gold,0,12,19,10,9,9);mouth(H,0,10,27,4,2,5);break;
 case 'bonethief':
  loft(B,0x987850,[[2,31,25],[22,69,47],[89,65,50],[131,41,32],[149,32,27]],1,.08);
  ball(H,coal,0,149,27,36,38,18);ring(H,ivory,0,149,31,37,39,7);
  many(7,(i,t)=>eye(H,20*sin(t*tau),149+21*cos(t*tau),44,4,cream));
  side(s=>{tube(B,ivory,[[s*49,119,0],[s*94,88,5],[s*83,49,59]],[13,9,6]);digits(B,ivory,[s*83,49,59],s,2,2);
   spike(H,ivory,[s*24,176,31],[s*41,212,5],8,9);
   many(12,i=>line(B,ivory,[s*8,29+i*7,49],[s*52,49+i*7,34],2.1))});break;
 case 'centipede':
  many(16,i=>{let t=i/15,z=t*134-87,y=15+54*pow(t,4);ball(B,i%2?ink:plum,0,y,z,16,15,13);
   side(s=>{let b=s>0?'armL':'armR';tube(b,soot,[[s*9,y,z],[s*33,y+12,z-7],[s*48,y-11,z-19],[s*45,max(1,y-22),z-16]],[3.5,2,1,.1])})});
  ball(H,ivory,0,73,50,19,21,13);side(s=>{eye(H,s*7,78,62,4,ink);curl(H,bark,[s*11,89,49],[s*44,108,20],1.6,.5,6)});
  mouth(H,0,68,62,9,5,10);break;
 case 'cuddlemare':
  ball(B,0x8698a7,0,63,0,42,41,31);
  for(let [x,y,z,c,r] of [[0,114,10,ivory,26],[26,69,22,iron,15],[-21,83,23,0xc47a77,17]]){
   let b=x?B:H;ball(b,c,x,y,z,r,r,r);
   side(s=>{ball(b,c,x+s*r*.79,y+r*.8,z,r*.41);eye(b,x+s*r*.39,y+r*.14,z+r*.87,r*.19,ink)});
   mouth(b,x,y-r*.39,z+r*.92,r*.52,r*.28,9)}
  side(s=>{let b=s>0?'armL':'armR';limb(b,s>0?blue:ivory,pos[b],[s*56,21,8],15,9);digits(b,ink,[s*56,21,8],s,1,3)});break;
 case 'frostboars':
  ball(B,0xa3b9bf,0,46,-3,39,36,54);ball(H,white,0,48,42,31,30,32);
  side(s=>{for(let z of [-28,23])limb(B,iron,[s*23,46,z],[s*27,6,z],11,7);
   eye(H,s*15,56,67,6,flame);tube(H,ivory,[[s*14,35,64],[s*31,32,74],[s*44,51,78],[s*42,76,74]],[7,6,4,.1]);
   many(32,i=>spike(B,i%2?cold:white,[s*11,65,i*2-35],[s*(21+rnd()*22),94-rnd()*39,i*2-54],7))});
  ball(H,iron,0,42,73,15,11,10);side(s=>ball(H,ink,6*s,42,82,3,4,2));break;

 default:throw Error("Missing character "+id)
 }
 warp=null;
 // Grow fur, frayed threads and spines directly from the new surface.
 const nap={
   hound:[0x37282a,420,12,1],deathrats:[bark,340,2,.35],frostboars:[white,620,11,1.65],
   reviooks:[0x694533,620,9,1.18],cuddlemare:[ivory,620,3,.59],scarecrows:[brass,160,7,.77],
   crawlers:[bark,160,5,.61],nightstalker:[iron,140,5,.61],bursters:[0x837753,210,5,1.1],
   wretches:[0x613639,130,3,.55],mangled:[bark,250,9,1.11],snatcher:[red,130,4,.54],
   wraiths:[cold,160,11,.53],dullers:[iron,170,5,.46],goblins:[bark,190,4,.72]
 }[id];
 if(nap){
  const [c,count,len,r]=nap,limit=extra.position.length/3;
  many(count,()=>{
   let i=Math.floor(rnd()*limit),j=i*3,b=bones[extra.skinIndex[4*i]];
   let p=extra.position.slice(j,j+3).map(x=>x*100),n=extra.normal.slice(j,j+3).map(x=>x/127);
   if((b===H&&p[2]>pos[H][2]+3)||extra.aEm[j]>0||p[1]<len)return;
   let l=len*(.45+.66*rnd());
   spike(b,shade(c,.51+.71*rnd()),p,at(p,l*n[0]*.6,l*(n[1]*.49-.76),l*n[2]*.52),r,l*.05,0,.4)
  })
 }

 // Bake crease wear and fine mottling into bind-space colours. No per-frame work.
 for(let i=0;i<extra.position.length;i+=3){
  if(extra.aEm[i]+extra.aEm[i+1]+extra.aEm[i+2]>8)continue;
  let x=extra.position[i]*100,y=extra.position[i+1]*100,z=extra.position[i+2]*100;
  let grain=sin(y*2.8+sin(x*.6)+z*.2)*.055+sin(x*.38+sin(z*.52)+y*.29)*.082;
  let value=.97+grain+.16*extra.normal[i+1]/127+.12*(rnd()-.5);
  for(let j=i;j<i+3;j++)extra.color[j]=min(255,extra.color[j]*value)
 }
 // Pigment variation follows the rest surface and never swims when the rig bends.
 const hard=/tvheads|windows|junkhunk|elevator|mimic|tgochi|volts/.test(id);
 const clean=/smiler|greenlight|ballexe|mother|chronowisp|realitybugs|animations/.test(id);
 if(!clean)for(let i=0;i<P.length;i+=3){
  if(a.aEm[i]+a.aEm[i+1]+a.aEm[i+2]>8)continue;
  let x=P[i]*100,y=P[i+1]*100,z=P[i+2]*100;
  let m=sin(x*.37+sin(z*.27)*2)*sin(y*.35-z*.21)+.45*sin(y*1.65+x*.74+sin(z));
  let f=.97+.12*m+.09*N[i+1]/127+(rnd()-.5)*.065;
  if(hard&&m<-.78){f*=.72;C[i]=min(255,C[i]+36)}
  for(let j=i;j<i+3;j++)C[j]=min(255,C[j]*f)
 }
 if(!idx.length)throw Error('Empty detail pass '+id);
 for(let name in extra){let arr=a[name],out=new arr.constructor(arr.length+extra[name].length);out.set(arr);out.set(extra[name],arr.length);a[name]=out}
 let ix=new Uint32Array(d.index.length+idx.length);ix.set(d.index);ix.set(idx,d.index.length);d.index=ix;return true
}
})();

// A face target is not necessarily a head pivot. Small flyers and furniture in
// particular were being scaled past the near plane by the common scare camera.
(function tuneScares(){
 if(typeof G==='undefined'||typeof G.kill!=='function')return;
 // [subject centre Y, front Z, shot scale] in unscaled model units.
 const shots={
  partyhost:[1.97,.39,.99],skinstealer:[2.18,.45,1.16],hound:[.76,.79,1.16],
  smiler:[2.17,.21,1.15],miniMoth:[.016,.096,3.02],deathmoths:[.035,.22,1.34],clump:[.78,.57,.72],
  dullers:[2.45,.30,1.26],jerry:[.075,.34,1.68],facelings:[1.64,.14,1.42],
  wallchild:[1.55,.15,1.39],bursters:[.36,.51,1.56],crawlers:[.39,.68,1.05],
  wretches:[1.56,.4,1.36],windows:[1.49,.49,.48],gentleman:[1.68,.27,1.16],
  deathrats:[.073,.204,3.05],camocrawlers:[1.61,.23,1.41],animations:[1.34,.19,1.06],
  dollface:[.81,.12,1.29],husks:[2.16,.21,1.04],wranglers:[2.24,.34,.54],
  watch:[1.60,.9,.56],screameater:[1.98,.41,.81],balloons:[.31,.21,.83],
  housekeeper:[1.64,.27,1.55],tvheads:[1.74,.2,1.08],mimic:[1.48,.43,.51],
  nightstalker:[1.06,.87,1.21],leggers:[2.10,.40,1.37],wraiths:[1.74,.28,1.19],
  xeroxes:[.33,.2,1.04],partypooper:[1.69,.15,1.12],gamemaster:[1.62,.15,1.37],
  stalkers:[1.66,.155,1.28],goblins:[.43,.18,1.63],shocker:[1.66,.145,1.31],
  seer:[.12,.05,3.9],volts:[1.24,.64,.49],drowners:[1.85,.24,1.18],
  tagalongs:[1.61,.21,1.19],dunks:[.5,.74,1.13],bulbbugs:[.92,.43,1.5],
  pirateclark:[2.33,.31,.99],marykline:[1.54,.15,1.36],hazmat:[2.83,.51,.93],
  cameraman:[1.23,.45,1.12],hazmatheadless:[1.14,.94,1.1],furniturecrab:[.39,.28,1.02],
  greenlight:[1.46,.21,.48],growth:[.84,.97,.46],redhead:[1.56,.15,1.33],
  transporter:[1.89,.26,1.22],anna:[1.50,.13,1.43],ducks:[.32,.32,1.76],
  spokeslady:[1.57,.15,1.28],chupavidas:[1.84,.17,1.12],leechadders:[.79,.35,1.64],
  scramby:[.79,.42,1.43],elevator:[1.71,.14,.37],headlesshunter:[1.56,.145,1.05],
  dentists:[1.56,.33,1.23],ballexe:[1.32,.34,.67],snatcher:[1.62,.25,.56],
  mib:[1.72,.15,1.27],reviooks:[.81,.91,.74],mother:[1.74,.16,.97],king:[1.95,.235,1],
  memorywyrm:[1.91,.84,.57],livingsheds:[.23,.25,1.49],numbed:[1.60,.35,1.29],
  xmastree:[1.04,.66,.35],mangled:[2.20,.61,.70],puzzlemaker:[1.35,.16,1.26],
  chronowisp:[1.39,.21,.70],snail:[.18,.29,1.47],realitybugs:[1.27,.35,.59],
  tgochi:[1.26,.12,.81],bonethief:[1.74,.55,.69],scarecrows:[1.80,.22,1.2],
  centipede:[.76,.65,1.33],bellhopper:[1.56,.17,1.29],cuddlemare:[1.13,.29,.88],
  frostboars:[.48,.82,.87],junkhunk:[.63,1.53,.49]
 };
 const kill=G.kill;
 G.kill=function(e){
  const prev=G.js, result=kill.apply(this,arguments),j=G.js;
  if(!j||prev===j||G.state!=='dying')return result;
  const id=e.def.id,s=shots[id];
  if(!s||j.m?.userData?.id!==id)return result;
  const [height,depth,scale]=s;
  j.s=scale;j.focus=height*scale+.023;j.hz=depth*scale;
  // A player looking down at the floor should still see the impact.
  j.pitch=Math.max(-.04,Math.min(.04,j.pitch));
  return result;
 };
})();
