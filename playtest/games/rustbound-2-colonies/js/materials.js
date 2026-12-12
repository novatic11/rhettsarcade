// Shared procedural textures and materials: painted metal, hazard stripes, solar cells, belts, pad markings.
import * as THREE from '../vendor/three.min.js';

export function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (opts.repeat) t.repeat.set(opts.repeat[0], opts.repeat[1]);
  return t;
}

function rand(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// Worn paint: mostly light with scratches, chips and soft grime. Used as a map tinted by material color.
export const TEX = {};
export function buildTextures() {
  TEX.paint = canvasTex(256, 256, (g, w, h) => {
    const r = rand(7);
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) { const v = 215 + r() * 40; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 60; i++) { // grime streaks
      const x = r() * w, y = r() * h, l = 10 + r() * 50;
      const gr = g.createLinearGradient(x, y, x, y + l);
      gr.addColorStop(0, 'rgba(90,70,60,0.0)'); gr.addColorStop(0.3, 'rgba(90,70,60,0.18)'); gr.addColorStop(1, 'rgba(90,70,60,0)');
      g.fillStyle = gr; g.fillRect(x, y, 2 + r() * 4, l);
    }
    for (let i = 0; i < 70; i++) { // chips showing darker metal / rust
      const x = r() * w, y = r() * h, s = 1 + r() * 4;
      g.fillStyle = r() < 0.5 ? 'rgba(120,70,45,0.55)' : 'rgba(80,80,85,0.5)';
      g.beginPath(); g.ellipse(x, y, s, s * (0.4 + r()), r() * 3, 0, 7); g.fill();
    }
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1;
    for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 8); g.stroke(); }
    g.strokeStyle = 'rgba(60,45,40,0.25)'; g.lineWidth = 2; // panel seams
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
  });
  TEX.hazard = canvasTex(128, 32, (g, w, h) => {
    g.fillStyle = '#f0b93a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a2326';
    for (let x = -h; x < w + h; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, h); g.lineTo(x + 16 + h, 0); g.lineTo(x + h, 0); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,0.15)'; for (let i = 0; i < 200; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 1);
  });
  TEX.solar = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#1b2f52'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const gr = g.createLinearGradient(x * 32, y * 32, x * 32 + 32, y * 32 + 32);
      gr.addColorStop(0, '#2c4f86'); gr.addColorStop(1, '#16284a');
      g.fillStyle = gr; g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28);
      g.strokeStyle = 'rgba(160,200,255,0.25)'; g.lineWidth = 1;
      for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x * 32 + 2, y * 32 + k * 7 + 2); g.lineTo(x * 32 + 30, y * 32 + k * 7 + 2); g.stroke(); }
    }
  });
  TEX.belt = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#3a3436'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#4b4446';
    for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 4);
    g.strokeStyle = '#f0b93a'; g.lineWidth = 5; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(14, 44); g.lineTo(32, 24); g.lineTo(50, 44); g.stroke();
  });
  TEX.pad = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#b8aa98'; g.fillRect(0, 0, w, h);
    const r = rand(11);
    for (let i = 0; i < 4000; i++) { const v = 150 + r() * 60; g.fillStyle = `rgba(${v},${v - 8},${v - 18},0.5)`; g.fillRect(r() * w, r() * h, 3, 3); }
    g.strokeStyle = 'rgba(70,60,55,0.35)'; g.lineWidth = 3;
    for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); }
    // scorch
    const sc = g.createRadialGradient(256, 256, 10, 256, 256, 200);
    sc.addColorStop(0, 'rgba(30,22,20,0.75)'); sc.addColorStop(0.5, 'rgba(40,30,25,0.35)'); sc.addColorStop(1, 'rgba(40,30,25,0)');
    g.fillStyle = sc; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f2c14e'; g.lineWidth = 14;
    g.beginPath(); g.arc(256, 256, 190, 0, 7); g.stroke();
    g.strokeStyle = '#f5efe2'; g.lineWidth = 8;
    g.beginPath(); g.arc(256, 256, 150, 0, 7); g.stroke();
    g.fillStyle = '#f5efe2';
    g.fillRect(196, 186, 24, 140); g.fillRect(292, 186, 24, 140); g.fillRect(196, 244, 120, 24);
  });
  TEX.grate = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#555056'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a2628';
    for (let y = 4; y < h; y += 10) for (let x = 4; x < w; x += 10) g.fillRect(x, y, 6, 6);
  });
  TEX.windows = canvasTex(64, 32, (g, w, h) => {
    g.fillStyle = '#2b2a33'; g.fillRect(0, 0, w, h);
    for (let x = 4; x < w; x += 15) { g.fillStyle = '#ffd890'; g.fillRect(x, 8, 9, 14); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x, 8, 3, 14); }
  });
  TEX.bands = canvasTex(64, 256, (g, w, h) => {
    g.fillStyle = '#eadbc2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b5533a'; g.fillRect(0, 0, w, 40); g.fillRect(0, 216, w, 40);
    g.fillStyle = '#2f4a63'; g.fillRect(0, 120, w, 16);
    const r = rand(3);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(120,70,45,${r() * 0.3})`; g.fillRect(r() * w, r() * h, 2 + r() * 3, 1 + r() * 2); }
  });
  TEX.glow = canvasTex(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  TEX.smoke = canvasTex(64, 64, (g, w, h) => {
    const r = rand(5);
    for (let i = 0; i < 14; i++) {
      const x = 18 + r() * 28, y = 18 + r() * 28, s = 8 + r() * 14;
      const gr = g.createRadialGradient(x, y, 0, x, y, s);
      gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
  });
}

export const MAT = {};
export function buildMaterials(envMap) {
  buildTextures();
  const paint = (color, o = {}) => new THREE.MeshStandardMaterial({ color, map: TEX.paint, roughness: o.rough ?? 0.62, metalness: o.metal ?? 0.18, envMapIntensity: 0.7, ...o.extra });
  MAT.cream = paint('#eadbc2');
  MAT.rust = paint('#b5533a');
  MAT.rustDark = paint('#7d3526');
  MAT.teal = paint('#4f8f8c');
  MAT.navy = paint('#2f4a63');
  MAT.mustard = paint('#d9a441');
  MAT.iron = paint('#5b5558', { rough: 0.55, metal: 0.5 });
  MAT.dark = paint('#2e2a2c', { rough: 0.7, metal: 0.3 });
  MAT.steel = new THREE.MeshStandardMaterial({ color: '#b8bcc0', roughness: 0.35, metalness: 0.85, envMapIntensity: 1 });
  MAT.copper = new THREE.MeshStandardMaterial({ color: '#c27a4a', roughness: 0.38, metalness: 0.85, envMapIntensity: 1 });
  MAT.brass = new THREE.MeshStandardMaterial({ color: '#d4a44c', roughness: 0.35, metalness: 0.85, envMapIntensity: 1 });
  MAT.rubber = new THREE.MeshStandardMaterial({ color: '#232022', roughness: 0.9, metalness: 0 });
  MAT.concrete = new THREE.MeshStandardMaterial({ color: '#a89a8a', map: TEX.paint, roughness: 0.92, metalness: 0 });
  MAT.hazard = new THREE.MeshStandardMaterial({ map: TEX.hazard, roughness: 0.6, metalness: 0.1 });
  MAT.solar = new THREE.MeshStandardMaterial({ map: TEX.solar, roughness: 0.22, metalness: 0.6, envMapIntensity: 1.4 });
  MAT.glass = new THREE.MeshStandardMaterial({ color: '#9fd8ee', roughness: 0.1, metalness: 0.3, emissive: '#2a6f8a', emissiveIntensity: 0.35, transparent: true, opacity: 0.85 });
  MAT.windows = new THREE.MeshStandardMaterial({ map: TEX.windows, emissive: '#ffcf7a', emissiveMap: TEX.windows, emissiveIntensity: 0.9, roughness: 0.4 });
  MAT.lamp = new THREE.MeshStandardMaterial({ color: '#fff1c8', emissive: '#ffcf70', emissiveIntensity: 2.2, roughness: 0.3 });
  MAT.lampRed = new THREE.MeshStandardMaterial({ color: '#ff8a7a', emissive: '#ff3b2a', emissiveIntensity: 2.2 });
  MAT.lampTeal = new THREE.MeshStandardMaterial({ color: '#a8fff0', emissive: '#3fe0c8', emissiveIntensity: 1.8 });
  MAT.furnace = new THREE.MeshStandardMaterial({ color: '#ffb070', emissive: '#ff6a1a', emissiveIntensity: 2.5, roughness: 0.5 });
  MAT.plasma = new THREE.MeshStandardMaterial({ color: '#d8f4ff', emissive: '#6fd8ff', emissiveIntensity: 3, roughness: 0.2 });
  MAT.screen = new THREE.MeshStandardMaterial({ color: '#173a3a', emissive: '#3fd8b8', emissiveIntensity: 1.2, roughness: 0.3 });
  MAT.pad = new THREE.MeshStandardMaterial({ map: TEX.pad, roughness: 0.9, metalness: 0 });
  MAT.grate = new THREE.MeshStandardMaterial({ map: TEX.grate, roughness: 0.7, metalness: 0.5 });
  MAT.bands = new THREE.MeshStandardMaterial({ map: TEX.bands, roughness: 0.55, metalness: 0.2 });
  MAT.ghostOk = new THREE.MeshBasicMaterial({ color: '#7dffb0', transparent: true, opacity: 0.42, depthWrite: false });
  MAT.ghostBad = new THREE.MeshBasicMaterial({ color: '#ff6a5a', transparent: true, opacity: 0.42, depthWrite: false });
  MAT.holo = new THREE.MeshBasicMaterial({ color: '#ffd890', transparent: true, opacity: 0.28, depthWrite: false });
  for (const m of Object.values(MAT)) if (m.isMeshStandardMaterial && envMap) m.envMap = envMap;
  return MAT;
}

// Simple environment for metal reflections: warm sky over dark ground.
export function makeEnvironment(renderer) {
  const scene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(10, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; void main(){ float h = normalize(vP).y;
      vec3 sky = mix(vec3(0.55,0.42,0.38), vec3(0.95,0.78,0.6), smoothstep(-0.1,0.6,h));
      vec3 ground = vec3(0.14,0.1,0.1);
      vec3 c = mix(ground, sky, smoothstep(-0.2,0.05,h));
      float sun = pow(max(dot(normalize(vP), normalize(vec3(0.6,0.5,0.3))),0.0), 80.0) * 8.0;
      gl_FragColor = vec4(c + sun, 1.0); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(scene, 0.04);
  pm.dispose();
  return rt.texture;
}

export function resColor(hex) { return new THREE.Color(hex); }
