// Orbit camera: a free trackball around the focused world (any side, including the underside),
// a system map when zoomed out, ship following, and smooth flights between them.
import * as THREE from '../vendor/three.min.js';
import { WORLDS } from './data.js';
import { terrainOf } from './terrain.js';

const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
const AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const SYSTEM_CENTER = new THREE.Vector3(220, 0, 80);

export class CameraRig {
  constructor(camera, worldGroups) {
    this.camera = camera;
    this.groups = worldGroups; // id -> THREE.Group
    this.mode = 'planet';
    this.world = 'cinder';
    this.q = new THREE.Quaternion();
    this.alt = 9;
    this.altTarget = 9;
    this.userTilt = 0;
    this.outPush = 0;
    this.sys = { target: SYSTEM_CENTER.clone(), targetGoal: SYSTEM_CENTER.clone(), yaw: 0.6, pitch: 0.75, dist: 600, distGoal: 600 };
    this.follow = null; // {get: () => Vector3, dist}
    this.trans = null;
    this.pose = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
    this.onModeChange = null;
    this.shake = 0;
  }

  limits(world = this.world) { const R = WORLDS[world].radius; return { min: 1.3, max: R * 3.4 }; }

  // Point the trackball at a planet-local direction.
  lookAtDir(dir, alt) {
    const n = new THREE.Vector3(...dir).normalize();
    // Keep "north" up on screen where possible.
    let up = new THREE.Vector3(0, 1, 0);
    if (Math.abs(n.dot(up)) > 0.95) up = new THREE.Vector3(0, 0, -1);
    const x = new THREE.Vector3().crossVectors(up, n).normalize();
    const y = new THREE.Vector3().crossVectors(n, x).normalize();
    _m.makeBasis(x, y, n);
    this.q.setFromRotationMatrix(_m);
    if (alt !== undefined) { this.alt = alt; this.altTarget = alt; }
  }

  focusDir() { return _v.set(0, 0, 1).applyQuaternion(this.q).clone(); }

  startTransition(dur = 1.1) {
    this.trans = { t: 0, dur, from: { pos: this.camera.position.clone(), quat: this.camera.quaternion.clone() } };
  }

  goPlanet(world, dir, alt) {
    const changed = this.mode !== 'planet' || world !== this.world;
    this.startTransition(changed ? (world !== this.world && this.mode === 'planet' ? 1.8 : 1.3) : 0.6);
    this.mode = 'planet';
    this.world = world;
    this.follow = null;
    this.outPush = 0;
    if (dir) this.lookAtDir(dir, alt ?? Math.min(this.limits(world).max * 0.8, WORLDS[world].radius * 1.4));
    else if (alt !== undefined) { this.alt = alt; this.altTarget = alt; }
    else if (changed) { this.alt = this.altTarget = WORLDS[world].radius * 1.6; }
    this.onModeChange && this.onModeChange();
  }

  goSystem(target) {
    this.startTransition(1.4);
    this.mode = 'system';
    this.follow = null;
    if (target) this.sys.targetGoal.copy(target); else this.sys.targetGoal.copy(SYSTEM_CENTER);
    this.sys.distGoal = target ? 120 : 600;
    this.onModeChange && this.onModeChange();
  }

  followShip(get, dist = 9) {
    this.startTransition(1.2);
    this.mode = 'follow';
    this.follow = { get, dist, distGoal: dist, yaw: 0.8, pitch: 0.45 };
    this.onModeChange && this.onModeChange();
  }

  // Circle a station from above its world. get: () => {pos, center, radius}, all in world space.
  viewStation(world, get, dist = 8) {
    this.startTransition(1.5);
    this.mode = 'follow';
    this.world = world;
    this.follow = { get: () => { const g = get(); return g && g.pos; }, info: get, station: world, dist, distGoal: dist, yaw: 0.55, pitch: 0.6 };
    this.onModeChange && this.onModeChange();
  }

