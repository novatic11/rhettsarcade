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
  // Prevent coincident sleeves, coat hems and opposite feet of the same colour
  // from becoming a single rubber sheet. Keep each limb continuous at the elbow/knee.
  if(id!=='hound')for(const op of this.ops){
   if(op.mode!=='add'||op.part!=null)continue;
   const limb=/^(arm2?|fore|leg|shin|hand)(L|R)$/.exec(op.b);
   if(limb)op.part=(/^(leg|shin)$/.test(limb[1])?'leg':limb[1]==='arm2'?'arm2':'arm')+limb[2]+':'+op.c;
  }
  const model=base.call(this,next,...args),geo=model.userData.unified.geometry;
  const names=new Map(Object.entries(this.B).map(([n,b])=>[b,n]));
  const bones=this.list.map(b=>names.get(b)),pos=Object.fromEntries(bones.map((n,i)=>[n,this.list[i].userData.w.toArray()]));
  const attr=Object.fromEntries(Object.entries(geo.attributes).map(([n,v])=>[n,v.array]));
  const data={id,bones,pos,attr,index:geo.index.array};
  if(finishCreature(data,THREE)){
   for(const [n,arr] of Object.entries(attr)){
    const orig=geo.attributes[n];
    geo.setAttribute(n,new THREE.BufferAttribute(arr,orig.itemSize,orig.normalized));
   }
   geo.setIndex(new THREE.BufferAttribute(data.index,1));
   geo.computeBoundingBox();geo.computeBoundingSphere();
  }
  return model;
 };
 proto.build.playtestArt=stamp;
