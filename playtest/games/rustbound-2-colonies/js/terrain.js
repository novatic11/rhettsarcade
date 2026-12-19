// Pure terrain math for each world: height, slope, blocked ground, features and sun direction.
import { makeNoise3, fbm, ridged, mulberry32 } from './noise.js';
import { WORLDS, worldPosAt } from './data.js';

const D2R = Math.PI / 180;

export function latLonToDir(lat, lon) {
  const la = lat * D2R, lo = lon * D2R;
  return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
}
export function dirToLatLon(d) {
  return { lat: Math.asin(Math.max(-1, Math.min(1, d[1]))) / D2R, lon: Math.atan2(d[0], d[2]) / D2R };
}
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const angleBetween = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b))));

export function slerpDir(a, b, t) {
  const ang = angleBetween(a, b);
  if (ang < 1e-5) return a.slice();
  const s = Math.sin(ang);
  const wa = Math.sin((1 - t) * ang) / s, wb = Math.sin(t * ang) / s;
  return norm([a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb]);
}

// A tangent frame at dir: up = radial, east/north tangents.
export function tangentFrame(dir) {
  const up = dir;
  let ref = Math.abs(up[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0];
  const east = norm(cross(ref, up));
  const north = cross(up, east);
  return { up, east, north };
}

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

export class Terrain {
  constructor(id) {
    const def = WORLDS[id];
    this.id = id;
    this.def = def;
    this.R = def.radius;
    this.style = def.style;
    this.n1 = makeNoise3(def.seed);
    this.n2 = makeNoise3(def.seed + 17);
    this.n3 = makeNoise3(def.seed + 31);
    const rng = mulberry32(def.seed + 99);
    const T = def.terrain;
    this.craters = [];
    for (let i = 0; i < T.craters; i++) {
      const u = rng() * 2 - 1, th = rng() * Math.PI * 2, r = Math.sqrt(1 - u * u);
      const big = rng() < 0.2;
      const ar = (big ? 0.18 + rng() * 0.16 : 0.05 + rng() * 0.09) * (6 / Math.max(5, this.R));
      this.craters.push({ dir: [r * Math.cos(th), u, r * Math.sin(th)], ar, depth: T.craterDepth * (big ? 1.4 : 0.7) * (0.6 + rng() * 0.6) });
    }
    // Features (level ground, vents, anomalies, landing sites).
    this.features = def.features.map((f, i) => ({ ...f, fid: id + ':' + i, dir: latLonToDir(f.lat, f.lon), radius: (f.size || 0.6) }));
    if (def.start) this.startDir = latLonToDir(def.start.lat, def.start.lon);
    // Flatten zones keep landing sites, level ground and vents buildable.
    this.flats = [];
    for (const f of this.features) {
      let r = 0;
      if (f.type === 'site') r = def.style === 'asteroid' ? 2.6 : 2.4;
      else if (f.type === 'flat' || f.type === 'vent') r = f.radius * 1.35;
      if (r) this.flats.push({ dir: f.dir, ang: r / this.R, h: 0 });
    }
    for (const fl of this.flats) fl.h = this.rawRadius(fl.dir);
    // Overlapping flat zones form one level plateau, so they never meet in a step.
    const parent = this.flats.map((_, i) => i);
    const find = i => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    for (let i = 0; i < this.flats.length; i++) for (let j = i + 1; j < this.flats.length; j++) {
      const a = this.flats[i], b = this.flats[j];
      if (Math.acos(Math.min(1, dot(a.dir, b.dir))) < (a.ang + b.ang) * 1.7) parent[find(i)] = find(j);
    }
    const sums = new Map();
    this.flats.forEach((fl, i) => { const r = find(i); const s = sums.get(r) || [0, 0]; s[0] += fl.h; s[1]++; sums.set(r, s); });
    this.flats.forEach((fl, i) => { const s = sums.get(find(i)); fl.h = s[0] / s[1]; });
    // Spin phase: on Cinder the sun starts 35 degrees east of the launchpad, so the morning lasts.
    this._p = [0, 0, 0];
    const sw = this.sunWorldAt(0);
    this.sunWorld = sw;
    const lw = Math.atan2(sw[0], sw[2]);
    this.spin0 = def.start ? lw - (def.start.lon + 40) * D2R : lw - 0.6;
  }

  spinAngle(t) { return this.spin0 + (Math.PI * 2 * t) / this.def.day; }

  // Direction to Helios in system space. Moons move, so theirs changes as they orbit.
  sunWorldAt(t) {
    if (!this.def.orbit && this.sunWorld) return this.sunWorld;
    const p = worldPosAt(this.id, t, this._p);
    return norm([-p[0], -p[1], -p[2]]);
  }

  sunLocal(t) {
    const th = -this.spinAngle(t), c = Math.cos(th), s = Math.sin(th), w = this.sunWorldAt(t);
    return [w[0] * c + w[2] * s, w[1], -w[0] * s + w[2] * c];
  }

  // Sunlight factor 0..1 at a surface direction.
  sunFactor(dir, t) {
    const d = dot(dir, this.sunLocal(t));
    return Math.max(0, Math.min(1, d * 1.15 + 0.12));
  }

  baseShape(d) {
    const T = this.def.terrain;
    if (!T.lumpy) return this.R;
    const n = fbm(this.n3, d[0] * 0.9, d[1] * 0.9 + 3, d[2] * 0.9, 3);
    const m = fbm(this.n3, d[0] * 2.1 + 7, d[1] * 2.1, d[2] * 2.1, 2);
    return this.R * (1 + T.lumpy * n + T.lumpy * 0.35 * m);
  }

  rawRadius(d) {
    const T = this.def.terrain;
    const f = T.freq * 2.2;
    let h = T.amp * fbm(this.n1, d[0] * f, d[1] * f, d[2] * f, T.octaves);
    if (T.ridge) h += T.ridge * (ridged(this.n2, d[0] * f * 0.7, d[1] * f * 0.7, d[2] * f * 0.7, 4) - 0.35);
    for (const c of this.craters) {
      const cd = dot(d, c.dir);
      if (cd < 0.75) continue;
      const a = Math.acos(Math.min(1, cd)) / c.ar;
      if (a > 1.8) continue;
      const bowl = a < 1 ? -c.depth * (1 - a * a) : 0;
      const rim = c.depth * 0.4 * Math.exp(-((a - 1) * (a - 1)) / 0.07);
      h += bowl + rim;
    }
    if (T.terrace) {
      // Mesas: flat shelves joined by short cliffs.
      const f = h / T.terrace, fl = Math.floor(f);
      h = (fl + smoothstep(0.3, 0.7, f - fl)) * T.terrace;
    }
    if (this.style === 'icy') {
      const c = this.crevasse(d);
      if (c < 1) h -= (1 - c) * 0.35;
    }
    if (this.style === 'volcanic') {
      const l = this.lavaValue(d);
      if (l < 1) h = h * l + (-0.18) * (1 - l);
    }
    return this.baseShape(d) + h;
  }

  // 0 inside a crevasse, 1 outside.
  crevasse(d) {
    const w = 0.35 * this.n3(d[0] * 2, d[1] * 2, d[2] * 2);
    const v = Math.abs(this.n2(d[0] * 2.6 + w, d[1] * 2.6 - w, d[2] * 2.6 + w * 0.5));
    return smoothstep(0.02, 0.07, v);
  }

  // 0 in a lava river, 1 on rock.
  lavaValue(d) {
    const w = 0.5 * this.n3(d[0] * 1.5, d[1] * 1.5, d[2] * 1.5);
    const v = Math.abs(fbm(this.n2, d[0] * 1.7 + w, d[1] * 1.7, d[2] * 1.7 - w, 3));
    return smoothstep(0.035, 0.085, v);
  }

  flatWeight(d) {
    let best = 0, h = 0;
    for (const fl of this.flats) {
      const cd = dot(d, fl.dir);
      if (cd < 0.5) continue;
      const a = Math.acos(Math.min(1, cd));
      const w = smoothstep(fl.ang * 1.7, fl.ang * 0.85, a);
      if (w > best) { best = w; h = fl.h; }
    }
    return { w: best, h };
  }

  // Radial distance of the surface along unit direction d.
  radiusAt(d) {
    const raw = this.rawRadius(d);
    const fw = this.flatWeight(d);
    if (fw.w <= 0) return raw;
    return raw * (1 - fw.w) + fw.h * fw.w;
  }

  surfacePoint(d, lift = 0) {
    const r = this.radiusAt(d) + lift;
    return [d[0] * r, d[1] * r, d[2] * r];
  }

  // Unblocked amount 0..1 (used for coloring) and reason when blocked.
  blockedAt(d) {
    const fw = this.flatWeight(d);
    if (fw.w > 0.5) return null;
    if (this.style === 'icy' && this.crevasse(d) < 0.6) return 'Crevasse: the ice here is too unstable';
    if (this.style === 'volcanic' && this.lavaValue(d) < 0.7) return 'Lava flow: nothing can be built here';
    return null;
  }

  // Surface steepness at d over a footprint radius (world units). Returns rise/run.
  slopeAt(d, radius) {
    const { east, north } = tangentFrame(d);
    const rc = this.radiusAt(d);
    let maxDev = 0;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const off = radius / this.R;
      const p = norm([
        d[0] + (east[0] * Math.cos(a) + north[0] * Math.sin(a)) * off,
        d[1] + (east[1] * Math.cos(a) + north[1] * Math.sin(a)) * off,
        d[2] + (east[2] * Math.cos(a) + north[2] * Math.sin(a)) * off,
      ]);
      maxDev = Math.max(maxDev, Math.abs(this.radiusAt(p) - rc));
    }
    return maxDev / Math.max(0.2, radius);
  }

  // Ray against the implicit surface (ray in planet-local space). Returns {dir, point, t} or null.
  raycast(origin, direction, maxT = 1e4) {
    const o = origin, v = norm(direction);
    // Bounding sphere test.
    const Rmax = this.R * (1 + (this.def.terrain.lumpy || 0) * 1.6) + 1.2;
    const b = dot(o, v), c = dot(o, o) - Rmax * Rmax;
    const disc = b * b - c;
    if (disc < 0) return null;
    let t = Math.max(0, -b - Math.sqrt(disc));
    const tEnd = Math.min(maxT, -b + Math.sqrt(disc));
    const f = tt => {
      const p = [o[0] + v[0] * tt, o[1] + v[1] * tt, o[2] + v[2] * tt];
      const l = len(p);
      return l - this.radiusAt([p[0] / l, p[1] / l, p[2] / l]);
    };
    let prevT = t, prev = f(t);
    if (prev < 0) return null;
    const step0 = this.R * 0.02;
    while (t < tEnd) {
      const step = Math.max(step0 * 0.25, Math.min(step0 * 4, prev * 0.6));
      t += step;
      const cur = f(t);
      if (cur < 0) {
        let lo = prevT, hi = t;
        for (let i = 0; i < 18; i++) {
          const mid = (lo + hi) / 2;
          if (f(mid) < 0) hi = mid; else lo = mid;
        }
        const p = [o[0] + v[0] * hi, o[1] + v[1] * hi, o[2] + v[2] * hi];
        return { dir: norm(p), point: p, t: hi };
      }
      prevT = t; prev = cur;
    }
    return null;
  }

  // Sample a surface path along great circles through dirs. Returns {points, dirs, length, blocked}.
  surfacePath(dirs, lift = 0.07, spacing = 0.18) {
    const points = [], outDirs = [];
    let blocked = null;
    for (let s = 0; s < dirs.length - 1; s++) {
      const a = dirs[s], b = dirs[s + 1];
      const arc = angleBetween(a, b) * this.R;
      const n = Math.max(2, Math.ceil(arc / spacing));
      for (let i = s === 0 ? 0 : 1; i <= n; i++) {
        const d = slerpDir(a, b, i / n);
        outDirs.push(d);
        points.push(this.surfacePoint(d, lift));
        if (!blocked && i > 0 && i < n) {
          const r = this.blockedAt(d);
          if (r) blocked = r;
        }
      }
    }
    let length = 0;
    for (let i = 1; i < points.length; i++) length += len(sub(points[i], points[i - 1]));
    return { points, dirs: outDirs, length, blocked };
  }
}

const cache = {};
export function terrainOf(id) { return cache[id] || (cache[id] = new Terrain(id)); }