  // Input ----------
  drag(dx, dy, h, button) {
    if (this.mode === 'planet') {
      if (button === 2) {
        _q.setFromAxisAngle(AX.z, dx * 0.006);
        this.q.multiply(_q);
        this.userTilt = Math.max(-0.8, Math.min(0.6, this.userTilt + dy * 0.004));
        return;
      }
      const R = WORLDS[this.world].radius;
      const dist = this.eyeDist();
      const k = (0.83 * dist) / (h * R);
      _q.setFromAxisAngle(AX.y, -dx * k); this.q.multiply(_q);
      _q.setFromAxisAngle(AX.x, -dy * k); this.q.multiply(_q);
      this.q.normalize();
    } else if (this.mode === 'system') {
      this.sys.yaw -= dx * 0.005;
      this.sys.pitch = Math.max(-1.45, Math.min(1.45, this.sys.pitch + dy * 0.004));
    } else if (this.mode === 'follow') {
      this.follow.yaw -= dx * 0.006;
      this.follow.pitch = Math.max(-1.4, Math.min(1.4, this.follow.pitch + dy * 0.005));
    }
  }

  // Returns 'system' when zooming out should open the system map.
  zoom(delta) {
    if (this.mode === 'planet') {
      const L = this.limits();
      const f = Math.exp(delta * 0.0011);
      if (this.altTarget >= L.max - 1e-3 && delta > 0) {
        this.outPush += delta;
        if (this.outPush > 500) { this.outPush = 0; return 'system'; }
        return null;
      }
      this.outPush = 0;
      this.altTarget = Math.max(L.min, Math.min(L.max, this.altTarget * f));
    } else if (this.mode === 'system') {
      this.sys.distGoal = Math.max(40, Math.min(1100, this.sys.distGoal * Math.exp(delta * 0.0012)));
      if (delta < 0 && this.sys.distGoal <= 40.5) return 'enter';
    } else if (this.mode === 'follow') {
      this.follow.distGoal = Math.max(2.5, Math.min(this.follow.station ? 30 : 80, this.follow.distGoal * Math.exp(delta * 0.0012)));
    }
    return null;
  }

  eyeDist() { return this.alt; }

  autoTilt() {
    const R = WORLDS[this.world].radius;
    const a = this.alt;
    const k = Math.max(0, Math.min(1, (a - 1.5) / (R * 1.5)));
    const base = 1.05 * (1 - k * k * (3 - 2 * k));
    return Math.max(0, Math.min(1.3, base + this.userTilt * (1 - k * 0.5)));
  }

  // Planet-local camera pose -> world pose.
  planetPose(out) {
    const t = terrainOf(this.world);
    const grp = this.groups[this.world];
    const n = _v.set(0, 0, 1).applyQuaternion(this.q);
    const u = _v2.set(0, 1, 0).applyQuaternion(this.q);
    const nArr = [n.x, n.y, n.z];
    const F = n.clone().multiplyScalar(t.radiusAt(nArr));
    const tau = this.autoTilt();
    const back = n.clone().multiplyScalar(Math.cos(tau)).addScaledVector(u, -Math.sin(tau));
    const camUp = u.clone().multiplyScalar(Math.cos(tau)).addScaledVector(n, Math.sin(tau));
    const dist = this.eyeDist();
    const local = F.clone().addScaledVector(back, dist);
    // Keep the camera above hills.
    const ll = local.length();
    const ground = t.radiusAt([local.x / ll, local.y / ll, local.z / ll]) + 0.45;
    if (ll < ground) local.multiplyScalar(ground / ll);
    const lookDir = F.clone().sub(local).normalize();
    const Z = lookDir.clone().negate();
    const X = new THREE.Vector3().crossVectors(camUp, Z).normalize();
    const Y = new THREE.Vector3().crossVectors(Z, X).normalize();
    _m.makeBasis(X, Y, Z);
    const qLocal = new THREE.Quaternion().setFromRotationMatrix(_m);
    grp.updateMatrixWorld();
    out.pos.copy(local).applyMatrix4(grp.matrixWorld);
    out.quat.copy(grp.quaternion).multiply(qLocal);
    out.focus = F.clone().applyMatrix4(grp.matrixWorld);
    out.altitude = ll - t.radiusAt([local.x / ll, local.y / ll, local.z / ll]);
    return out;
  }

