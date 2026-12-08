/* eslint-disable */
(() => {
const { W, H, TAU } = L;
const at = (c, x, y, a, s, fn) => { c.save(); c.translate(x, y); c.rotate(a || 0); if (s) c.scale(s, s); fn(c); c.restore(); };
const star5 = (c, x, y, R, r0 = 0.45) => { c.moveTo(x, y - R); for (let k = 1; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? R * r0 : R; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); };
L.star5 = star5;

// ───────────────────────── Ricochet Club ─────────────────────────
ART['ricochet-club'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#120a08', '#24140e', '#1a0e0a']));
  for (let x = 0; x < W; x += 90) { c.fillStyle = L.lin(c, x, 0, x + 90, 0, ['#2a160e', '#3a2014', '#24120a']); c.fillRect(x, 0, 88, 340); }
  for (const x of [230, 1050]) { c.fillStyle = '#1a0e08'; c.fillRect(x - 70, 80, 140, 180); c.strokeStyle = '#c8963a'; c.lineWidth = 6; c.strokeRect(x - 70, 80, 140, 180); c.fillStyle = L.lin(c, 0, 80, 0, 260, ['#3a5a3a', '#1a2a1a']); c.fillRect(x - 60, 90, 120, 160); }
  // pendant lamp
  c.strokeStyle = '#2a1a10'; c.lineWidth = 3; c.beginPath(); c.moveTo(640, 0); c.lineTo(640, 70); c.stroke();
  c.beginPath(); L.poly(c, [[540, 110], [740, 110], [690, 60], [590, 60]]); c.fillStyle = L.lin(c, 0, 60, 0, 110, ['#2a5a3a', '#123a22']); c.fill(); c.strokeStyle = '#d8a84a'; c.lineWidth = 3; c.stroke();
  L.eglow(c, 640, 112, 100, 10, '#fff0c0', 1); L.cone(c, 640, 110, 640, 760, 100, 640, '#ffe8b0', 0.22, 20);
  const V = L.v, cam = L.camera({ pos: [0, 5.2, -6.5], target: [0, 0, 4.8], fov: 52 });
  const S = L.scene(cam, { light: [0, 1, -0.2], ambient: 0.5 });
  const tw = 8.4, td = 11;
  S.face([[-tw, 0, 0], [-tw, 0, td], [tw, 0, td], [tw, 0, 0]].map(p => p), '#1f7a4a', { flat: true });
  const rail = { top: '#c8963a', side: '#6a3a1a', bottom: '#2a140a' };
  S.rbox([0, 0.3, -0.45], [tw * 2 + 1.8, 0.6, 0.9], [0, 0, 0], rail); S.rbox([0, 0.3, td + 0.45], [tw * 2 + 1.8, 0.6, 0.9], [0, 0, 0], rail);
  S.rbox([-tw - 0.45, 0.3, td / 2], [0.9, 0.6, td], [0, 0, 0], rail); S.rbox([tw + 0.45, 0.3, td / 2], [0.9, 0.6, td], [0, 0, 0], rail);
  S.rbox([-3.2, 0.35, 6.6], [2.6, 0.7, 0.6], [0, 0.5, 0], { top: '#e8f4ff', side: '#9ad0ff', bottom: '#4a7aa8' }, { alpha: 0.7 });
  S.rbox([4.4, 0.3, 3.4], [0.5, 0.6, 2.4], [0, -0.3, 0], { top: '#ffd36a', side: '#c88a2a', bottom: '#6a4a10' });
  S.draw(c);
  // felt texture + vignette under the lamp
  const felt = [[-tw, 0, 0], [-tw, 0, td], [tw, 0, td], [tw, 0, 0]].map(cam.P);
  c.save(); c.beginPath(); L.poly(c, felt.map(p => [p[0], p[1]])); c.clip();
  for (let k = 0; k < 2500; k++) { c.fillStyle = L.rgba(r() < 0.5 ? '#3a9a5a' : '#0e4a2a', 0.25); c.fillRect(r() * W, 260 + r() * 540, 2, 2); }
  L.eglow(c, 640, 520, 520, 260, '#ffe8a0', 0.25);
  c.restore();
  const Pf = (x, z, y = 0.02) => cam.P([x, y, z]);
  // pockets
  for (const [x, z] of [[-tw, 0], [tw, 0], [-tw, td], [tw, td], [0, td]]) { const p = Pf(x, z); const s = cam.scale(p[2]) * 0.5; c.beginPath(); c.ellipse(p[0], p[1], s, s * 0.45, 0, 0, TAU); c.fillStyle = '#050302'; c.fill(); }
  // gravity well
  const gw = Pf(2.4, 8.2); c.save(); c.translate(gw[0], gw[1]); c.scale(1, 0.42); for (let k = 0; k < 7; k++) { c.strokeStyle = L.rgba('#b07bff', 0.75 - k * 0.09); c.lineWidth = 3; c.beginPath(); for (let t = 0; t < TAU * 1.6; t += 0.1) { const rr = 10 + t * 18 + k * 4; c.lineTo(Math.cos(t + k * 0.9) * rr, Math.sin(t + k * 0.9) * rr); } c.stroke(); } c.restore(); L.glow(c, gw[0], gw[1], 90, '#b07bff', 0.6);
  // portals
  const portal = (x, z, col) => { const p = Pf(x, z, 0.5), s = cam.scale(p[2]) * 0.7; L.glow(c, p[0], p[1], s * 2.4, col, 0.7); c.save(); c.translate(p[0], p[1]); c.strokeStyle = L.shade(col, 0.4); c.lineWidth = s * 0.18; c.shadowColor = col; c.shadowBlur = 24; c.beginPath(); c.ellipse(0, 0, s * 0.55, s, 0, 0, TAU); c.stroke(); c.fillStyle = L.rgba(col, 0.35); c.fill(); c.restore(); };
  portal(-5.8, 9.2, '#36c8ff'); portal(5.6, 2.2, '#ff8a3a');
  // bumpers
  for (const [x, z, col] of [[-1.4, 3.4, '#ff4f7a'], [0.8, 5.4, '#ffd34a'], [-5, 3.2, '#36d0ff']]) { const p = Pf(x, z), s = cam.scale(p[2]) * 0.55; c.beginPath(); c.ellipse(p[0], p[1], s, s * 0.45, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.4)'; c.fill(); c.fillStyle = L.lin(c, p[0] - s, 0, p[0] + s, 0, [L.shade(col, -0.4), L.shade(col, 0.3), L.shade(col, -0.5)]); c.fillRect(p[0] - s, p[1] - s * 0.8, s * 2, s * 0.8); c.beginPath(); c.ellipse(p[0], p[1] - s * 0.8, s, s * 0.45, 0, 0, TAU); c.fillStyle = L.shade(col, 0.4); c.fill(); L.glow(c, p[0], p[1] - s * 0.8, s * 1.6, col, 0.55); }
  // glass shards from a block that just shattered
  const gb = Pf(-3.2, 6.6, 0.6); L.glow(c, gb[0], gb[1], 80, '#cfeaff', 0.6);
  for (let k = 0; k < 24; k++) { const a = r() * TAU, d = r.range(20, 110); at(c, gb[0] + Math.cos(a) * d, gb[1] + Math.sin(a) * d * 0.6 - 20, r() * TAU, 1, c => { c.beginPath(); L.poly(c, [[0, -r.range(6, 14)], [r.range(4, 10), r.range(2, 8)], [-r.range(4, 10), r.range(2, 8)]]); c.fillStyle = 'rgba(220,240,255,0.75)'; c.fill(); }); }
  // stars to collect
  for (const [x, z, got] of [[-6.4, 6, true], [3.6, 9.6, false], [6.6, 5.6, false]]) { const p = Pf(x, z, 1.0), s = cam.scale(p[2]) * 0.45; L.glow(c, p[0], p[1], s * 3, '#ffd34a', got ? 0.25 : 0.75); c.beginPath(); star5(c, p[0], p[1], s); c.fillStyle = got ? 'rgba(255,220,120,0.35)' : L.rad(c, p[0], p[1] - s * 0.3, s * 1.2, ['#fffbe0', '#ffd34a', '#c88a10']); c.fill(); }
  // the marble's path: banks off rails, through portals, curving round the well
  const path = [[1.5, 0.6], [-1.4, 2.9], [-7.9, 6.2], [-5.8, 9.2]]; const path2 = [[5.6, 2.2], [7.9, 4.0], [3.8, 7.2], [2.0, 9.0], [0.4, 10.9]];
  const drawTrail = (pts, col) => { const sm = []; for (let i = 0; i < pts.length - 1; i++) for (let t = 0; t <= 1; t += 0.05) sm.push(Pf(L.lerp(pts[i][0], pts[i + 1][0], t), L.lerp(pts[i][1], pts[i + 1][1], t), 0.35)); c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round'; for (const [w, a, b] of [[22, 0.25, 8], [8, 0.8, 0], [3, 1, 0]]) { c.filter = b ? `blur(${b}px)` : 'none'; c.strokeStyle = w === 3 ? '#ffffff' : L.rgba(col, a); c.lineWidth = w; c.beginPath(); sm.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); } c.restore(); for (const p of pts.slice(1, -1)) { const q = Pf(p[0], p[1], 0.35); burst(c, r, q[0], q[1], 30, [col, '#ffffff'], { rays: 8, sparks: 14 }); } };
  drawTrail(path, '#7ad8ff'); drawTrail(path2, '#ffb36a');
  const mp = Pf(0.4, 10.9, 0.35);
  const m0 = Pf(1.5, 0.6, 0.4); L.glow(c, m0[0], m0[1], 120, '#ffffff', 0.5);
  L.sphere(c, m0[0], m0[1] - 24, 30, { base: '#e8f0ff', spec: 1, detail: (c, x, y, rad) => { c.fillStyle = L.lin(c, x - rad, y, x + rad, y, ['#ff4f7a', '#ffd34a', '#36d0ff']); c.globalAlpha = 0.45; c.beginPath(); c.ellipse(x, y, rad, rad * 0.35, 0.6, 0, TAU); c.fill(); c.globalAlpha = 1; } });
  L.glow(c, mp[0], mp[1], 40, '#ffb36a', 0.8);
  L.finish(c, r, { bloom: 0.5, vignette: 0.65, grain: 5 });
};
const burst = (...a) => L.burst(...a);

// ───────────────────────── Laserline ─────────────────────────
ART['laserline'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#05060e', '#0b0f22', '#0a0c18']));
  const cam = L.camera({ pos: [0, 9, -9.5], target: [0, 0, 2.2], fov: 52 });
  const S = L.scene(cam, { light: [0.3, 1, -0.3], ambient: 0.55, fog: '#05060e', fogNear: 12, fogFar: 34 });
  const N = 7, tile = 1.6;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = (i - (N - 1) / 2) * tile, z = (j - (N - 1) / 2) * tile + 2; S.rbox([x, -0.15, z], [tile - 0.08, 0.3, tile - 0.08], [0, 0, 0], { top: (i + j) % 2 ? '#1a2038' : '#151a30', side: '#0a0d18' }, { stroke: 'rgba(120,150,255,0.22)', lw: 1 }); }
  const G = (i, j) => [(i - (N - 1) / 2) * tile, 0, (j - (N - 1) / 2) * tile + 2];
  const mirrors = [[1, 1, 1], [1, 5, -1], [4, 5, 1], [4, 2, -1], [6, 2, 1]];
  for (const [i, j, d] of mirrors) { const p = G(i, j); S.rbox([p[0], 0.15, p[2]], [0.7, 0.3, 0.7], [0, 0, 0], '#3a4060'); S.rbox([p[0], 0.85, p[2]], [1.3, 1.1, 0.12], [0, d * Math.PI / 4, 0], { side: '#cfe6ff', front: '#9fc8ff', back: '#9fc8ff', top: '#e8f4ff' }, { stroke: 'rgba(220,240,255,0.9)', lw: 1.5 }); }
  const emitter = G(-1, 1), recv = [G(1, 7), G(7, 2), G(4, -1)];
  S.rbox([emitter[0] + 0.4, 0.6, emitter[2]], [1.0, 1.0, 1.0], [0, 0, 0], { top: '#3a3a4a', side: '#22222e', front: '#22222e' });
  for (const p of recv) S.rbox([p[0], 0.5, p[2]], [0.9, 1.0, 0.9], [0, 0, 0], { top: '#2a4a3a', side: '#1a2a24' });
  S.draw(c);
  // the beam
  const pts = [[emitter[0] + 0.9, 0.85, emitter[2]], ...[[1, 1], [1, 5], [4, 5], [4, 2], [6, 2]].map(([i, j]) => { const p = G(i, j); return [p[0], 0.85, p[2]]; }), [G(7, 2)[0], 0.85, G(7, 2)[2]]];
  const sp = pts.map(cam.P);
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [w, col, a, b] of [[70, '#ff2a6a', 0.12, 24], [26, '#ff2a6a', 0.5, 8], [9, '#ff6a9a', 0.95, 0], [3, '#ffffff', 1, 0]]) { c.filter = b ? `blur(${b}px)` : 'none'; c.strokeStyle = L.rgba(col, a); c.lineWidth = w; c.beginPath(); sp.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); }
  c.restore();
  for (const p of sp.slice(1, -1)) { L.glow(c, p[0], p[1], 70, '#ff5a8a', 0.8); L.glow(c, p[0], p[1], 16, '#ffffff', 1); }
  // beam reflection haze on the floor
  for (const p of pts) { const q = cam.P([p[0], 0.01, p[2]]); L.eglow(c, q[0], q[1], 70, 22, '#ff2a6a', 0.3); }
  const e = cam.P([emitter[0] + 0.9, 0.85, emitter[2]]); L.glow(c, e[0], e[1], 50, '#ffffff', 1);
  // receivers: two lit, one waiting
  recv.forEach((p, k) => { const q = cam.P([p[0], 1.05, p[2]]), on = k < 2, col = on ? '#3fff9a' : '#3a5aff'; L.glow(c, q[0], q[1], on ? 130 : 60, col, on ? 0.8 : 0.4); c.beginPath(); c.arc(q[0], q[1], 14, 0, TAU); c.fillStyle = on ? '#e8fff0' : '#6a7aff'; c.fill(); if (on) L.cone(c, q[0], q[1], q[0], q[1] - 360, 10, 50, col, 0.25, 10); });
  { const q = cam.P(pts[pts.length - 1]); L.glow(c, q[0], q[1], 160, '#3fff9a', 0.6); }
  // the hand turning a mirror (rotation arcs)
  const m = cam.P([G(4, 2)[0], 1.7, G(4, 2)[2]]);
  c.save(); c.translate(m[0], m[1]); c.scale(1, 0.4); c.strokeStyle = 'rgba(200,230,255,0.8)'; c.lineWidth = 4; c.setLineDash([10, 8]); c.beginPath(); c.arc(0, 0, 70, -2.6, -0.5); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(200,230,255,0.9)'; c.beginPath(); L.poly(c, [[Math.cos(-0.5) * 70 + 10, Math.sin(-0.5) * 70 - 2], [Math.cos(-0.5) * 70 - 14, Math.sin(-0.5) * 70 - 14], [Math.cos(-0.5) * 70 - 4, Math.sin(-0.5) * 70 + 16]]); c.fill(); c.restore();
  L.sparks(c, r, 140, { color: '#ff8ab0', size: [0.6, 1.6], glow: 2, a: 0.45 });
  L.finish(c, r, { bloom: 0.65, vignette: 0.6, grain: 5, saturate: 1.1 });
};

// ───────────────────────── Afterimage ─────────────────────────
function bot(c, x, y, s, { body = '#f0ecff', visor = '#2a1a4a', eye = '#7affe0', a = 1, ghost = false, step = 0 } = {}) {
  c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(s, s);
  if (ghost) { c.globalCompositeOperation = 'lighter'; }
  const col = ghost ? '#5ae8ff' : body;
  c.lineCap = 'round'; c.strokeStyle = ghost ? L.rgba('#5ae8ff', 0.7) : '#8a80b8'; c.lineWidth = 16;
  c.beginPath(); c.moveTo(-14, 30); c.lineTo(-20 - step * 16, 72); c.moveTo(14, 30); c.lineTo(20 + step * 16, 72); c.stroke();
  c.beginPath(); c.moveTo(-36, -6); c.lineTo(-52 - step * 10, 30); c.moveTo(36, -6); c.lineTo(52 + step * 10, 30); c.stroke();
  const torso = c2 => c2.roundRect(-40, -40, 80, 80, 26);
  if (ghost) { c.beginPath(); torso(c); c.fillStyle = L.rgba(col, 0.35); c.fill(); c.strokeStyle = L.rgba('#bff8ff', 0.8); c.lineWidth = 3; c.stroke(); }
  else L.shape(c, torso, L.lin(c, -40, -40, 40, 40, ['#ffffff', body, '#8a80b8']), { rim: [-6, 4, '#7affe0', 0.9], shadow: [8, -8, '#3a2a6a', 0.5, 6] });
  const head = c2 => c2.roundRect(-46, -112, 92, 70, 30);
  if (ghost) { c.beginPath(); head(c); c.fillStyle = L.rgba(col, 0.35); c.fill(); c.strokeStyle = L.rgba('#bff8ff', 0.8); c.lineWidth = 3; c.stroke(); }
  else L.shape(c, head, L.lin(c, -46, -112, 46, -42, ['#ffffff', body, '#8a80b8']), { rim: [-6, 4, '#7affe0', 0.9] });
  c.beginPath(); c.roundRect(-34, -96, 68, 36, 14); c.fillStyle = ghost ? L.rgba('#0a2a3a', 0.4) : visor; c.fill();
  for (const ex of [-14, 14]) { c.beginPath(); c.ellipse(ex, -78, 6, 9, 0, 0, TAU); c.fillStyle = eye; c.shadowColor = eye; c.shadowBlur = 14; c.fill(); c.shadowBlur = 0; }
  c.restore();
}
ART['afterimage'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#0d0620', '#1a0c3a', '#24104a']));
  const cam = L.camera({ pos: [0, 10, -8.5], target: [0, 0, 3.2], fov: 52 });
  const S = L.scene(cam, { light: [-0.3, 1, -0.4], ambient: 0.55, fog: '#120830', fogNear: 12, fogFar: 32 });
  const tile = 1.5, G = (i, j) => [(i - 4) * tile, 0, (j - 3) * tile + 3];
  const walls = new Set(['2,4', '3,4', '5,1', '5,2', '6,5', '1,1']);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const [x, , z] = G(i, j), key = i + ',' + j; if (walls.has(key)) S.rbox([x, 0.9, z], [tile - 0.04, 1.8, tile - 0.04], [0, 0, 0], { top: '#5a3aa8', side: '#3a2478', front: '#2e1c60' }, { stroke: 'rgba(200,170,255,0.35)', lw: 1 }); else S.rbox([x, -0.1, z], [tile - 0.06, 0.2, tile - 0.06], [0, 0, 0], { top: (i + j) % 2 ? '#2a1a5a' : '#24164e', side: '#120a28' }, { stroke: 'rgba(170,140,255,0.25)', lw: 1 }); }
  // door at the back wall
  const [dx, , dz] = G(7, 6);
  S.rbox([dx, 1.4, dz + 0.4], [1.6, 2.8, 0.2], [0, 0, 0], { front: '#ffd8a0', side: '#5a3a2a', back: '#ffd8a0' }, { emissive: true });
  for (const sx of [-1, 1]) S.rbox([dx + sx * 0.95, 1.5, dz + 0.4], [0.3, 3.0, 0.4], [0, 0, 0], '#4a2e90');
  S.draw(c);
  const dp = cam.P([dx, 1.4, dz + 0.3]); L.glow(c, dp[0], dp[1], 200, '#ffcf8a', 0.6); L.cone(c, dp[0], dp[1], dp[0] - 40, dp[1] + 360, 40, 160, '#ffd8a0', 0.22, 16);
  // pressure switches
  const sw = [[2, 2, true], [6, 3, false]];
  for (const [i, j, on] of sw) { const p = cam.P(G(i, j)), s = cam.scale(p[2]) * 0.6; c.save(); c.translate(p[0], p[1]); c.scale(1, 0.45); c.beginPath(); c.arc(0, 0, s, 0, TAU); c.fillStyle = on ? '#3fffc8' : '#4a3a8a'; c.shadowColor = on ? '#3fffc8' : 'transparent'; c.shadowBlur = 30; c.fill(); c.restore(); if (on) L.glow(c, p[0], p[1], s * 3, '#3fffc8', 0.6); }
  // recorded path (dotted) with echoes along it
  const route = [[0, 6], [0, 4], [2, 4], [2, 2], [4, 2], [4, 0], [7, 0], [7, 3], [7, 5]].map(([i, j]) => G(i, j));
  c.save(); c.setLineDash([2, 14]); c.lineCap = 'round'; c.strokeStyle = 'rgba(120,240,255,0.8)'; c.lineWidth = 6; c.beginPath(); route.forEach((p, k) => { const q = cam.P([p[0], 0.05, p[2]]); k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.stroke(); c.restore();
  // timeline record ring
  c.save(); c.translate(1140, 110); c.strokeStyle = 'rgba(255,255,255,0.15)'; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, 54, 0, TAU); c.stroke(); c.strokeStyle = '#5ae8ff'; c.shadowColor = '#5ae8ff'; c.shadowBlur = 20; c.beginPath(); c.arc(0, 0, 54, -Math.PI / 2, Math.PI * 0.9); c.stroke(); c.shadowBlur = 0; c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.fillStyle = '#ff3a6a'; c.fill(); L.glow(c, 0, 0, 40, '#ff3a6a', 0.6); c.restore();
  const place = (i, j, opts) => { const p = cam.P(G(i, j)); bot(c, p[0], p[1] - cam.scale(p[2]) * 0.85, cam.scale(p[2]) * 0.011, opts); };
  place(2, 2, { ghost: true, a: 0.8 });
  place(0, 5, { ghost: true, a: 0.3, step: 1 }); place(1, 4, { ghost: true, a: 0.4, step: -1 }); place(3, 2, { ghost: true, a: 0.45, step: 1 }); place(4, 1, { ghost: true, a: 0.55, step: -1 });
  place(5, 0, { ghost: true, a: 0.65, step: 1 }); place(7, 1, { ghost: true, a: 0.7, step: -1 });
  place(7, 3, { step: 1 });
  L.sparks(c, r, 80, { color: '#a8f4ff', size: [0.8, 2], glow: 3, a: 0.5 });
  L.finish(c, r, { bloom: 0.55, vignette: 0.6, grain: 5 });
};
})();
