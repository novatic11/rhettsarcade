// HDR render with a small bloom chain, ACES tone mapping and sRGB output.
import * as THREE from '../vendor/three.min.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export class Post {
  constructor(renderer) {
    this.r = renderer;
    this.enabled = true;
    this.bloomStrength = 0.75;
    this.exposure = 1.0;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scene = new THREE.Scene();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad = new THREE.Mesh(geo, null);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    const rtOpts = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthBuffer: true });
    this.levels = [];
    for (let i = 0; i < 4; i++) this.levels.push({ a: new THREE.WebGLRenderTarget(4, 4, rtOpts), b: new THREE.WebGLRenderTarget(4, 4, rtOpts) });
    this.brightMat = new THREE.ShaderMaterial({
      uniforms: { tex: { value: null }, threshold: { value: 1.0 } }, vertexShader: VERT, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tex; uniform float threshold; varying vec2 vUv;
        void main(){ vec3 c = texture2D(tex, vUv).rgb; float l = max(c.r, max(c.g, c.b)); float k = smoothstep(threshold, threshold * 1.8, l);
          gl_FragColor = vec4(min(c * k, vec3(12.0)), 1.0); }`,
    });
    this.blurMat = new THREE.ShaderMaterial({
      uniforms: { tex: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: VERT, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv;
        void main(){ vec3 c = texture2D(tex, vUv).rgb * 0.227027;
          c += texture2D(tex, vUv + dir * 1.3846153846).rgb * 0.3162162; c += texture2D(tex, vUv - dir * 1.3846153846).rgb * 0.3162162;
          c += texture2D(tex, vUv + dir * 3.2307692308).rgb * 0.0702702; c += texture2D(tex, vUv - dir * 3.2307692308).rgb * 0.0702702;
          gl_FragColor = vec4(c, 1.0); }`,
    });
    this.copyMat = new THREE.ShaderMaterial({
      uniforms: { tex: { value: null } }, vertexShader: VERT, depthTest: false, depthWrite: false,
      fragmentShader: 'uniform sampler2D tex; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tex, vUv).rgb, 1.0); }',
    });
    this.compMat = new THREE.ShaderMaterial({
      uniforms: { tex: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, strength: { value: 0.75 }, exposure: { value: 1 }, useBloom: { value: 1 } },
      vertexShader: VERT, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tex, b0, b1, b2, b3; uniform float strength, exposure, useBloom; varying vec2 vUv;
        vec3 aces(vec3 x){ x *= 0.6; return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
        vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
        void main(){
          vec3 c = texture2D(tex, vUv).rgb;
          if (useBloom > 0.5) c += (texture2D(b0, vUv).rgb * 0.5 + texture2D(b1, vUv).rgb * 0.7 + texture2D(b2, vUv).rgb * 0.9 + texture2D(b3, vUv).rgb * 1.0) * strength;
          c = aces(c * exposure);
          vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.35;
          gl_FragColor = vec4(toSRGB(c), 1.0);
        }`,
    });
  }

  setSize(w, h) {
    const pr = this.r.getPixelRatio();
    const W = Math.floor(w * pr), H = Math.floor(h * pr);
    this.main.setSize(W, H);
    let lw = W >> 1, lh = H >> 1;
    for (const l of this.levels) { l.a.setSize(Math.max(1, lw), Math.max(1, lh)); l.b.setSize(Math.max(1, lw), Math.max(1, lh)); l.w = lw; l.h = lh; lw >>= 1; lh >>= 1; }
  }

  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }

  render(scene, camera) {
    const r = this.r;
    r.setRenderTarget(this.main);
    r.render(scene, camera);
    const bloom = this.enabled;
    if (bloom) {
      this.brightMat.uniforms.tex.value = this.main.texture;
      this.pass(this.brightMat, this.levels[0].a);
      let src = this.levels[0].a;
      this.levels.forEach((l, i) => {
        if (i > 0) { this.copyMat.uniforms.tex.value = src.texture; this.pass(this.copyMat, l.a); }
        this.blurMat.uniforms.tex.value = l.a.texture; this.blurMat.uniforms.dir.value.set(1 / l.w, 0); this.pass(this.blurMat, l.b);
        this.blurMat.uniforms.tex.value = l.b.texture; this.blurMat.uniforms.dir.value.set(0, 1 / l.h); this.pass(this.blurMat, l.a);
        src = l.a;
      });
    }
    const u = this.compMat.uniforms;
    u.tex.value = this.main.texture;
    u.b0.value = this.levels[0].a.texture; u.b1.value = this.levels[1].a.texture; u.b2.value = this.levels[2].a.texture; u.b3.value = this.levels[3].a.texture;
    u.strength.value = this.bloomStrength; u.exposure.value = this.exposure; u.useBloom.value = bloom ? 1 : 0;
    this.pass(this.compMat, null);
  }
}