  systemPose(out) {
    const s = this.sys;
    const tgt = s.target;
    const cp = Math.cos(s.pitch);
    out.pos.set(tgt.x + Math.sin(s.yaw) * cp * s.dist, tgt.y + Math.sin(s.pitch) * s.dist, tgt.z + Math.cos(s.yaw) * cp * s.dist);
    _m.lookAt(out.pos, tgt, AX.y);
    out.quat.setFromRotationMatrix(_m);
    out.focus = tgt.clone();
    out.altitude = s.dist;
    return out;
  }

  followPose(out) {
    const f = this.follow;
    const tgt = f.get();
    if (!tgt) { this.goSystem(); return this.systemPose(out); }
    const cp = Math.cos(f.pitch);
    const info = f.info && f.info(), away = info && tgt.clone().sub(info.center);
    // Round a station the view turns with the orbit, so the world stays behind it.
    const yaw = f.yaw + (away ? Math.atan2(away.x, away.z) : 0);
    out.pos.set(tgt.x + Math.sin(yaw) * cp * f.dist, tgt.y + Math.sin(f.pitch) * f.dist, tgt.z + Math.cos(yaw) * cp * f.dist);
    if (info) { const c = out.pos.clone().sub(info.center), min = info.radius * 1.12; if (c.length() < min) out.pos.copy(info.center).add(c.setLength(min)); }
    _m.lookAt(out.pos, tgt, AX.y);
    out.quat.setFromRotationMatrix(_m);
    out.focus = tgt.clone();
    out.altitude = f.dist;
    return out;
  }

  update(dt) {
    // Smooth zoom.
    this.alt += (this.altTarget - this.alt) * Math.min(1, dt * 8);
    const s = this.sys;
    s.dist += (s.distGoal - s.dist) * Math.min(1, dt * 6);
    s.target.lerp(s.targetGoal, Math.min(1, dt * 4));
    if (this.follow) this.follow.dist += (this.follow.distGoal - this.follow.dist) * Math.min(1, dt * 6);
    const pose = this.mode === 'planet' ? this.planetPose(this.pose) : this.mode === 'follow' ? this.followPose(this.pose) : this.systemPose(this.pose);
    const cam = this.camera;
    if (this.trans) {
      this.trans.t += dt / this.trans.dur;
      const e = ease(Math.min(1, this.trans.t));
      cam.position.copy(this.trans.from.pos).lerp(pose.pos, e);
      cam.quaternion.copy(this.trans.from.quat).slerp(pose.quat, e);
      if (this.trans.t >= 1) this.trans = null;
    } else {
      cam.position.copy(pose.pos);
      cam.quaternion.copy(pose.quat);
    }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      const a = this.shake * this.shake * 0.35;
      cam.position.x += (Math.random() - 0.5) * a; cam.position.y += (Math.random() - 0.5) * a; cam.position.z += (Math.random() - 0.5) * a;
    }
    // Near plane follows altitude for depth precision.
    const near = this.mode === 'planet' ? Math.max(0.03, Math.min(1, pose.altitude * 0.04)) : this.mode === 'follow' ? 0.05 : 0.5;
    if (Math.abs(cam.near - near) > near * 0.1) { cam.near = near; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();
  }

  // World-space ray -> planet-local ray for the focused world.
  toLocalRay(world, origin, direction) {
    const grp = this.groups[world];
    grp.updateMatrixWorld();
    const inv = _m.copy(grp.matrixWorld).invert();
    const o = origin.clone().applyMatrix4(inv);
    const d = direction.clone().transformDirection(inv);
    return { o: [o.x, o.y, o.z], d: [d.x, d.y, d.z] };
  }
}
