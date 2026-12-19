// Boot, main loop, lighting, save/load and settings.
import * as THREE from '../vendor/three.min.js';
import { WORLDS, WORLD_ORDER, BUILDINGS, GAS_GIANT, worldPosAt } from './data.js';
import { Sim, SAVE_VERSION } from './sim.js';
import { terrainOf } from './terrain.js';
import { buildMaterials, makeEnvironment, TEX } from './materials.js';
import { PlanetVisual, buildSky, buildSun, buildBrontes } from './planets.js';
import { CameraRig } from './camera.js';
import { View } from './view.js';
import { UI } from './ui.js';
import { Controls } from './controls.js';
import { Audio } from './audio.js';
import { Post } from './post.js';

const SAVE_KEY = 'rustbound2-colonies-save-v1';
const SETTINGS_KEY = 'rustbound2-colonies-settings';
const $ = id => document.getElementById(id);
const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

class Game {
  async boot() {
    const progress = (f, t) => { $('lfill').style.width = Math.round(f * 100) + '%'; if (t) $('ltext').textContent = t; };
    this.settings = Object.assign({ music: 0.5, sfx: 0.7, gfx: 'high', labels: true, tips: true }, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'));
    const canvas = $('gl');
    const renderer = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    canvas.tabIndex = 0;
    const scene = this.scene = new THREE.Scene();
    const camera = this.camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.05, 9000);
    progress(0.05, 'Mixing paint…');
    await nextFrame();
    const env = makeEnvironment(renderer);
    buildMaterials(env);
    this.post = new Post(renderer);
    // Sky, sun and the gas giant.
    this.sky = buildSky();
    scene.add(this.sky);
    this.sun = buildSun(TEX.glow);
    scene.add(this.sun);
    this.brontes = buildBrontes();
    scene.add(this.brontes);
    // Lights.
    this.ambient = new THREE.AmbientLight('#8796c0', 0.32);
    scene.add(this.ambient);
    this.sunLight = new THREE.DirectionalLight('#fff0dc', 3.3);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    scene.add(this.sunLight, this.sunLight.target);
    this.sysLight = new THREE.PointLight('#fff0dc', 3.2, 0, 0);
    scene.add(this.sysLight);
    // A soft blue fill from the camera keeps the night side readable.
    this.fillLight = new THREE.DirectionalLight('#8aa4ff', 0.6);
    scene.add(this.fillLight, this.fillLight.target);
    // Worlds.
    this.planets = {};
    const groups = {};
    for (const id of WORLD_ORDER) { const p = new PlanetVisual(id); this.planets[id] = p; groups[id] = p.group; scene.add(p.group); p.group.visible = false; }
    progress(0.15, 'Raising the mountains of Cinder…');
    await nextFrame();
    this.planets.cinder.build();
    let k = 0;
    for (const id of WORLD_ORDER) {
      if (id === 'cinder') continue;
      k++;
      progress(0.15 + (k / (WORLD_ORDER.length - 1)) * 0.72, 'Charting ' + WORLDS[id].name + '…');
      await nextFrame();
      this.planets[id].build();
    }
    progress(0.9, 'Fuelling rockets…');
    await nextFrame();
    this.buildOrbits();
    this.rig = new CameraRig(camera, groups);
    this.audio = new Audio();
    this.audio.setVolumes(this.settings.music, this.settings.sfx);
    this.sim = new Sim();
    this.view = new View({ sim: this.sim, scene, camera, rig: this.rig, planets: this.planets, labelRoot: $('labels'), renderer });
    this.view.showLabels = this.settings.labels;
    this.ui = new UI(this);
    this.controls = new Controls(this);
    this.ui.init();
    this.speed = 1;
    this.lastSpeed = 1;
    this.attachSim();
    this.rig.lookAtDir(terrainOf('cinder').startDir, 11);
    this.rig.world = 'cinder';
    this.applyGraphics();
    addEventListener('resize', () => this.resize());
    this.resize();
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.playing) this.saveGame(); });
    addEventListener('beforeunload', () => { if (this.playing) this.saveGame(); });
    progress(1, '');
    $('loading').remove();
    this.playing = false;
    this.menuSpin = true;
    this.ui.openMenu(true);
    this.last = performance.now();
    this.autosave = 30;
    requestAnimationFrame(t => this.frame(t));
  }

  // Faint orbit rings on the system map: planets around Helios, moons around their parent.
  buildOrbits() {
    this.orbits = {};
    const ring = (center, r, tilt) => {
      const pts = [];
      for (let i = 0; i < 160; i++) { const a = (i / 160) * Math.PI * 2; pts.push(new THREE.Vector3(center[0] + Math.cos(a) * r, center[1] + Math.sin(a) * r * Math.sin(tilt), center[2] + Math.sin(a) * r * Math.cos(tilt))); }
      const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#9fb8ff', transparent: true, opacity: 0.2, depthWrite: false }));
      line.visible = false;
      this.scene.add(line);
      return line;
    };
    for (const id of WORLD_ORDER) {
      const d = WORLDS[id];
      if (d.orbit) this.orbits[id] = ring(d.orbit.parent === 'brontes' ? GAS_GIANT.pos : WORLDS[d.orbit.parent].pos, d.orbit.r, d.orbit.tilt || 0);
      else this.orbits[id] = ring([0, d.pos[1], 0], Math.hypot(d.pos[0], d.pos[2]), 0);
    }
    this.orbits.brontes = ring([0, GAS_GIANT.pos[1], 0], Math.hypot(GAS_GIANT.pos[0], GAS_GIANT.pos[2]), 0);
  }

  attachSim() {
    const sim = this.sim;
    sim.on((type, d) => { this.view.onEvent(type, d); this.ui.onEvent(type, d); });
    for (const id of WORLD_ORDER) this.ensurePlanet(id);
    sim.samplePower(); sim.sampleRates();
  }
  ensurePlanet(id) {
    const p = this.planets[id];
    if (!p.built) p.build();
    p.group.visible = this.sim.s.worlds[id].discovered;
    p.sync(this.sim);
  }

  newGame() {
    this.sim = new Sim();
    this.view.setSim(this.sim);
    this.attachSim();
    this.ui.select(null);
    this.controls.setMode('select');
    this.speed = 1;
    this.playing = true;
    this.menuSpin = false;
    this.rig.goPlanet('cinder', terrainOf('cinder').startDir, 8);
    this.saveGame();
    this.ui.toast('Welcome to Cinder. Your launchpad is ready, and so are 700 credits. Start with a Solar Panel.', 'good', { big: true, dur: 9000 });
  }
  hasSave() { return !!localStorage.getItem(SAVE_KEY); }
  saveInfo() {
    try { const d = JSON.parse(localStorage.getItem(SAVE_KEY)); return d && d.when ? new Date(d.when).toLocaleString() : ''; } catch { return ''; }
  }
  saveGame() {
    if (!this.sim) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ when: Date.now(), v: SAVE_VERSION, state: this.sim.s, cam: { world: this.rig.world } })); } catch (e) { console.warn('save failed', e); }
  }
  loadGame() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!d || d.v !== SAVE_VERSION) return false;
      this.sim = new Sim(d.state);
      this.view.setSim(this.sim);
      this.attachSim();
      this.ui.select(null);
      this.controls.setMode('select');
      this.playing = true;
      this.menuSpin = false;
      this.speed = 1;
      const w = d.cam && this.sim.s.worlds[d.cam.world] && this.sim.s.worlds[d.cam.world].colony ? d.cam.world : 'cinder';
      const anchor = this.sim.buildingsOn(w).find(b => b.type === 'launchpad' || b.type === 'hub');
      this.rig.goPlanet(w, anchor ? anchor.dir : undefined, 9);
      return true;
    } catch (e) { console.warn(e); return false; }
  }
  saveSettings() { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); }

  applyGraphics() {
    const hi = this.settings.gfx !== 'low';
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, hi ? 2 : 1));
    this.renderer.shadowMap.enabled = hi;
    this.sunLight.castShadow = hi;
    this.post.enabled = hi;
    this.scene.traverse(o => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) m.needsUpdate = true; } });
    this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.post.setSize(w, h);
  }

  setSpeed(s) { this.speed = s; if (s > 0) this.lastSpeed = s; }
  togglePause() { if (this.speed === 0) this.setSpeed(this.lastSpeed || 1); else { this.lastSpeed = this.speed; this.setSpeed(0); } }
  toggleMap() { if (this.rig.mode === 'planet' || this.stationOpen) this.goSystem(); else this.goWorld(this.rig.world); }
  goSystem(target) { this.controls.setMode('select'); this.rig.goSystem(target); }
  goWorld(id) {
    if (!this.sim.s.worlds[id].discovered) return;
    const s = this.sim;
    const anchor = s.buildingsOn(id).find(b => b.type === 'launchpad' || b.type === 'hub');
    const site = terrainOf(id).features.find(f => f.type === 'site');
    this.rig.goPlanet(id, anchor ? anchor.dir : site ? site.dir : undefined, WORLDS[id].radius * (anchor ? 1.0 : 1.6));
  }
  followShip(id) {
    this.controls.setMode('select');
    this.rig.followShip(() => this.view.shipWorldPos(id), 8);
  }

  // Fly up to a station. While its launch is still climbing, ride along with the rocket.
  viewStation(world) {
    this.controls.setMode('select');
    const R = WORLDS[world].radius, sv = this.view.stations;
    this.rig.viewStation(world, () => {
      const pos = sv.worldPos(world) || sv.flightPos(world) || this.planets[world].group.position;
      return { pos, center: this.planets[world].group.position, radius: R };
    }, this.stationDist(world));
    this.ui.openStation(world);
  }
  stationDist(world) { return Math.max(6.5, this.view.stations.reach(world) * 1.9 + 5.5); }
  get stationOpen() { return this.rig.mode === 'follow' && this.rig.follow.station || null; }

  updateLights() {
    const rig = this.rig;
    const planet = rig.mode === 'planet';
    const focusWorld = rig.mode === 'planet' ? rig.world : null;
    if (focusWorld) {
      const pos = this.planets[focusWorld].group.position;
      const R = WORLDS[focusWorld].radius;
      const dir = pos.clone().normalize().negate(); // towards the sun
      const L = this.sunLight;
      L.position.copy(pos).addScaledVector(dir, R + 40);
      L.target.position.copy(pos);
      L.target.updateMatrixWorld();
      const c = L.shadow.camera;
      const ext = R + 3;
      if (c.right !== ext) { c.left = -ext; c.right = ext; c.top = ext; c.bottom = -ext; c.near = 1; c.far = R * 2 + 90; c.updateProjectionMatrix(); }
      L.intensity = 3.3; this.sysLight.intensity = 0;
      const F = this.fillLight;
      F.position.copy(this.camera.position).addScaledVector(this.camera.up, R * 0.6);
      F.target.position.copy(pos);
      F.target.updateMatrixWorld();
      F.intensity = 0.6;
    } else {
      this.sunLight.intensity = 0; this.sysLight.intensity = 3.2; this.fillLight.intensity = 0;
    }
    this.sunLight.castShadow = planet && this.settings.gfx !== 'low';
  }

  frame(t) {
    requestAnimationFrame(tt => this.frame(tt));
    const real = Math.min(0.1, (t - this.last) / 1000);
    this.last = t;
    const g = this;
    let dtSim = 0;
    if (this.playing && !this.ui.menuOpen) {
      dtSim = real * this.speed;
      let left = dtSim;
      while (left > 1e-6) { const step = Math.min(0.2, left); this.sim.tick(step); left -= step; }
      this.autosave -= real;
      if (this.autosave <= 0) { this.autosave = 30; this.saveGame(); }
    }
    if (this.menuSpin) { this.rig.drag(real * 18, 0, innerHeight, 0); }
    const dtv = !this.playing ? real : this.ui.menuOpen ? 0 : real * Math.min(this.speed, 3);
    // Planets spin with sim time; the sky sits around the camera.
    const sunWorldFor = p => p.clone().normalize().negate();
    const map = this.rig.mode !== 'planet' && !this.stationOpen;
    this.view.pickSky = this.controls.mode === 'select';
    for (const id of WORLD_ORDER) {
      const P = this.planets[id];
      worldPosAt(id, this.sim.s.t, this._wp || (this._wp = [0, 0, 0]));
      P.group.position.set(this._wp[0], this._wp[1], this._wp[2]);
      if (this.orbits) this.orbits[id].visible = map && this.sim.s.worlds[id].discovered;
      if (!P.built) continue;
      P.update(this.sim.s.t, sunWorldFor(P.group.position), this.view.realT);
    }
    if (this.orbits) this.orbits.brontes.visible = map;
    this.brontes.userData.body.rotation.y += real * 0.01 * this.speed;
    this.brontes.userData.atmo.material.uniforms.uSun.value.copy(sunWorldFor(this.brontes.position));
    this.controls.update(real);
    this.rig.update(real);
    this.view.update(real, dtv);
    this.updateLights();
    this.sky.position.copy(this.camera.position);
    if (this.playing) this.ui.update(real);
    this.post.render(this.scene, this.camera);
    void g;
  }
}

const game = new Game();
window.__game = game;
game.boot().catch(e => { console.error(e); $('ltext').textContent = 'Something went wrong: ' + e.message; });
