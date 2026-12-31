// Renderizador, calidad adaptable y postproceso.
import * as THREE from 'three';
import { EffectComposer } from '../vendor/pp/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/pp/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/pp/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/pp/postprocessing/OutputPass.js';
import { itemMeshGeo } from './models.js';
import { makeMat } from './geo.js';

export const mobile = matchMedia('(pointer: coarse)').matches;
export const gfx = { renderer: null, quality: 'media', w: 1, h: 1 };
let composer, renderPass, bloom, canvas;

export function initGfx(cv, quality) {
  canvas = cv;
  const r = gfx.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  setQuality(quality); addEventListener('resize', resize); visualViewport?.addEventListener('resize', resize);
}
export function setQuality(q) {
  gfx.quality = q; const r = gfx.renderer;
  r.setPixelRatio(Math.min(devicePixelRatio || 1, { baja: .85, media: mobile ? 1.35 : 1.5, alta: 2 }[q]));
  r.shadowMap.enabled = q !== 'baja';
  if (q === 'alta' && !composer) {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(r, rt); renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .42, .55, .82);
    composer.addPass(renderPass); composer.addPass(bloom); composer.addPass(new OutputPass());
  }
  resize();
}
export function resize() {
  const w = gfx.w = Math.max(1, innerWidth), h = gfx.h = Math.max(1, innerHeight);
  gfx.renderer.setSize(w, h, false);
  if (composer) { composer.setPixelRatio(gfx.renderer.getPixelRatio()); composer.setSize(w, h); }
}
export function draw(scene, cam, { fov = 50, shift } = {}) {
  const a = gfx.w / gfx.h, f = a < 1 ? fov * lerpK(a) : fov;
  if (cam.aspect !== a || cam.fov !== f || shift) {
    cam.aspect = a; cam.fov = f; cam.clearViewOffset();
    if (shift) cam.setViewOffset(gfx.w, gfx.h, shift[0] * gfx.w, shift[1] * gfx.h, gfx.w, gfx.h);
    cam.updateProjectionMatrix();
  }
  if (gfx.quality === 'alta' && composer) { renderPass.scene = scene; renderPass.camera = cam; composer.render(); }
  else gfx.renderer.render(scene, cam);
}
const lerpK = a => 1 + (1 - Math.max(a, .45)) * .55;

/* Iconos: cada objeto se dibuja una vez en 3D y se guarda como imagen. */
const icons = {}; let iS, iC, iM;
export function icon(id, geo) {
  if (icons[id]) return icons[id];
  const N = 128, r = gfx.renderer;
  if (!iS) {
    iS = new THREE.Scene(); iC = new THREE.PerspectiveCamera(30, 1, .1, 20);
    iS.add(new THREE.HemisphereLight(0xffffff, 0x8a7a90, 1.25)); const d = new THREE.DirectionalLight(0xfff0d8, 2); d.position.set(-2, 3, 4); iS.add(d);
  }
  const m = iM = new THREE.Mesh(geo || itemMeshGeo(id), makeMat({ side: THREE.DoubleSide })), g = m.geometry; g.computeBoundingSphere(); g.computeBoundingBox();
  const c = g.boundingSphere.center, R = g.boundingSphere.radius, wrap = new THREE.Group(), sz = g.boundingBox.getSize(new THREE.Vector3());
  m.position.copy(c).negate(); wrap.add(m); if (sz.y > 1.05) wrap.rotation.z = -.75; wrap.rotation.y = sz.y > 1.05 ? 0 : -.45;
  iS.add(wrap); iC.position.set(0, R * .5, R * 3.75); iC.lookAt(0, 0, 0);
  const rt = new THREE.WebGLRenderTarget(N, N, { samples: 4, colorSpace: THREE.SRGBColorSpace }), px = new Uint8Array(N * N * 4), old = r.getRenderTarget(), ca = r.getClearAlpha();
  r.setRenderTarget(rt); r.setClearAlpha(0); r.clear(); r.render(iS, iC); r.readRenderTargetPixels(rt, 0, 0, N, N, px); r.setRenderTarget(old); r.setClearAlpha(ca);
  iS.remove(wrap); rt.dispose();
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), im = x.createImageData(N, N);
  // El destino guarda color lineal: se pasa a sRGB a mano.
  for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) { const s = ((N - 1 - y) * N + i) * 4, t = (y * N + i) * 4; for (let k = 0; k < 3; k++) im.data[t + k] = 255 * Math.pow(px[s + k] / 255, 1 / 2.2); im.data[t + 3] = px[s + 3]; }
  x.putImageData(im, 0, 0);
  return icons[id] = cv.toDataURL();
}
