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
  setQuality(quality); fit(); new ResizeObserver(resize).observe(cv);
  for (const e of ['resize', 'orientationchange', 'pageshow', 'focusout']) addEventListener(e, () => { fit(); setTimeout(fit, 120); setTimeout(fit, 600); }); visualViewport?.addEventListener('resize', fit);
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
/** Alto real de la pantalla. En iPhone, la app instalada a veces informa menos alto del que tiene y deja una franja vacía. */
function fit() {
  const S = document.documentElement.style, W = innerWidth, wide = W > innerHeight, sw = wide ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height), sh = wide ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height);
  if (navigator.standalone === true && Math.abs(W - sw) < 2) S.setProperty('--h', sh + 'px'); else S.removeProperty('--h'); if (scrollY || scrollX) scrollTo(0, 0); resize();
}
export function resize() {
  const w = Math.max(1, canvas.clientWidth || innerWidth), h = Math.max(1, canvas.clientHeight || innerHeight); if (w === gfx.w && h === gfx.h && canvas.dataset.pr === String(gfx.renderer.getPixelRatio())) return; gfx.w = w; gfx.h = h; canvas.dataset.pr = gfx.renderer.getPixelRatio();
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
export const lerpK = a => 1 + (1 - Math.max(a, .45)) * .55;

/* Iconos: cada objeto se dibuja una vez en 3D y se guarda como imagen. */
const icons = {}; let iS, iC, iM;
export function icon(id, geo) {
  if (icons[id]) return icons[id];
  const N = 224;
  if (!iS) {
    iS = new THREE.Scene(); iC = new THREE.PerspectiveCamera(30, 1, .1, 20);
    iS.add(new THREE.HemisphereLight(0xffffff, 0x8a7a90, 1.25)); const d = new THREE.DirectionalLight(0xfff0d8, 2); d.position.set(-2, 3, 4); iS.add(d);
  }
  const m = iM = new THREE.Mesh(geo || itemMeshGeo(id), makeMat({ side: THREE.DoubleSide })), g = m.geometry; g.computeBoundingSphere(); g.computeBoundingBox();
  const c = g.boundingSphere.center, R = g.boundingSphere.radius, wrap = new THREE.Group(), sz = g.boundingBox.getSize(new THREE.Vector3());
  m.position.copy(c).negate(); wrap.add(m); if (sz.y > 1.05) wrap.rotation.z = -.75; wrap.rotation.y = sz.y > 1.05 ? 0 : -.45;
  iS.add(wrap); iC.position.set(0, R * .5, R * 3.75); iC.lookAt(0, 0, 0);
  const url = snap(iS, iC, N, N); iS.remove(wrap); return icons[id] = url;
}
const LUT = Uint8ClampedArray.from({ length: 256 }, (_, i) => 255 * Math.pow(i / 255, 1 / 2.2));
/** Dibuja una escena suelta y la devuelve como PNG con transparencia. */
function snap(S, C, W, H) {
  const r = gfx.renderer, rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, colorSpace: THREE.SRGBColorSpace }), px = new Uint8Array(W * H * 4), old = r.getRenderTarget(), ca = r.getClearAlpha(), sh = r.shadowMap.enabled; r.shadowMap.enabled = false;
  r.setRenderTarget(rt); r.setClearAlpha(0); r.clear(); r.render(S, C); r.readRenderTargetPixels(rt, 0, 0, W, H, px); r.setRenderTarget(old); r.setClearAlpha(ca); r.shadowMap.enabled = sh; rt.dispose();
  // El destino guarda color lineal: se pasa a sRGB a mano.
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), im = x.createImageData(W, H), D = im.data;
  for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const s = ((H - 1 - y) * W + i) * 4, t = (y * W + i) * 4; D[t] = LUT[px[s]]; D[t + 1] = LUT[px[s + 1]]; D[t + 2] = LUT[px[s + 2]]; D[t + 3] = px[s + 3]; }
  x.putImageData(im, 0, 0); return cv.toDataURL();
}
/* Retratos: figuras completas para las cartas. make() devuelve { group, mat }. */
const faces = new Map(); let pS;
export function portrait(key, make, { y = 1.32, h = 1.5, ry = .32 } = {}) {
  if (faces.has(key)) return faces.get(key);
  if (!pS) { pS = new THREE.Scene(); pS.add(new THREE.HemisphereLight(0xb9b4e0, 0x3a2430, .75)); const a = new THREE.DirectionalLight(0xffe2bc, 2.1); a.position.set(-3, 4, 5); const b = new THREE.DirectionalLight(0xff9a50, 2.4); b.position.set(4, 2.5, -3); pS.add(a, b); }
  const m = make(), C = new THREE.PerspectiveCamera(20, 1, .1, 40), d = h / 2 / Math.tan(10 * Math.PI / 180); m.group.rotation.y = ry; m.mat.userData.u.uGlow.value.setRGB(.04, .03, .035); pS.add(m.group); C.position.set(0, y + h * .06, d); C.lookAt(0, y, 0);
  const url = snap(pS, C, 384, 384); pS.remove(m.group); m.group.traverse(o => { if (o.isMesh && !o.userData.shared && m.own) o.geometry.dispose(); }); if (faces.size > 60) faces.delete(faces.keys().next().value); faces.set(key, url); return url;
}
/* Fondo ilustrado de las cartas: haz de luz y follaje en siluetas. */
const arts = {};
const PAL = { h: ['#6b5340', '#b99365', '#3a2a24', '#241a18'], g: ['#38604a', '#9fbf6b', '#21402f', '#14261f'], t: ['#1f5f6b', '#7fc4b0', '#143f47', '#0d272d'], v: ['#4a3a72', '#a98fd0', '#2c2148', '#1a142c'], a: ['#8a5426', '#f0b45a', '#4c2716', '#2a150f'], r: ['#6b2a2c', '#d0705a', '#3f181d', '#230e13'] };
export function cardArt(p = 'h', n = 1) {
  const k = p + n; if (arts[k]) return arts[k]; const P = PAL[p] || PAL.h, W = 240, H = 330, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); let q = n * 9301 + 7; const R = () => (q = (q * 16807 + 11) % 2147483647) / 2147483647;
  let g = x.createLinearGradient(0, 0, W * .3, H); g.addColorStop(0, P[1]); g.addColorStop(.45, P[0]); g.addColorStop(1, P[2]); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.globalAlpha = .16; x.fillStyle = '#fff3cf'; for (let i = 0; i < 4; i++) { const a = W * (.1 + R() * .8), w = 14 + R() * 40; x.beginPath(); x.moveTo(a, -5); x.lineTo(a + w, -5); x.lineTo(a + w * 2.2 - 90, H); x.lineTo(a - 120, H); x.fill(); } x.globalAlpha = 1;
  const leaf = (X, Y, L, a, col) => { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * .42, -L * .3, L, 0); x.quadraticCurveTo(L * .42, L * .3, 0, 0); x.fill(); x.restore(); };
  for (let i = 0; i < 26; i++) { const s = i % 2, y = R() * H; leaf(s ? W + 8 : -8, y, 40 + R() * 50, (s ? Math.PI : 0) + (R() - .5) * 1.5, P[2]); } for (let i = 0; i < 30; i++) leaf(R() * W, H + 6, 40 + R() * 70, -Math.PI / 2 + (R() - .5) * 1.7, i % 3 ? P[2] : P[3]); for (let i = 0; i < 14; i++) { const s = i % 2; leaf(s ? W + 10 : -10, R() < .5 ? R() * 70 : H - R() * 90, 34 + R() * 34, (s ? Math.PI : 0) + (R() - .5) * 1.3, P[3]); }
  x.globalAlpha = .5; x.fillStyle = P[1]; for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(R() * W, R() * H, .8 + R() * 1.8, 0, 7); x.fill(); } return arts[k] = c.toDataURL('image/webp', .85);
}