// Playtest character art. Centimetres in the rig's rest space, +Z toward the camera.
// Keep the sculpt as the moving core. Bind all new geometry into its existing draw call.
function finishCreature(d,T) {
 const {id,bones,attr:a}=d, P=a.position,N=a.normal,C=a.color,J=a.skinIndex,W=a.skinWeight;
 const rnd=(()=>{let n=531;for(const c of id)n=Math.imul(n^c.charCodeAt(0),16777619);return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)})();
 const {sin,cos,PI,abs,max,min,pow,sqrt}=Math,tau=PI*2, V=(...xyz)=>new T.Vector3(...xyz);
 const H=bones.includes('head')?'head':bones.includes('body')?'body':bones.includes('core')?'core':'torso',B=bones.includes('torso')?'torso':H;
 const ink=0x16131b,iron=0x514e51,pearl=0xffe5ae,ivory=0xe1c599,gold=0xc18a39,red=0x9c3026,wine=0x481720,cold=0x99d8dc,blue=0x255c72,bark=0x4f352a,white=0xf5f1db;
 const extra={position:[],normal:[],color:[],skinIndex:[],skinWeight:[],aEm:[],aMat:[]},idx=[],side=f=>[-1,1].forEach(f),many=(n,f)=>{for(let i=0;i<n;i++)f(i,i/n)},path=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
 let joint=0,tint=0,light=0;
 function begin(b,c,e){joint=bones.indexOf(b);if(joint<0)throw Error(id+' missing '+b);tint=c;light=e||0;return (P.length+extra.position.length)/3}
 function pt(p,n,f=1){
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
  ball(b,ink,x,y,z,r*1.28,r*1.18,r*.69);ball(b,c,x,y,z+r*.46,r*.88,r*.89,r*.49,e);
  ball(b,ink,x,y,z+r*.9,r*.28,r*.58,r*.11);ball(b,white,x-r*.35,y+r*.38,z+r*.91,r*.15,r*.15,r*.11,2,7)
 }
 function mouth(b,x,y,z,w,h,n=13,c=wine){
  ball(b,0x100a12,x,y,z,w,h,w*.22,0,22);
  ring(b,c,x,y,z,w,h,w*.086);
  side(s=>many(n,(i,t)=>{let u=(t+.5/n)*1.88-.94,k=sqrt(1-u*u),a=y+s*h*k;
   spike(b,i%3?ivory:pearl,[x+w*u,a,z+.04*w],[x+w*u*.9,a-s*h*k*(.35+rnd()*.66),z+w*.27],w*.84/n,w*.09)
  }))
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
 // Give garments room to move over the original fused volumes. Retain the
 // original weights and keep clear of the wrists, ankles and separate props.
 const lining={
   mother:[112,96,25,47,0],spokeslady:[98,76,17,35,0],anna:[90,69,18,35,0],
   dollface:[51,30,11,24,0],redhead:[94,37,16,24,0],housekeeper:[101,86,18,36,0],
   wraiths:[155,72,14,33,6],chupavidas:[116,76,20,34,0],drowners:[111,34,19,23,1]
 }[id];
 if(lining){
  const [top,len,start,end,z0]=lining;
  for(let j=0;j<P.length;j+=3){
   let t=(top-P[j+1]*100)/len;if(t<0||t>1)continue;
   let b=bones[J[j/3*4]];if(!/^(hips|torso|legL|legR|root)$/.test(b))continue;
   let x=P[j]*100,z=P[j+2]*100-z0,r=Math.hypot(x,z/.65);
   let limit=(start+(end-start)*pow(t,.67))*.82;
   if(r>limit){P[j]*=limit/r;P[j+2]=(z0+z*limit/r)*.01}
  }
 }
 switch(id){
 case 'partyhost':
  // A carnival ringmaster. Loose foil streamers trail the raised balloon.
  ruff(B,177,2,29,0x951f60,gold);mantle('hips',0x471435,128,0,17,34,25,gold,10,7);
  many(7,(i,t)=>spike(H,gold,[10*cos(t*tau),208,4+10*sin(t*tau)],[15*cos(t*tau),222+4*(i%2),4+15*sin(t*tau)],4));
  ring(H,red,0,209,4,12,0,1.4,0,12);studs(B,gold,[0,168,16],[0,133,13],5,1.3);
  side(s=>{ball(B,0x601852,s*20,161,2,8,6,8);tube(B,gold,[[s*19,163,7],[s*9,150,16],[0,139,16]],.62)});
  {let p=[46,235,17];side(s=>curl('balloon',s>0?gold:0xc26e9b,p,[p[0]+s*9,p[1]-45,p[2]],1,2,4))}
  break;
 case 'skinstealer':
  // Keep Second Shift's mask. Pull the loose side into a second, irregular seam.
  side(s=>{many(7,(i,t)=>{let x=s*(10+4*t),y=221-15*t,z=36-5*t;
    spike(H,i%2?0xb18757:0x7c5037,[x*.76,y+1,z-5],[x,y-4,z+1],1.25,1)});
   for(let i=0;i<4;i++)curl(H,0x231714,[s*11,228,23],[s*(13+i),195-i*3,29+i],.67,.45,1.5)});
  braid(B,bark,[-20,189,17],[-4,158,25],1);studs(B,ivory,[-17,183,21],[-5,159,26],9,.57);
  fur(0x382b25,60,7,.66,(x,y,z,b)=>b==='head'&&x<-8&&y>224);break;
 case 'hound':
  fur(0x21181a,370,22,1.2,(x,y,z,b)=>b==='head'&&y>63&&(abs(x)>7||z<57));
  side(s=>{fan(H,0x382327,[s*10,96,55],s,10,23,-1.48,.86,2,7);
   many(6,(i,t)=>curl(H,i%2?0x2f1b1a:ink,[s*(5+i),98,65],[s*(11+12*t),27+12*t,73-13*t],1.15,.45,3));
   eye(H,s*5.7,88,76,1.68,pearl,2.6);
   many(6,(i,t)=>spike('body',0xb89d7e,[s*7,81,26-58*t],[s*(14+3*t),100-10*t,16-65*t],2.6,-4))});
  mouth(H,0,79,76,7,6,11);break;
 case 'smiler':
  // Preserve its absence of a body. Shape the negative space and break the symmetry of the fangs.
  for(let j=0;j<P.length;j+=3){
   let x=P[j]*100,y=P[j+1]*100;
   if(y<218){P[j+1]+=(.036*pow(abs(x)/24,3)+.004*sin(x*2.3))*(1+.2*sin(x));P[j]*=1.06}
   else {P[j+1]+=.0012*(abs(x)-12);P[j]+=.003*sin(y)}
  }
  side(s=>{many(4,(i,t)=>{let x=s*(15+i*2.45);spike(H,white,[x,213+4*t,17-t*4],[x*.82,204+8*t,19-t*4],.92,1,2.8)});
   tube(H,0xbad4d9,[[s*16,223,14],[s*20,226,12],[s*22,229,9]],[.75,.44,.04],1,.95);
   many(5,(i,t)=>curl(H,0x7896a2,[s*(24+t),217+t,11],[s*(29+6*t),218+13*t,6],.42,.58,1,.38))});break;
 case 'deathmoths':case 'miniMoth':case 'jerry':{
  const bird=id==='jerry',k=bird?1.13:id==='miniMoth'?.435:1;
  for(let j=0;j<P.length;j+=3)if(/^wing/.test(bones[J[j/3*4]])){
   let u=min(1,max(0,(abs(P[j])*100/k-4)/45));P[j+1]+=k*.135*u*u
  }
  side(s=>{let b=s>0?'wingL':'wingR';
   // Cambered vanes with overlapping primary feathers or a scalloped, veined membrane.
   let p=(u,v)=>[s*k*(4+45*u-5*v*u),k*(3+14*u*u-21*v*sqrt(u)+3*sin(PI*u)),k*(3-19*v-5*u)];
   many(25,(i,t)=>{let u=.05+.95*t,root=p(u,0),tip=p(u,1+.31*sin(PI*u)+(bird?.15:.07)*sin(i*2));
    let c=bird?(i<12?0x178dc5:0x183b88):(i%3===0?0x926037:0x62422c);
    spike(b,c,root,tip,k*(bird?2.5:2.15),2*k,0,.46);
    if(i%3===0)line(b,bird?cold:ivory,root,tip,.24*k)
   });
   tube(b,bird?0x3ec7fc:gold,path(16,t=>p(t,0)),1.08*k);
   if(!bird){let [x,y,z]=p(.66,.44);ball(b,ink,x,y,z+5*k,6*k,5*k,k);ring(b,gold,x,y,z+6*k,5*k,4*k,.77*k);ball(b,pearl,x,y,z+7*k,1.7*k,1.7*k,k,.58);
    curl('body',ivory,[s*2*k,4*k,10*k],[s*21*k,25*k,13*k],.69*k,.67,3*k)}
   else fan(H,0x139ce2,[s*2,14,17],s,8,12,1.1,1.48,1.6,-11)
  });if(bird)fur(0x216bbb,85,5,.9,(x,y,z,b)=>b==='body');else fur(0x8b633f,58,5*k,k,(x,y,z,b)=>b==='body');break}
 case 'clump':
  // Fused arms with independent knuckles and curled fingers.
  many(9,(i,t)=>{let u=t*tau,x=cos(u),y=sin(u),q=[x*53,75+y*50,26+7*sin(i)];
   tube(H,0xc08a69,[[x*22,75+y*25,12],[x*46-y*12,75+y*38+x*14,18],q],[7,4.5,3.8]);
   ball(H,0xcb9274,...q,5,6,4);many(5,(j,v)=>{let a=u+(v-.4)*1.65;curl(H,0xd9a585,q,[q[0]+cos(a)*12,q[1]+sin(a)*12,q[2]+9],1.36,.4,2)})});
  scatter(40,(x,y,z)=>z>20,(b,x,y,z)=>ball(b,0x9f5845,x,y,z,1.8,1.7,1.6));break;
 case 'dullers':
  side(s=>{many(8,(i,t)=>tube(B,0x544c4a,[[0,194-5*i,11],[s*13,199-5*i,9],[s*17,206-5*i,-2],[s*7,201-5*i,-10]],[1,1.5,1.18,.4]));
   curl(H,0x3c3239,[s*4,241,21],[s*9,193,20],1.4,.5,3);
   fan(B,0x342b31,[s*15,207,7],s,6,17,.43,1.08,1.5,-6)});
  many(6,(i,t)=>tube(H,0x65585a,[[i-3,257,23],[i-4,246,30],[i-3,232,26]],[.18,.53,.14]));break;
 case 'facelings':
  // Ruined office uniform and a face with the skin drawn into an empty central crease.
  side(s=>{let b=s>0?'armL':'armR';ring(b,0x35465c,s*19,126,0,5.3,0,1.2,0,5.1)});
  lapels(152,11,12,0x9b9786,0xd7cfb8);
  side(s=>{line(B,0x392923,[s*12,154,7],[s*11,99,11],1.43);studs(B,gold,[s*12,146,10],[s*11,134,12],3,.6);
   many(5,(i,t)=>tube(H,0xc69879,[[s*8,161+10*t,7],[s*6,163+6*t,12],[s*1.6,164+2*t,14.2]],[.32,.64,.12]))});
  braid(B,iron,[6,145,12],[12,130,13],.42);ball(B,ink,11,128,13,3.6,5,.62);ball(B,ivory,11,128,13.6,3,4.3,.45);line(B,blue,[8.3,130,14],[13.6,130,14],.5);break;
 case 'wallchild':
  // Flakes of the wallpaper still stuck to one shoulder.
  scatter(55,(x,y,z,b)=>x>5&&y>122&&y<151&&z>0&&b!=='head',(b,x,y,z)=>spike(b,rnd()<.6?0xd5bd77:0x80663a,[x,y,z],[x+rnd()*10,y-4-13*rnd(),z+4],2.2,1,0,.18));
  many(6,(i,t)=>curl(B,0xa69151,[13,144,8],[22+i,92+25*t,7],.52,.82,4));
  fault(H,0x613434,[6,162,9],[1,151,12],.45,0);fur(ink,44,5,.58,(x,y,z,b)=>b==='head'&&y>163);break;
 case 'bursters':
  scatter(46,(x,y,z,b,n,m)=>m>.24&&y>55,(b,x,y,z,n,m,k)=>{let r=1.6+rnd()*2.2;ball(b,0x929031,x,y,z,r,r*1.4,r);ball(b,0xeadd79,x+n*r,y+m*r,z+k*r,r*.47,r*.47,r*.47,.4,7)});
  side(s=>{fan('body',0x796335,[s*11,58,15],s,10,23,.1,1.37,2.5,-18);curl(H,0xad9046,[s*5,33,45],[s*13,12,53],1.33,1,2)});
  mouth(H,0,32,48,6,4,10);break;
 case 'crawlers':
  scatter(32,(x,y,z,b,n,m)=>m>.12&&y>22&&b!=='head',(b,x,y,z,n,m,k)=>{
   let r=1.5+3*rnd(),p=[x+n*r,y+r,z+k*r];line(b,ivory,[x,y,z],p,.9);ball(b,0xc8bea2,...p,r,.5*r,r);ball(b,white,p[0],p[1]+.72,p[2],.89*r,.52*r,.89*r)});
  fur(0xe1d5ba,100,4,.48,(x,y,z)=>y>30&&z<25);side(s=>{eye(H,s*5,43,51,2.4,red,1.1);fan(H,ivory,[s*8,49,39],s,6,10,.12,1.34,1.8)});break;
 case 'wretches':
  mantle('hips',0x594134,91,1,15,23,17,0x322628,10,23);
  many(5,(i,t)=>tube(B,0x4f3529,[[15,139-5*t,19],[6,128-6*t,31],[-13,120-9*t,22]],[1.4,1.7,1.1],.39));
  side(s=>many(6,(i,t)=>curl(H,i%2?ink:0x572825,[s*(2+5*t),152,39],[s*(4+7*t),118+19*t,39],.9,.7,2)));
  fur(0x3f261d,60,17,.7,(x,y,z,b)=>b==='head'&&y>157&&x>1);break;
 case 'windows':
  // Venetian blind slats, winding cord and broken pane.
  many(6,(i,t)=>line('root',0x716457,[-62,213-6*i,9],[62,213-4*i,9],1.98));
  side(s=>{line('root',ivory,[s*48,216,11],[s*48,175,11],.37);many(8,(i,t)=>{let q=t*tau;fault('root',0xadc5cb,[s*40,124,9],[s*40+20*cos(q),124+26*sin(q),9],.29,0)})});
  braid('root',gold,[54,204,11],[54,110,11],.42);ball('root',bark,54,108,11,1.8,4,1.8);break;
 case 'gentleman':
  lapels(154,15,15,0x241826,gold);ruff(B,164,3,20,0x542331,ivory);
  ring(H,gold,5,178,27,4,4,.57);braid(H,gold,[9,178,27],[12,151,20],.57);
  for(let i=0;i<3;i++)plume(H,i===1?0xa63336:0x333543,-6,183-i,3,-1,24-4*i);
  side(s=>tube(B,ivory,[[0,149,17],[s*7,153,18],[s*8,146,17],[0,149,17]],[1,2.4,2,1],.45));break;
 case 'deathrats':
  fur(0x654530,210,2,.29,(x,y,z)=>z<12&&y>2);
  side(s=>{many(8,(i,t)=>tube(H,i%2?ivory:bark,[[s*1.2,6,19],[s*4,6+t,21],[s*(7+2*t),4+t*6,22]],[.092,.068,.012]));
   ring(H,0x94554b,s*3.4,10.6,11,1.55,1.87,.29);eye(H,s*2,8.6,18,1,0xac2620,.62)});
  many(6,(i,t)=>spike('root',bark,[0,7,7-15*t],[0,11+2*t,3-15*t],1.2,0,0,.3));break;
 case 'camocrawlers':
  side(s=>{fan(B,0x584e3b,[s*12,143,5],s,9,20,-.5,1.58,3,-4);
   spike(H,0x937550,[s*7,158,16],[s*3,145,26],2.4,4);eye(H,s*4.5,164,20,3.7,0xc1bdae,.18)});
  scatter(120,(x,y,z,b)=>y>24&&y<151&&z>1,(b,x,y,z,n,m,k)=>spike(b,rnd()<.5?0x756953:0x463b2a,[x,y,z],[x+2*n,y-6,z+2*k],2.6,.55,0,.32));break;
 case 'animations':
  // Inked cartoon gloves, a wind-up key and a broad ringmaster bow.
  side(s=>{tube(B,red,[[0,113,10],[s*11,119,11],[s*12,108,10],[0,113,10]],[1.5,3.1,3,1.6],.6);
   let b=s>0?'foreL':'foreR';ball(b,white,s*28,45,2,5,6,5);many(3,i=>line(b,ink,[s*(26+i*2),45,7],[s*(25+i*2),49,6],.31));
   ring(B,gold,22,93+s*5,-3,7,5,1.52)});
  line(B,gold,[4,93,-3],[19,93,-3],1.6);ball(B,pearl,0,113,13,3.1);studs(B,ivory,[0,103,10],[0,84,10],3,1.7);break;
 case 'dollface':
  mantle('hips',0x435d96,51,0,11,28,24,ivory,14,2);ruff(B,70,1,11,0xe2c6ab,red);
  side(s=>{many(10,(i,t)=>curl(H,i%2?0x8f4625:0xc17338,[s*8,86,0],[s*(11+6*t),64+4*sin(i),1+4*t],.92,1.8,1.9));
   ball(H,red,s*11,84,2,3,2,2);ring(H,bark,s*4,82,10,2.5,2.4,.47);side(q=>line(H,ivory,[s*4-1.3,82+q,11.3],[s*4+1.3,82-q,11.3],.23))});
  studs(B,red,[0,64,7],[0,54,7],3,.89);break;
 case 'husks':
  mantle(B,0x263043,204,1,14,20,30,0x495774,12,9);
  side(s=>{many(7,(i,t)=>curl(H,0x22212d,[s*11,219,3],[s*(14+6*t),168+25*t,16],1.4,.63,2.6));
   fault(H,0x162432,[s*9,223,15],[s*4,210,20],.53,0)});
  many(6,(i,t)=>tube(B,0x313240,[[-14,182-6*i,8],[0,173-5*i,19],[17,177-5*i,8]],[1.7,1.15,1.8]));break;
 case 'wranglers':
  many(8,(i,t)=>side(s=>{
   let y=27*i,x=12*sin(i*.55),z=-i*4;
   spike('body',0x973a33,[x+28*s,y,z],[x+s*49,y+18,z+18],6,7);
   tube('body',0x9b6451,[[x+32*s,y+8,z],[x+25*s,y+10,z+26],[x,y+8,z+38]],[2.1,2.7,1.2])}));
  mouth(H,5,213,30,23,9,20);side(s=>eye(H,5+s*14,234,20,6.1,pearl,1));break;
 case 'watch':
  // Layered limbus and a radial crown of optic fibres.
  ring(H,0x723b24,0,160,59,20,20,1.6);
  many(62,(i,t)=>{let u=cos(t*tau),v=sin(t*tau);line(H,i%3?gold:pearl,[u*9,160+v*9,62],[u*19,160+v*19,60],.55,.32)});
  many(24,(i,t)=>{let x=cos(t*tau),y=sin(t*tau);curl(H,i%4?wine:0xb85542,[x*56,160+y*56,8],[x*82,160+y*79-13,10+rnd()*20],1.9,.7,7)});
  ball('pupil',ink,0,160,63,10,13,3);ball('pupil',white,-4,165,66,3,3,1,1.7);break;
 case 'screameater':
  // Flaring throat, no visible eyes. A nested column of hooked tendrils.
  mantle('body',0x151925,183,0,21,40,35,0x4d4d5f,14,27);
  many(20,(i,t)=>{let x=sin(t*tau),y=cos(t*tau);
   curl(H,i%3?0x262031:0x564359,[15*x,187+9*y,22],[55*x,119+42*y,43+9*sin(i)],3.2,1.3,10)});
  side(s=>tube(H,0x5e5666,[[0,234,5],[s*19,215,19],[s*17,187,26],[s*6,176,29]],[1.3,2.6,2,.3]));break;
 case 'balloons':
  // Veins pull toward a pleated valve.
  many(10,(i,t)=>{let c=cos(t*tau),s=sin(t*tau);tube(H,0x325281,path(14,u=>{let r=21.15*sin(PI*u);return [c*r,32+25.9*cos(u*PI),s*r]}),.39)});
  ring(H,0x183852,0,7,0,7,0,1.8,0,7);
  many(7,(i,t)=>curl(H,i%2?0x305995:0x84b5df,[0,7,0],[sin(t*tau)*17,-38-38*t,cos(t*tau)*14],1.7,1.8,4));
  ball(H,0xabcffa,-7,42,18,3.1,6,1,.28);break;
 case 'housekeeper':
  mantle('hips',0x23212a,101,0,18,86,36,white,15,2);ruff(B,150,0,17,white,0xa59b94);
  side(s=>{curl(H,0x647433,[s*5,171,8],[s*22,198,10],.76,.46,4);
   fan(B,0x54572c,[s*12,139,-4],s,6,47,-1.5,.52,4.3,-8);
   spike(H,0x7d8735,[s*5,164,12],[s*3,155,21],1.71,2);
   tube(B,ivory,[[s*10,143,8],[s*6,110,12],[s*8,94,11]],1.23)});
  mantle('hips',0xd5cdb9,100,0,19,32,28,0xf9ebd1,18,2);studs(B,ink,[0,138,12],[0,108,12],5,.91);break;
 case 'tvheads':
  // Bent rabbit ears, coaxial cable, channel selector and cooling grille.
  side(s=>{let q=[s*(s>0?28:21),s>0?221:229,-1];line(H,iron,[s*4,192,0],q,.58);ball(H,ivory,...q,1.18);
   many(8,i=>line(H,ink,[s*20.8,176-i*1.95,-8],[s*20.8,176-i*1.95,8],.56))});
  many(2,i=>{ring(H,gold,16,178-7*i,17,2.32,2.32,.54);line(H,ivory,[15,177-7*i,18],[17,179-7*i,18],.41)});
  tube(B,ink,[[-13,162,1],[-25,145,9],[-28,123,11],[-19,116,11],[-9,137,13]],1.23);
  lapels(145,11,11,0x786244,0xd4ab62);break;
 case 'mimic':{
  let door=(x,y,z)=>[-45+.921*x-.389*z,y,.389*x+.921*z];
  for(let y of [13,86,123,198])line(H,0x634129,door(11,y,4),door(78,y,4),1.61);
  for(let x of [11,78])for(let y of [13,123])line(H,0x69432a,door(x,y,4),door(x,y+(y===13?73:75),4),1.47);
  let p=door(45,155,5);eye(H,...p,7,0xc5b16a,.3);
  many(11,(i,t)=>spike('root',ivory,[45,21+17*i,0],[26-13*rnd(),12+17*i,13],2.7,4));
  side(s=>curl('root',0x743e33,[s*39,12,-4],[s*72,7,64],3.8,1,10));break}
 case 'nightstalker':
  side(s=>{many(4,(i,t)=>{let b='leg'+(s>0?4+i:i),p=d.pos[b].map(x=>x*100);
   spike(b,0x3c2d32,p,[s*(32+21*t),146-8*i,p[2]+10],3.5,3);
   eye('body',s*(3.5+3*i),108+5*t,32-5*t,2.36-1.2*t,red,2)});
   spike('body',0x834331,[s*9,103,28],[s*6,85,48],3.3,7)});
  fur(0x3c2f28,160,6,.75,(x,y,z,b)=>b==='body');break;
 case 'leggers':
  many(4,i=>{let s=i%2?1:-1,z=i<2?17:-53,b='back'+i;
   let p=[s*50,256,z];ball(b,0x4c3030,...p,5,6,5);spike(b,0x30212b,p,[s*62,271,z-3],4);
   many(7,(j,t)=>spike(b,j%2?ink:0x563433,[s*(13+37*t),198+58*t,-4+t*(z+4)],[s*(6+37*t),211+59*t,4+t*(z+4)],2.3,2))});
  side(s=>tube(B,0x5e2926,[[s*6,187,8],[s*15,191,21],[s*8,177,24],[0,166,20]],[3,2.8,1.8,.7]));break;
 case 'wraiths':
  mantle(B,0x547978,155,6,14,66,33,0xa0bbb3,13,34);
  side(s=>{many(11,(i,t)=>curl(B,i%3?0x6a9290:cold,[s*15,152,5],[s*(22+24*t),39+45*t,17+9*sin(i)],1.64,1.2,7,.17));
   many(4,i=>curl(H,0x668e8d,[s*6,175,26],[s*(10+2*i),127+6*i,32],.95,.8,2))});
  fur(0xb6d3c9,55,12,1.3,(x,y,z,b)=>b==='head'&&y>181);break;
 case 'xeroxes':
  ring(H,0x72412b,0,49,0,16,0,1.2,0,16);ring(H,blue,0,21,0,17,0,.81,0,17);
  many(4,(i,t)=>curl(H,0x956246,[i*4-6,47,4],[i*6-8,60+6*sin(i),3],.54,.88,2.3));
  side(s=>{spike(H,ivory,[s*11,41,14],[s*9,28,22],2.15,2);fault(H,bark,[s*8,48,14],[s*14,37,9],.3,0);
   many(4,(i,t)=>spike(H,bark,[s*14,24,8],[s*(25+4*t),18+11*t,11],.84))});break;
 case 'partypooper':
  mantle(B,0x141823,159,0,9,22,23,0x3a4e70,12,7);
  // Hood seam, split mask, draped headphone wire, zip and pull.
  tube(H,0x262433,path(25,t=>[14*cos(PI*t),166+18*sin(t*PI),7]),2.65);
  fault(H,0x182139,[8,178,11],[4,166,15],.46,0);
  side(s=>{ball(H,ink,s*14,168,3,3.1,6.5,6);ring(H,0x485d79,s*14,168,7,2,4,.59);
   braid(B,0x8392ae,[s*6,147,14],[s*8,121,14],.42);ball(B,iron,s*8,121,14,.81,1.62,.81)});
  tube(B,0x3e4c65,[[-17,151,7],[-4,145,15],[15,145,11],[22,140,4]],3.4,.7);
  side(s=>tube(B,0x253449,[[s*16,145,6],[s*21,121,7],[s*18,98,5],[s*28,78,-4]],[3,3.5,2.9,.54],.32));
  line(B,0x494753,[0,136,14],[0,91,13],.46);ring(B,ivory,0,126,14,1.3,2,.38);break;
 case 'gamemaster':
  ruff(B,149,1,21,pearl,gold);mantle('hips',0x223f88,98,1,14,23,23,gold,8,11);
  side(s=>{let c=s<0?0x1646c3:0xffb222;
   many(6,i=>ball(H,i%2?gold:c,s*(4+i*3),170+9*sin(i*.52),3,.7,.7,.7));
   many(4,(i,t)=>ball(B,i%2?gold:red,s*8,134-8*i,11,1.6,2,.9))});
  studs(B,ivory,[-12,121,10],[12,140,10],8,.84);break;
 case 'stalkers':
  mantle(B,0x414248,154,0,11,14,22,0x211f28,11,4);
  side(s=>{braid(B,0xb3a58a,[s*7,142,12],[s*6,116+6*s,15],.49);
   ball(B,iron,s*6,116+6*s,15,1,2,1);
   line(B,0x51453a,[s*14,148,7],[s*10,94,10],1.92)});
  many(8,i=>tube(H,0x322e2b,[[-9,169-i,8],[0,168-i,16],[9,165-i,9]],.48));
  eye(H,-3,167,15,1.2,pearl,.32);break;
 case 'goblins':
  fur(0x4d3631,285,6,.82,(x,y,z)=>y<44);
  side(s=>{fan(H,0x654639,[s*7,46,8],s,8,17,.25,1.05,2.1,-4);eye(H,s*4.2,44,15,2.5,0xffca38,.95);
   spike(H,ivory,[s*4,38,15],[s*3,42,21],1.34,2)});
  ring(H,gold,10,46,12,2,3,.47);break;
 case 'shocker':
  // Backlit fissures branch from a dark, compressed core.
  ball(B,wine,0,132,12,5,8,2);fault(B,0xffd54d,[0,153,12],[-4,101,13],.94,2.1);
  side(s=>{many(5,i=>fault(B,0xffae31,[0,132,14],[s*(16-i),149-i*11,10],.52,1.7));
   many(7,(i,t)=>spike(B,0x5c3226,[s*14,141,2],[s*(28-11*t),157+19*t,-5],2.5,-4));
   fault(H,0xffcf3f,[s*6,173,10],[s*2,160,13],.48,2.1)});break;
 case 'seer':
  // Bioluminescent comb jelly, miniature scale.
  many(16,(i,t)=>{let x=sin(t*tau),z=cos(t*tau);
   tube(H,i%2?cold:0x6792e4,[[0,15.8,0],[3*x,15.4,3*z],[4.5*x,14,4.5*z],[4.85*x,13.3,4.85*z]],.095,1,.9);
   curl(H,i%3?0x6750b1:0x62c4e8,[4*x,13.7,4*z],[6*x,1+4*sin(i)**2,6*z],.185,1.4,.68,1.4)});
  ring(H,0xc6edff,0,13.4,0,4.6,0,.13,1.5,4.6);break;
 case 'volts':
  // Heavy flywheel, wrapped ceramic insulators, loose leads.
  ring(H,iron,0,123,50,32,32,4);ring(H,0xb66a32,0,123,53,26,26,1.6);
  many(12,(i,t)=>line(H,i%2?gold:iron,[0,123,50],[31*cos(t*tau),123+31*sin(t*tau),50],1.44));
  ball(H,iron,0,123,53,11,11,6);eye(H,0,123,59,6,0xffc328,1.8);
  side(s=>{line(H,iron,[s*21,185,0],[s*32,236,5],3);many(6,i=>ball(H,ivory,s*(25+i),203+i*5,4,7,2.1,7));
   curl(H,ink,[s*23,175,6],[s*48,54,25],2.93,1.65,21)});break;
 case 'drowners':
  mantle(B,0xb5831b,172,6,11,16,27,0xe7bc46,13,6);mantle('hips',0xa97919,111,1,19,31,23,0xe0b82f,12,5);
  side(s=>{braid(B,bark,[s*6,165,16],[s*8,129,19],.79);
   many(5,(i,t)=>curl(H,i%2?0x35483b:0x52543a,[s*9,183,17],[s*(7+11*t),137+20*sin(i),24],1.18,.83,3))});
  studs(B,0x372d1f,[0,153,18],[0,118,13],6,.96);ring(B,iron,0,141,19,3.9,4,.88);break;
 case 'tagalongs':
  // A second imprint stretching out of the host's shoulder.
  ball(B,0x773933,-16,143,3,8,11,7);ball(B,0xb47a64,-18,153,6,7.5,9,7);
  side(s=>ball(B,ink,-18+s*3,154,12,1.38,1.98,1.1));
  many(5,i=>tube(B,0x7e433c,[[-20,148-i*2,10],[-13,128-i*2,14],[1,124-4*i,13]],[1.3,1.5,.3]));
  lapels(148,11,10,0x662729,0xb07255);break;
 case 'dunks':
  side(s=>{ball(H,0x68533e,s*19,50,27,10,16,5);eye(H,s*10,55,40,3,0x805735,.3);
   spike(H,ivory,[s*12,44,34],[s*19,53,68],4.6,-2);fan('root',0x66523d,[s*14,52,-3],s,5,19,.19,1.27,2.5,-17)});
  fur(0x5e4831,90,6,1.2,(x,y,z)=>y>53&&z<25);break;
 case 'bulbbugs':
  side(s=>{let b=s>0?'wingL':'wingR';
   many(13,(i,t)=>spike(b,i%3?0x764634:0xd2a06f,[s*5,100,15],[s*(56-19*t),111+25*t,1-24*t],4.6,4,0,.23));
   curl('body',ink,[s*4,95,37],[s*24,125,53],.72,.46,5);eye('body',s*4,94,41,2.42,0xff9361,1.2)});
  ring('body',gold,0,93,40,8,8,.87);break;
 case 'pirateclark':
  // Rolled tricorn, swept feather, doubled sash and a tarnished chain of office.
  plume(H,0xa82e2c,-12,252,12,-1,29);plume(H,ivory,-12,254,13,-1,22);
  tube(H,gold,[[-23,250,9],[-14,248,21],[0,258,28],[14,248,21],[23,250,9]],.95);
  ring(H,gold,-13,226,18,2.4,4,.61);
  side(s=>{ball(B,0x996634,s*21,196,8,10,4,10);many(10,(i,t)=>braid(B,gold,[s*(14+t*15),196,15],[s*(17+t*15),183+4*sin(i),16],.84))});
  for(let i=0;i<2;i++)tube(B,i?0xa53725:bark,[[-22,197-i*5,12],[0,170-i*5,24],[19,145-i*5,14]],[4.3,4.4,3.5],.39);
  ring(B,gold,0,170,26,4,5,.84);break;
 case 'marykline':
  // Stretched Still Life seams and cotton escaping from a torn shoulder.
  side(s=>{many(7,(i,t)=>curl(H,i%3?0x482d24:0x654434,[s*6,161,4],[s*(9+6*t),105+12*sin(i),14],1.35,.55,2));
   many(4,(i,t)=>tube(H,bark,[[s*8,159-i,8],[s*5,157-i,13],[s*2,156-i,14]],.27))});
  fault(B,bark,[12,144,8],[6,122,10],.57,0);
  scatter(24,(x,y,z,b)=>x>13&&y>131&&y<144&&z>0,(b,x,y,z)=>ball(b,ivory,x,y,z,1+rnd()*1.55,2,1.8,0,7));
  studs(B,0xa8bfc4,[-6,144,11],[3,134,13],9,.49);ring(B,gold,3,132,13,1.4,2,.33);break;
 case 'hazmat':
  // Respirator cartridges with concentric flutes. Hoses duck under the upper harness.
  side(s=>{ball(H,ink,s*12,272,42,6.5,7,6);
   many(4,i=>ring(H,i%2?iron:0x989078,s*12,272,46+i,5-i*.83,5-i*.83,.67));
   tube(B,0x292829,[[s*11,263,34],[s*21,247,36],[s*30,222,30],[s*29,197,11],[s*17,195,-7]],3.3);
   many(11,(i,t)=>ring(B,iron,s*(21+9*t),247-25*t,36-6*t,3.65,1,.45,0,3.4));
   tube(B,0x403b2a,[[s*18,253,17],[s*12,232,34],[s*14,181,18]],3.2,.45)});
  tube(H,0xeecc6e,[[-15,293,43],[-10,297,46],[8,296,46]],.73);
  line(B,ink,[-18,216,31],[18,216,31],2.4);studs(B,ivory,[-8,216,34],[8,216,34],4,.88);break;
 case 'cameraman':
  lapels(101,19,11,0x3e3d40,0xafa894);
  // Box camera with a stepped lens barrel on the sitter's lap.
  line(B,ink,[-12,82,30],[12,82,30],7.7);ball(B,iron,0,82,37,7,7,7);
  many(4,i=>ring(B,i%2?iron:ink,0,82,41+i,7-i*.81,7-i*.81,.85));
  ball(B,blue,0,82,44,4,4,1);ball(B,cold,-1,84,45,1,1,.3,.7);
  side(s=>{tube(B,bark,[[s*6,109,13],[s*15,99,23],[s*10,82,32]],.94);
   tube('root',iron,[[s*26,14,11],[s*26,57,6],[s*26,67,24],[s*24,65,42]],1.23)});
  many(20,(i,t)=>line('root',gold,[14*cos(t*tau),141,14*sin(t*tau)-8],[15*cos(t*tau),135+1.7*sin(i),15*sin(t*tau)-8],.38));break;
 case 'hazmatheadless':
  // This slot is the seated researcher in the current build.
  lapels(106,13,14,0x78808a,0xbecbd2);
  side(s=>{ring(H,gold,s*4.7,129,18,4,3.55,.44);line(H,gold,[s*8,129,18],[s*10,129,5],.42);
   many(7,(i,t)=>curl(H,0xa59683,[s*7,136,1],[s*(10+4*t),116+12*t,5],1,.57,2))});
  line(H,gold,[-1,129,18],[1,129,18],.41);
  studs(B,ink,[0,94,14],[0,75,14],4,1);fault(H,bark,[-6,134,14],[4,120,18],.32,0);break;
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
 case 'greenlight':
  // Lift shards of plaster off the wall around a forked, luminous fault.
  many(5,(i,t)=>{let x=13*sin(i*2),y=72+i*29;
   fault(B,0x65f278,[x,y,6],[x+(i%2?1:-1)*51,y-52,8],1,2.2);
   many(12,()=>{let u=rnd();spike(B,rnd()<.5?0x725a2b:0xc6b06c,[x+u*35*(i%2?1:-1),y-u*41,1],[x+u*35*(i%2?1:-1)+rnd()*11,y-u*41-10,8+18*rnd()],1+4*rnd(),0,0,.33)})});
  many(36,()=>ball(B,0x8aff9b,90*rnd()-45,40+170*rnd(),6+30*rnd(),.84,.84,.84,2,6));break;
 case 'growth':
  scatter(105,(x,y,z,b,n,m,k)=>k>0||m>0,(b,x,y,z,n,m,k)=>{
   let r=1+5*rnd();ball(b,0x491526,x,y,z,r,r,r,0,8);
   curl(b,rnd()<.4?0x741d29:0x291423,[x,y,z],[x+n*35, y+m*33+12,z+k*26],r*.6,1.3,5)});
  many(19,(i,t)=>curl(B,0x281c25,[0,38,0],[130*cos(t*tau),3,118*sin(t*tau)],6,1,15));break;
 case 'redhead':
  lapels(145,11,12,0x741c2a,0xb75240);
  mantle('hips',0x5a1722,94,0,16,33,24,0x451826,14,3);
  side(s=>{many(9,(i,t)=>curl(H,i%2?0xa33721:0x852019,[s*6,166,2],[s*(10+6*t),128+16*t,12],1.4,.44,2.3));
   ball(B,0x70212a,s*16,141,2,7,5,8)});
  mouth(H,0,153,13,8,5.3,15);break;
 case 'transporter':
  mantle(B,0x161620,173,0,12,24,31,0x38313b,14,8);
  mantle('hips',0x151420,106,0,17,73,29,0x352a37,12,17);
  side(s=>{tube(H,0x4c3330,[[s*13,198,1],[s*11,195,11],[0,194,14]],1.22);
   curl(B,0x29252f,[s*18,150,3],[s*39,43,12],2.1,.61,5)});
  ring(H,gold,0,189,15,4.2,4,.4);braid(H,gold,[4,189,15],[9,172,14],.45);break;
 case 'anna':
  mantle('hips',0x432239,90,0,18,69,35,0xb9997a,18,5);
  mantle('hips',0x603448,91,0,20,38,33,0xeac993,14,4);
  ruff(B,142,0,15,0xd9c5ae,gold);studs(B,pearl,[0,128,11],[0,97,10],9,.8);
  side(s=>{many(5,(i,t)=>curl(H,0x2a1716,[s*7,156,2],[s*(10+4*t),126+11*t,6],1.2,2,1.4));fault(H,0x4a2923,[s*5,158,9],[s*2,146,13],.28,0)});
  ball(B,red,0,134,13,2.2,3,1.23);break;
 case 'ducks':
  // Layered bronze cheek plates, crest, folded feathers.
  many(14,(i,t)=>spike(H,i%2?red:0x6c2220,[0,38,13-t*9],[0,48+4*sin(t*PI),17-t*22],1.12,1,0,1.4));
  side(s=>{tube(H,gold,[[s*4,38,15],[s*5,34,16],[s*6,30,14]],[1.6,1.4,.8],.55);
   fan(B,0xe7dac0,[s*7,21,3],s,9,10,-1.55,1.35,1.53,-13);ball(H,pearl,s*4.9,35,17,.55)});
  ring(H,gold,0,37,12,6.1,0,.57,0,6);break;
 case 'spokeslady':
  mantle('hips',0x991322,98,0,17,76,35,0xce6e47,16,1);
  lapels(146,10,11,0xb52325,pearl);
  many(18,(i,t)=>ball(B,pearl,11*cos(PI*t),144-11*sin(t*PI),7+6*sin(t*PI),.92,.92,.92,0,8));
  side(s=>{ball(H,gold,s*10,153,3,1.2);ball(H,white,s*10,149,4,1.7,2.7,1.45);many(5,(i,t)=>coils(H,0xd4a04b,s*(6+i),161+3*sin(i),7,2.5,4,.73,1.6))});
  for(let i=0;i<6;i++)plume(B,0xbd4d31,-12,139,9,-1,10-i);break;
 case 'chupavidas':
  mantle(B,0xa4b5b6,179,1,12,59,28,0x759396,16,19);
  mantle('hips',0x799399,116,0,20,74,34,0x586f74,12,27);
  side(s=>{tube(H,0xb4d6d2,[[s*9,172,12],[s*12,191,11],[s*6,201,7],[0,214,-5]],[1.2,2,4,1]);
   many(5,(i,t)=>curl(B,i%2?cold:0x548b99,[s*12,154,4],[s*(24+11*t),74+30*t,16],1.8,1,5,.37))});
  ring(B,0x7194a1,0,159,16,4.2,5.4,.75);ball(B,cold,0,159,16,2.4,3.6,1.8,1.1);break;
 case 'leechadders':{
  // Oil-slick spine follows the coil rather than a camera-facing spiral.
  const hues=[0x4a748c,0x457982,0x555185,0xa46d81,0x8d9661];
  for(let i=0;i<C.length;i+=3){let q=hues[Math.floor(abs(P[i]*26+P[i+1]*34+P[i+2]*11))%5];
    for(let j=0;j<3;j++)C[i+j]=C[i+j]*.33+((q>>(16-8*j))&255)*.67}
  scatter(250,(x,y,z,b,n,m)=>b===B&&m>-.3,(b,x,y,z,n,m,k)=>spike(b,hues[Math.floor(rnd()*5)],[x,y,z],[x+3*n-z*.09,y+2*m-.3,z+3*k+x*.09],1.2,0,.27));
  mouth(H,-12,79,35,4.6,3.4,9);
  side(s=>{fan(H,0x614883,[-12+s*5,80,23],s,9,12,-1.13,2.3,1.45,-7);curl(H,red,[-12,78,36],[-12+s*4,73,49],.63,.67,1)});break}
 case 'scramby':
  many(7,(i,t)=>tube(B,0x24202d,[[-9+t*3,68-i*4,1],[0,64-i*4,6],[9-t*3,68-i*4,1]],.84));
  side(s=>{many(5,(i,t)=>curl(H,ink,[s*8,89,2],[s*(17+14*t),107-27*t,6],1.1,1,2.8));
   many(3,(i,t)=>spike(H,0x534655,[s*(3+i*2),80,14],[s*(4+i*2),64+6*t,15],1.3,2))});
  line(H,0x693839,[-7,79,15],[7,79,15],.7);
  many(8,i=>line(H,ivory,[i*1.5-6,80,15.8],[i*1.5-5,78,15.8],.21));break;
 case 'elevator':
  // Art deco doors, brass rails and a real clock face.
  side(s=>{for(let x of [4,57,67,73])line(B,x===67?iron:gold,[s*x,4,4],[s*x,211,4],x>65?1.86:.69);
   for(let i=0;i<6;i++)tube(B,i%2?gold:iron,[[s*5,149-i*13,4],[s*35,179-i*13,4],[s*56,179-i*13,4]],.58);
   for(let y of [9,15,204])line(B,gold,[s*4,y,4],[s*56,y,4],.83)});
  ring(H,bark,0,229,18,16.7,16.7,1.24);ball(H,0x302d29,0,229,18,15.8,15.8,1);
  many(12,(i,t)=>line(H,pearl,[11*cos(t*tau),229+11*sin(t*tau),19.5],[14*cos(t*tau),229+14*sin(t*tau),19.5],.72,.42));
  line(H,red,[0,229,20],[9,238,20],1);ball(H,gold,0,229,20,1.9);break;
 case 'headlesshunter':
  lapels(159,11,13,0x242028,0x756254);ruff(B,166,0,13,0x735451,0x362427);
  ring(B,0x371317,0,165,0,8,0,1.9,0,8);
  many(9,(i,t)=>curl(B,i%2?wine:0x794038,[5*cos(t*tau),164,5*sin(t*tau)],[18*cos(t*tau),174+16*sin(i),17*sin(t*tau)],1.2,.64,3));
  tube(B,gold,path(14,t=>[14*t,122-8*sin(PI*t),13-6*t]),.43);ring(B,gold,11,121,10,2,2,.35);break;
 case 'dentists':
  scatter(56,(x,y,z,b,n,m,k)=>k>.4&&y>60,(b,x,y,z,n,m,k)=>{let r=.62+rnd()*.87;
   ball(b,0x923742,x,y,z,r*1.5,r*1.3,r);spike(b,ivory,[x,y,z],[x+4*n,y+5*m-2,z+4*k],r,1)});
  ruff(B,148,10,15,0x953940,0x682835);
  side(s=>many(8,(i,t)=>spike(B,ivory,[s*(5+12*t),145-3*t,11],[s*(7+20*t),156-6*t,19],1.7,1.8)));
  mouth(H,0,155,30,6,4,11);break;
 case 'ballexe':
  // Molded headset, flush visor trim and a flexible status light.
  side(s=>{ball(H,ink,s*28,132,0,6,13,12);ball(H,0x61a7c8,s*31,132,0,5,10,10);
   many(3,i=>line(H,ink,[s*(29+i*2),128,9],[s*(29+i*2),137,9],.56));
   line(H,cold,[s*20,136,22],[s*19,141,21],.65,1)});
  tube(H,0x284568,path(24,t=>[30*cos(PI*t),130+32*sin(PI*t),0]),1.81);
  tube(H,0x4e869f,path(30,t=>[18*cos(t*tau),134+12*sin(t*tau),25-2*cos(t*tau)]),.83);
  studs(H,blue,[-4,112,24],[4,112,24],3,1);break;
 case 'snatcher':
  // Lure flower. Overlapping petals have raised midribs, shorter barbed bracts below.
  many(13,(i,t)=>{let x=cos(t*tau),y=sin(t*tau),p=[x*12,162+y*12,10],q=[x*44,162+y*45,15+9*sin(i)];
   spike(H,i%2?0x8c172d:0x531123,p,q,10,-8,0,.36);
   tube(H,0xc04d40,[p,[x*29,162+y*29,9],q],[.5,.97,.16])});
  mouth(H,0,162,19,17,20,16);
  side(s=>{many(7,(i,t)=>spike(B,0x632033,[0,10+i*9,1],[s*(24+9*t),48+9*i,9],5.6,6,0,.28));
   curl(H,wine,[0,146,9],[s*51,94,30],3.2,1.4,10)});break;
 case 'mib':
  lapels(156,10,13,0x1c1e26,0x4c535a);
  side(s=>{ball(H,0x0e1118,s*4.5,173,13,4.3,2.36,1.5);
   line(H,0x76838d,[s*2,174,14.6],[s*6,174.6,14.2],.27)});
  tube(H,iron,[[8,172,11],[11,172,3],[11,168,1]],.38);
  curl(H,0xc4b997,[10,169,1],[8,150,0],.55,5,1);
  line(B,iron,[7,142,12],[13,142,11],.53);ring(B,gold,11,138,12,1.72,2,.48);break;
 case 'reviooks':
  fur(0x5a3828,310,10,1.45,(x,y,z,b)=>b!=='head'&&y>32);
  side(s=>{let b=s>0?'armL':'armR';
   many(4,(i,t)=>spike(b,ivory,[s*(43+11*t),13,78],[s*(38+21*t),1,101],2.8,4));
   fan(H,0x472a24,[s*12,83,66],s,8,20,-.5,1.23,3.3,-5);
   spike(H,ivory,[s*8,72,80],[s*14,54,97],3.9,4)});
  many(5,(i,t)=>eye(H,(i-2)*5,84+3*sin(PI*t),81-abs(i-2)*1.6,2.16,0xf8af48,.62));break;
 case 'mother':
  // Veiled outline. A thin double aureole appears through the translucent hair.
  for(let r of [21,24])ring(H,r===21?0xf8d4c5:0xc6a6b6,0,178,-7,r,r,.55,.83);
  many(21,(i,t)=>spike(H,0xf9ddbc,[23*cos(t*tau),178+23*sin(t*tau),-7],[31*cos(t*tau),178+31*sin(t*tau),-7],.62,0,.7));
  side(s=>many(10,(i,t)=>curl(B,i%2?0xffeacb:0xd8c7df,[s*15,153,0],[s*(31+43*t),34+58*t,-6],1.78,.59,7,.28)));
  tube(B,0xf4d7d3,path(32,t=>[16*cos(t*tau),111+2*sin(t*tau),14*sin(t*tau)]),1.73);
  side(s=>braid(B,0xd8bdaf,[s*12,154,4],[0,112,15],.96));
  mantle('hips',0xd9bed1,112,0,25,96,47,0xf4d7d3,16,12);break;
 case 'king':
  mantle(B,0x55453d,193,2,17,36,35,0xa58955,15,7);
  ring(H,gold,0,212,5,15,0,1.9,0,15);
  many(9,(i,t)=>{let x=cos(t*tau),z=sin(t*tau);spike(H,0xb7954d,[x*15,211,5+15*z],[x*20,228+i%3*5,5+20*z],4.6);ball(H,0x702413,15*x,216,5+15*z,1.8)});
  side(s=>{fault(H,0x2d2721,[s*9,207,12],[s*4,192,19],.61,0);many(4,i=>braid(B,0x937244,[s*21,181-3*i,16],[0,159-2*i,25],.76))});
  ring(B,gold,0,161,26,5,5,.97);ball(B,wine,0,161,26,4,4,2);break;
 case 'memorywyrm':
  // Inward spiral of teeth and articulated radial flanges.
  ball(H,0x200e15,0,192,73,32,29,5);
  for(let j=0;j<3;j++)many(25-5*j,(i,t)=>{let x=cos(t*tau+j),y=sin(t*tau+j),r=36-8*j;
   spike(H,i%3?ivory:0xb58467,[r*x,192+y*r,72+j*3],[(r-11)*x-3*y,192+y*(r-11)+3*x,83+j*2],r*.12,7)});
  ring(H,0x773c30,0,192,72,37,36,3.3);
  side(s=>many(8,(i,t)=>spike(B,0x91614d,[s*(49-13*t),12+20*i,2],[s*(76-13*t),38+20*i,4],8,5,.0,.48)));break;
 case 'livingsheds':
  side(s=>{many(4,i=>{let b='l'+((s>0?0:4)+i),p=[s*24,36,12-i*5+(1.5-i)*8];
   tube(b,0xa26f34,[[s*6,22,12-5*i],p,[s*(37-i*2),1,p[2]+6]],[1.2,.78,.12]);
   many(4,(j,t)=>spike(b,ivory,[s*(6+18*t),22+14*t,12-i*5+(1.5-i)*8*t],[s*(7+19*t),26+15*t,12-i*5+(1.5-i)*8*t],.35))});
   spike(H,0xa97537,[s*4,20,14],[s*3,13,24],1.6,2)});
  fur(0xe6b467,70,2,.33,(x,y,z,b)=>b===B);break;
 case 'numbed':
  // A collapsed blindfold, crossed wrappings and exposed cords. No eyes.
  many(5,(i,t)=>tube(H,i%2?0x5c2620:0x8a5443,[[-8,166-i,23],[-5,165-i,31],[2,164-i,35],[9,161-i,25]],1.09,.55));
  side(s=>{many(6,(i,t)=>tube(B,i%2?0x692521:0x9b4432,[[s*15,144-i*6,13],[s*9,141-i*6,22-i],[0,127-i*4,22-i]],[1.31,1.22,.51]));
   curl(H,bark,[s*7,163,25],[s*15,131,20],.86,1.1,3)});
  many(3,i=>tube(B,0x63352e,[[-16,127+3*i,12],[0,115+3*i,21],[14,102+3*i,8]],1.55,.4));break;
 case 'xmastree':
  // Shingled boughs, needles and bulbs follow the conical profile.
  for(let j=0;j<P.length;j+=3){
   let y=P[j+1]*100,r=Math.hypot(P[j],P[j+2])*100;
   if(y<22){let k=min(1,12/(r+.01));P[j]*=k;P[j+2]*=k}
   else if(y<166){let k=min(1,(72-.365*y)/(r+.01));P[j]*=k;P[j+2]*=k}
  }
  many(7,(i,t)=>{let y=25+24*i,r=82-i*10,b=i>4?H:B;
   many(26,(j,v)=>{let x=cos(v*tau+i*.53),z=sin(v*tau+i*.53);
    spike(b,j%3?0x265839:0x487549,[x*r*.32,y+29,z*r*.44],[x*r,y-8+5*sin(j),z*r],r*.246,2,0,.65);
    if(j%3===1)ball(b,[0xd63124,0x3378cc,gold][(i+j)%3],x*(r-3),y-6,z*(r-3),3,3.4,3,1.38,8)
   })});
  many(5,(i,t)=>spike(H,0xffd052,[0,191,0],[14*sin(t*tau),191+14*cos(t*tau),0],5.1,0,1.5));
  fur(0x397741,270,9,1.2,(x,y,z)=>y>20&&y<163);break;
 case 'mangled':
  many(16,(i,t)=>{let q=t*tau,x=cos(q),z=sin(q);
   curl(B,0x392628,[16*x,156,16*z],[73*x,12,76*z],6.6,.71,6);
   tube(H,i%3?0x23191c:0x43312b,[[16*x,211,16*z],[28*x,250,27*z],[67*x,273+32*sin(i),59*z],[87*x,255+41*sin(i),75*z]],[7.3,4.5,2.61,.11])});
  scatter(65,(x,y,z,b)=>b===B&&y>62,(b,x,y,z,n,m,k)=>spike(b,0x49352a,[x,y,z],[x+13*n,y+19,z+13*k],3.7,1));
  many(3,i=>mouth(B,11*sin(i*4),105+i*41,33,8,12,8));break;
 case 'puzzlemaker':
  ruff(B,125,1,17,pearl,0x743f24);mantle('hips',0x37317b,83,1,12,14,18,gold,8,4);
  many(4,i=>many(3,j=>{
   let x=(j-1)*6,y=114-i*7,c=[0x2963a2,red,0xffba2c,0x3b746d][(i+j*3)%4];
   line(B,c,[x-2.65,y,11],[x+2.65,y,11],3);
   ball(B,c,x,y+3.45,13,1.54,1.54,.7,0,8)
  }));
  side(s=>{curl(H,s>0?gold:0x4bacbe,[s*6,141,1],[s*20,128,4],2.21,.62,4);ball(H,gold,s*20,127,4,2.17)});break;
 case 'chronowisp':
  // The two clock hands and the escaped pendulum share the floating face rig.
  ring(H,gold,0,140,15,28,28,1.43,.35);ring(H,0x526477,0,140,17,24,24,.56);
  many(60,(i,t)=>{let x=cos(tau*t),y=sin(tau*t),r=i%5?24:21;line(H,i%5?blue:gold,[r*x,140+r*y,19],[26*x,140+26*y,19],i%5?.21:.68)});
  line(H,ink,[0,140,22],[12,153,22],1.15);line(H,ink,[0,140,22],[-4,119,22],.88);ball(H,gold,0,140,23,2.61);
  side(s=>curl(B,cold,[s*9,115,1],[s*27,47,14],2.5,1.35,7,.85));
  line(B,gold,[0,116,10],[8,73,12],.61);ball(B,gold,8,73,12,4.75);break;
 case 'snail':
  side(s=>{
   let curve=path(82,t=>[s*sqrt(max(0,225-196*t*t)),17+14*t*sin(14*t),-5+14*t*cos(14*t)]);
   tube(B,0x975419,curve,.81);tube(B,0xf5cd55,curve.map(([x,y,z])=>[x+.33*s,y+.5,z]),.29);
   eye(H,s*4.15,28,24,1.56,0xb46b21,.31);
   curl(H,0xd89e22,[s*3,8,24],[s*9,13,33],.55,.45,1)});
  many(13,(i,t)=>tube(B,i%2?0xc28519:0xeeb837,path(12,u=>{let v=u*PI;return [15.1*cos(v),17+15.1*sin(v)*cos(t*tau),-5+15.1*sin(v)*sin(t*tau)]}),.23));
  scatter(40,(x,y,z,b)=>b===H&&y<13,(b,x,y,z)=>ball(b,0xfada51,x,y,z,.31,.33,.29,0,6));break;
 case 'realitybugs':
  // Each fragment has a tiny three-channel afterimage and splayed legs.
  scatter(67,()=>true,(b,x,y,z)=>{
   let r=1+2*rnd(),k=rnd()*6;ball(b,ink,x,y,z,r*1.65,r,r,0,7);
   many(3,i=>{let c=[0xf54939,0x4eff99,0x5c6bff][i];
    line(b,c,[x-r,y+i*.57,z+r],[x+r+2*i+k,y+i*.57,z+r],.25,.93);
    side(s=>tube(b,iron,[[x,y,z],[x+s*r*1.2,y+r,z+i],[x+s*r*2,y-r,z+i]],[.3,.18,.06]))})
  });break;
 case 'tgochi':
  // Mushroom keys, speaker holes and keychain.
  for(let s of [-1,1]){
   line(H,0x773961,[s*14,115,10],[s*14,139,10],1.12);
   line(H,0x773961,[-14,127+12*s,10],[14,127+12*s,10],1.12);
   many(3,i=>ball(H,0x4c1d42,s*17,127+i*2.25,7.5,.52)) }
  many(3,i=>ring(H,0x723a5e,(i-1)*8,107,9,2.81,2.81,.52));
  many(6,i=>ring(H,i%2?gold:ivory,12+3.4*i,148+i*2.7,1,i%2?2.7:1.68,3.3,.58));
  ring(H,gold,36,167,1,7,7,.94);break;
 case 'bonethief':
  scatter(52,(x,y,z,b,n,m)=>b===B&&y>30&&m>-.5,(b,x,y,z,n,m,k)=>{
   let p=[x+22*n,y+22*m,z+22*k];line(b,ivory,[x,y,z],p,2.1);side(s=>ball(b,ivory,p[0]+s*1.6,p[1],p[2],2.31,2.93,2.24,0,8))});
  side(s=>{many(7,(i,t)=>tube(B,0xc8ae73,[[s*46,133-12*i,27],[s*39,132-12*i,52],[s*11,118-10*i,64]],[3,3.9,1.1]));
   spike(H,ivory,[s*21,184,29],[s*39,218,45],6,5)});
  ring(H,0x8d6530,0,174,54,25,24,3.2);break;
 case 'scarecrows':
  mantle(B,0x663429,163,0,11,25,28,bark,12,14);
  mantle('hips',0x57392c,101,0,14,24,18,0x362521,10,24);
  side(s=>{fan(H,0xc09a54,[s*8,175,3],s,20,19,-1.19,1.8,1.1,-2);
   fan(B,0x9f743a,[s*18,146,4],s,12,16,-1.42,1,.87);
   braid(B,0xa67c43,[s*6,161,11],[s*9,117,14],.77);
   fault(H,0x765a46,[s*5,187,21],[s*1,176,22],.26,0)});
  many(7,i=>line(H,ink,[i-3,175,21.5],[i-2,172,22],.32));break;
 case 'centipede':
  // Long paired hooked legs emerge from each segment.
  many(12,(i,t)=>{let x=8*sin(t*5),y=12+max(0,t-.6)*140,z=-80+130*t;
   side(s=>{let p=[x+s*8,y,z],k=[x+s*(27+9*t),y+11,z+5];
    tube(B,0x362124,[p,k,[x+s*(35+8*t),y-2,z+12],[x+s*32,y-11,z+19]],[2.7,1.8,.94,.09]);
    ball(B,0x714338,...k,1.95,2,1.85,0,8)})});
  side(s=>{curl(H,bark,[-8+s*6,82,47],[-8+s*24,107,59],1.08,.62,5);
   many(9,(i,t)=>curl(H,0x211518,[-8+s*7,80,52],[-8+s*(12+9*t),39+9*t,56],.96,.85,3))});break;
 case 'bellhopper':
  side(s=>{
   ball(B,0x70232b,s*15,138,1,7,3,8);many(7,(i,t)=>line(B,gold,[s*(11+10*t),139,7],[s*(12+10*t),131,8],.5));
   studs(B,gold,[s*6,136,12],[s*6,102,11],6,.97);
   many(5,i=>tube(B,0xcf9134,path(12,t=>[s*7*t,133-i*6-2*cos(t*PI),13.52-t]),.35))});
  ring(H,gold,0,170,1,9,0,.94,0,9);ball(H,pearl,0,173,10,1.77,2.16,.67);fault(H,bark,[4,165,13],[-3,153,15],.31,0);break;
 case 'cuddlemare':
  // Mismatched stuffed heads, stitched ears and tufted matted fabric.
  side(s=>{let x=s*22,y=s>0?69:85,c=s>0?0x859597:0xb68578;
   ball(B,c,x,y,18,13,12,11);side(q=>{ball(B,c,x+q*8,y+10,18,5);ball(B,ink,x+q*5,y+1,28,2.3,2.3,1.5);
    side(i=>line(B,ivory,[x+q*5-1,y+1+i,30],[x+q*5+1,y+1-i,30],.24))});
   ball(B,ivory,x,y-4,28,4,3,2);ball(B,ink,x,y-3,30,1.71)});
  fur(0xb6987c,330,4,.95,(x,y,z,b)=>b!==H||y>124);
  many(11,i=>line(H,bark,[-12+i*2,124-i*.6,25],[-10+i*2,121-i*.6,26],.49));break;
 case 'frostboars':
  fur(0xe4e6d8,525,11,1.58,(x,y,z,b)=>y>20&&(b!==H||z<59));
  side(s=>{eye(H,s*8,53,61,2.7,0xb7231d,1.26);spike(H,ivory,[s*7,35,66],[s*21,59,82],4.7,7);
   fan(H,0xb6cddd,[s*11,56,47],s,9,17,.36,1.21,2.15,-3);
   ball(H,0x39444b,s*3,38,77,1.8,2.23,1.02)});
  many(14,(i,t)=>spike(B,i%2?0x91bad1:white,[0,68,23-63*t],[0,80+12*sin(t*PI),13-61*t],3.5,1,0,1.7));break;
 case 'junkhunk':
  // A battered sedan: stamped metal grille, cracked safety glass, hubcaps and an exposed engine.
  for(let y of [44,69])line(H,iron,[-26,y,146],[26,y,146],1.6);
  many(19,(i,t)=>line(H,i%3?0x29282a:0x74513c,[i*2.74-25,45,146],[i*2.74-25,69,146],1.09));
  side(s=>{ring(H,iron,s*38,62,147,11,11,1.6);ring(H,s<0?ivory:0x7a3d26,s*38,62,147,9.6,9.6,.79);
   line(B,iron,[s*49,78,32],[s*70,93,40],1.29);ball(B,0x303737,s*72,94,42,7,4,3);
   line(B,0x33312c,[s*46,78,43],[s*9,91,47],.82);
   for(let z of [-95,95])tube(B,iron,path(22,t=>[s*66,24+19*cos(t*tau),z+19*sin(t*tau)]),2.2);
   line(B,0x303534,[s*53,111,38],[s*53,77,51],2.4)});
  many(7,(i,t)=>fault(B,0x96aaa5,[-18,99,48],[-18+19*cos(t*tau),99+11*sin(t*tau),48],.33,0));
  many(4,i=>tube(H,i%2?iron:bark,[[i*6-10,72,94],[i*6-10,88,94],[i*6-10,91,107]],2.59));break;
 case 'dullerArm':
  side(s=>{many(4,(i,t)=>tube('arm',i%2?0x363037:0x686160,[[s*2,0,4],[s*3,s*(t-.5)*5,47],[s*2,s*(t-.5)*4,97]],[.34,.48,.22]));
   many(6,(i,t)=>spike('arm',0x41393b,[s*2,0,20+11*i],[s*5,-1,14+11*i],.68))});
  fur(0x473c38,23,2,.3,(x,y,z,b)=>b==='hand');break;
 case 'mimicTeeth':
  side(s=>{many(12,(i,t)=>spike('root',0xd9bc8f,[1,11+i*17,s*72],[4,8+i*17,s*(55+5*sin(i))],2.18,2));
   tube('root',wine,path(21,t=>[2,5+210*t,s*(70+sin(t*34)*2)]),1.7)});
  many(12,(i,t)=>spike('root',ivory,[0,216,-60+i*11],[3,199-7*rnd(),-60+i*11],1.82,3));break;
 default:return false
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
  partyhost:[1.97,.39,.99],skinstealer:[2.18,.45,1.16],hound:[.82,.79,1.18],
  smiler:[2.16,.21,1.23],miniMoth:[.016,.096,3.02],deathmoths:[.035,.22,1.34],clump:[.78,.57,.72],
  dullers:[2.45,.30,1.26],jerry:[.075,.34,1.68],facelings:[1.64,.14,1.42],
  wallchild:[1.55,.15,1.39],bursters:[.36,.51,1.56],crawlers:[.39,.68,1.05],
  wretches:[1.56,.4,1.36],windows:[1.49,.49,.48],gentleman:[1.68,.27,1.16],
  deathrats:[.073,.204,3.05],camocrawlers:[1.61,.23,1.41],animations:[1.34,.19,1.06],
  dollface:[.81,.12,1.29],husks:[2.16,.21,1.04],wranglers:[2.24,.34,.54],
  watch:[1.60,.66,.72],screameater:[1.98,.41,.81],balloons:[.31,.21,.83],
  housekeeper:[1.64,.27,1.55],tvheads:[1.74,.2,1.08],mimic:[1.48,.43,.51],
  nightstalker:[1.06,.87,1.21],leggers:[2.10,.40,1.37],wraiths:[1.74,.28,1.19],
  xeroxes:[.33,.2,1.04],partypooper:[1.69,.15,1.12],gamemaster:[1.62,.15,1.37],
  stalkers:[1.66,.155,1.28],goblins:[.43,.18,1.63],shocker:[1.66,.145,1.31],
  seer:[.12,.05,3.9],volts:[1.24,.64,.49],drowners:[1.85,.24,1.18],
  tagalongs:[1.61,.21,1.19],dunks:[.48,.79,.81],bulbbugs:[.92,.43,1.5],
  pirateclark:[2.33,.31,.99],marykline:[1.54,.15,1.36],hazmat:[2.83,.51,.93],
  cameraman:[1.20,.26,1.01],hazmatheadless:[1.18,.79,.89],furniturecrab:[.39,.28,1.02],
  greenlight:[1.46,.21,.48],growth:[.84,.97,.46],redhead:[1.56,.15,1.33],
  transporter:[1.89,.26,1.22],anna:[1.50,.13,1.43],ducks:[.33,.25,1.95],
  spokeslady:[1.57,.15,1.28],chupavidas:[1.84,.17,1.12],leechadders:[.79,.35,1.64],
  scramby:[.84,.48,1.29],elevator:[1.71,.14,.33],headlesshunter:[1.56,.145,1.05],
  dentists:[1.56,.33,1.23],ballexe:[1.32,.34,.67],snatcher:[1.62,.25,.56],
  mib:[1.72,.15,1.27],reviooks:[.81,.91,.74],mother:[1.74,.16,.97],king:[1.95,.235,1],
  memorywyrm:[1.91,.84,.57],livingsheds:[.23,.25,1.49],numbed:[1.60,.35,1.29],
  xmastree:[1.04,.66,.35],mangled:[1.92,.56,.70],puzzlemaker:[1.35,.16,1.26],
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
