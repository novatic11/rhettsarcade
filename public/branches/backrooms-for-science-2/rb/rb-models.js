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
    S.faceAt = hc; S.faceK = k;
    return S.build(key);
  };

  // FURNITURE CRAB · one of the office's purple side tables, and nothing more: a top, an apron with a drawer, four turned
  // legs. The legs bend at a hidden joint halfway down and walk it across the floor.
  B.furniturecrab = (key) => {
    const S = new Sculpt({ mat: { r: 0.5 }, smooth: 0.2 }); const wood = 0x5a2a6a, dark = shade(wood, 0.7), R = rng(44);
    S.bone('torso', 'root', 0, 0.56, 0);
    S.set({ b: 'torso', c: wood, k: 0.004, r: 0.42, mt: 'leather' });
    // the top: a slab with a rounded edge and a moulded lip, grain running across it
    S.box(V(0, 0.6, 0), [0.3, 0.018, 0.24], { round: 0.012 });
    S.box(V(0, 0.578, 0), [0.29, 0.008, 0.23], { round: 0.006, c: shade(wood, 0.9) });
    for (let i = 0; i < 14; i++) { const z = -0.22 + i * 0.033 + (R() - 0.5) * 0.01; S.paint(shade(wood, 0.82 + R() * 0.1), 'box', [V(0, 0.618, z), [0.29, 0.002, 0.003 + R() * 0.003]]); }
    // the apron, with a drawer in the front: a recessed seam all round, a brass knob
    S.box(V(0, 0.51, 0), [0.25, 0.06, 0.19], { round: 0.008, c: shade(wood, 0.92) });
    S.box(V(0, 0.51, 0.19), [0.17, 0.042, 0.006], { sub: true, c: 0x1a0a1a, round: 0.003 });
    S.box(V(0, 0.51, 0.188), [0.165, 0.038, 0.006], { c: shade(wood, 1.05), round: 0.004 });
    S.sph(V(0, 0.51, 0.205), 0.013, { c: 0xc8a048, r: 0.2, mt: 'metal', late: true }); S.cap(V(0, 0.51, 0.19), V(0, 0.51, 0.2), 0.005, 0.005, { c: 0xa08038, r: 0.2, mt: 'metal' });
    // four turned legs, each its own two bones: thigh (to a joint hidden in a turned collar) and shin, ending in a small foot
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => {
      const top = V(sx * 0.22, 0.47, sz * 0.16), knee = V(sx * 0.235, 0.25, sz * 0.175), foot = V(sx * 0.25, 0.0, sz * 0.19);
      const up = 'leg' + i, lo = 'shin' + i; S.bone(up, 'torso', top); S.bone(lo, up, knee);
      S.box(top.clone().add(V(0, 0.01, 0)), [0.026, 0.035, 0.026], { b: up, round: 0.004 }); // square block under the apron
      S.cap(top, knee, 0.02, 0.017, { b: up, k: 0.006 });
      [0.3, 0.6].forEach((t) => S.ell(lerpV(top, knee, t), [0.024, 0.009, 0.024], { b: up, k: 0.006 })); // turned beads
      S.ell(knee, [0.027, 0.018, 0.027], { b: lo, k: 0.005, c: shade(wood, 0.95) }); // collar over the joint
      groove(S, [knee.clone().add(V(-0.028, 0, 0)), knee.clone().add(V(0.028, 0, 0))], 0.002, { b: lo, c: dark });
      S.cap(knee, foot.clone().add(V(0, 0.03, 0)), 0.017, 0.011, { b: lo, k: 0.006 });
      S.ell(lerpV(knee, foot, 0.4), [0.02, 0.008, 0.02], { b: lo, k: 0.006 });
      S.ell(foot.clone().add(V(0, 0.018, 0)), [0.016, 0.018, 0.016], { b: lo, k: 0.004, c: shade(wood, 0.85) });
    });
    // scuffs and worn edges
    for (let i = 0; i < 18; i++) S.paint(shade(wood, 1.25), 'sph', [V((R() - 0.5) * 0.6, 0.6 + (R() < 0.5 ? 0.018 : -0.018), (R() < 0.5 ? -1 : 1) * 0.24), 0.008 + R() * 0.01]);
    S.faceAt = V(0, 0.55, 0.2); S.faceK = 0.7;
    const g = S.build(key); const Bn = S.B;
    // the walk: diagonal pairs step together; each leg swings from the apron and folds at its joint
    g.userData.anim = (t, k2 = 1) => { for (let i = 0; i < 4; i++) { const ph = t * 8 + (i === 0 || i === 3 ? 0 : Math.PI), u = Bn['leg' + i], l = Bn['shin' + i]; if (u) { u.rotation.x = Math.sin(ph) * 0.35 * k2; u.rotation.z = (i % 2 ? -1 : 1) * 0.05 * k2; } if (l) l.rotation.x = -Math.max(0, Math.cos(ph)) * 0.55 * k2; } const b = Bn.torso; if (b) { b.position.y = Math.abs(Math.sin(t * 8)) * 0.015 * k2; b.rotation.z = Math.sin(t * 8) * 0.03 * k2; } };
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
