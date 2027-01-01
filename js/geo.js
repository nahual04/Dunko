// Constructor de geometría low-poly: junta muchas piezas en una sola malla con
// color por vértice y un canal "glow" (luz propia o luz de antorcha horneada).
import * as THREE from 'three';

export function mulberry(a) {
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

const _c = new THREE.Color(), _v = new THREE.Vector3(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
const colCache = new Map();
function lin(hex) {
  let c = colCache.get(hex);
  if (!c) { _c.set(hex); c = [_c.r, _c.g, _c.b]; colCache.set(hex, c); }
  return c;
}
const icoCache = {};
function ico(detail) {
  if (icoCache[detail]) return icoCache[detail];
  const g = new THREE.IcosahedronGeometry(1, detail), a = g.attributes.position, map = new Map(), v = [], f = [];
  for (let i = 0; i < a.count; i += 3) {
    const t = [];
    for (let k = 0; k < 3; k++) {
      const x = a.getX(i + k), y = a.getY(i + k), z = a.getZ(i + k), key = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
      if (!map.has(key)) { map.set(key, v.length); v.push([x, y, z]); }
      t.push(map.get(key));
    }
    f.push(t);
  }
  return icoCache[detail] = { v, f };
}

export class Geo {
  constructor(rng = mulberry(7), smooth = 0) { this.P = []; this.C = []; this.G = []; this.N = []; this.sm = smooth; this.M = new THREE.Matrix4(); this.rng = rng; }

  /** Ejecuta fn con un sistema de coordenadas trasladado/rotado. */
  at(x, y, z, ry, fn, s = 1, rx = 0, rz = 0) {
    const old = this.M;
    this.M = old.clone().multiply(new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry || 0, rz)), _s.set(s, s, s)));
    fn(this); this.M = old; return this;
  }

  /** o: x y z rx ry rz s sx sy sz | j=jitter | v=variación de color | e=emisivo */
  poly(verts, faces, col, o = {}) {
    const R = this.rng, base = lin(col), v = o.v ?? 0.06, e = o.e || 0, j = o.j || 0;
    const m = new THREE.Matrix4().compose(_p.set(o.x || 0, o.y || 0, o.z || 0), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')),
      _s.set((o.s || 1) * (o.sx || 1), (o.s || 1) * (o.sy || 1), (o.s || 1) * (o.sz || 1))).premultiply(this.M);
    const pts = verts.map(p => {
      _v.set(p[0] + (R() - .5) * j, p[1] + (R() - .5) * j, p[2] + (R() - .5) * j).applyMatrix4(m);
      return [_v.x, _v.y, _v.z];
    });
    const k0 = 1 + (R() - .5) * 2 * v, sm = this.sm, vn = sm && pts.map(() => []), fn = sm && faces.map(f => {
      // normal por cara (Newell); las aristas suaves la promedian, las duras la respetan
      let x = 0, y = 0, z = 0; for (let i = 0; i < f.length; i++) { const a = pts[f[i]], b = pts[f[(i + 1) % f.length]]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); }
      const l = Math.hypot(x, y, z); if (l < 1e-9) return null; const n = [x / l, y / l, z / l, l]; for (const i of f) vn[i].push(n); return n;
    });
    const corner = (i, n) => { let x = 0, y = 0, z = 0; for (const q of vn[i]) if (q[0] * n[0] + q[1] * n[1] + q[2] * n[2] > sm) { x += q[0] * q[3]; y += q[1] * q[3]; z += q[2] * q[3]; } const l = Math.hypot(x, y, z) || 1; this.N.push(x / l, y / l, z / l); };
    for (let fi = 0; fi < faces.length; fi++) {
      const f = faces[fi]; if (sm && !fn[fi]) continue;
      const k = k0 * (1 + (R() - .5) * v), r = base[0] * k, g = base[1] * k, b = base[2] * k;
      for (let i = 1; i < f.length - 1; i++) {
        const A = pts[f[0]], B = pts[f[i]], C = pts[f[i + 1]];
        if (same(A, B) || same(B, C) || same(A, C)) continue;
        this.P.push(...A, ...B, ...C); if (sm) { corner(f[0], fn[fi]); corner(f[i], fn[fi]); corner(f[i + 1], fn[fi]); }
        this.C.push(r, g, b, r, g, b, r, g, b);
        this.G.push(r * e, g * e, b * e, r * e, g * e, b * e, r * e, g * e, b * e);
      }
    }
    return this;
  }

  /** Une anillos con el mismo número de puntos y tapa los extremos. */
  loft(rings, col, o = {}) {
    const n = rings[0].length, verts = rings.flat(), faces = [];
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) {
      if (o.nb === 2 && i === 3 || o.skip?.(r, i)) continue;
      const a = r * n + i, b = r * n + (i + 1) % n;
      faces.push([a, a + n, b + n, b]);
    }
    if (!o.open) {
      if (!o.nb) faces.push([...Array(n).keys()]);
      const t = (rings.length - 1) * n; faces.push([...Array(n).keys()].map(i => t + n - 1 - i));
    }
    return this.poly(verts, faces, col, o);
  }

  /** Caja apoyada en y (base). b=bisel superior, bb=bisel inferior, tx/tz=escala de la tapa. */
  box(w, h, d, col, o = {}) {
    const x = w / 2, z = d / 2, tx = (o.tx ?? 1) * x, tz = (o.tz ?? 1) * z, b = o.b || 0, bb = o.bb || 0;
    const R = (a, c, y) => [[a, y, -c], [a, y, c], [-a, y, c], [-a, y, -c]], y0 = o.c ? -h / 2 : 0;
    const r = [];
    if (bb) r.push(R(x - bb, z - bb, y0), R(x, z, y0 + bb)); else r.push(R(x, z, y0));
    if (b) r.push(R(tx, tz, y0 + h - b), R(tx - b, tz - b, y0 + h)); else r.push(R(tx, tz, y0 + h));
    return this.loft(r, col, o);
  }

  /** Revolución: lista de [radio, y]. */
  lathe(prof, seg, col, o = {}) {
    const off = o.off ?? Math.PI / seg;
    return this.loft(prof.map(([r, y]) => Array.from({ length: seg }, (_, i) => {
      const a = i / seg * Math.PI * 2 + off; return [Math.cos(a) * r, y, Math.sin(a) * r];
    })), col, o);
  }
  cyl(rt, rb, h, seg, col, o = {}) { const y = o.c ? -h / 2 : 0; return this.lathe([[rb, y], [rt, y + h]], seg, col, o); }
  /** Volumen orgánico: anillos ovalados [y, rx, rz, x, z] de abajo hacia arriba. */
  limb(prof, seg, col, o = {}) {
    const off = o.off ?? Math.PI / seg;
    return this.loft(prof.map(([y, rx, rz = rx, x = 0, z = 0]) => Array.from({ length: seg }, (_, i) => { const a = i / seg * Math.PI * 2 + off; return [x + Math.cos(a) * rx, y, z + Math.sin(a) * rz]; })), col, { v: .02, ...o });
  }
  /** Tubo que sigue puntos [x, y, z, ancho, grosor]: mechones, dedos, correas, cuernos. */
  tube(pts, seg, col, o = {}) {
    const n = pts.length, ref = o.ref || [0, 0, 1], X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], U = a => { const l = Math.hypot(...a) || 1; return a.map(q => q / l); };
    return this.loft(pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], t = U([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), d = Math.abs(t[0] * ref[0] + t[1] * ref[1] + t[2] * ref[2]), u = U(X(t, d > .96 ? [1, 0, 0] : ref)), v = X(u, t), ru = p[3], rv = p[4] ?? ru;
      return Array.from({ length: seg }, (_, k) => { const q = (k + .5) / seg * Math.PI * 2, c = Math.cos(q) * ru, s = Math.sin(q) * rv; return [p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s]; });
    }), col, { v: .04, ...o });
  }
  /** Tela abierta (faldón, capa): filas [y, rx, rz, z] entre dos ángulos, con pliegues y doble cara. */
  cloth(rows, a0, a1, n, col, o = {}) {
    const pl = o.fold ?? .02, rings = rows.map(([y, rx, rz, z = 0], r) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1), k = 1 + (i % 2 ? pl : -pl) * (1 - r / (rows.length - 1)) * 4; return [Math.cos(a) * rx * k, y + (o.hem ? (i % 2 ? o.hem : 0) * (r ? 0 : 1) : 0), z + Math.sin(a) * rz * k]; }));
    const skip = (r, i) => i === n - 1 || o.skip?.(r, i); this.loft(rings, col, { v: .03, ...o, open: true, skip });
    return this.loft(rings.map(r => r.map(p => [p[0] * .985, p[1], p[2] * .985]).reverse()), o.lining ?? col, { v: .03, ...o, open: true, skip: (r, i) => i === n - 1 || o.skip?.(r, n - 2 - i) });
  }
  ball(r, col, o = {}) { const g = ico(o.d || 0); return this.poly(g.v.map(p => [p[0] * r, p[1] * r, p[2] * r]), g.f, col, o); }
  rock(r, col, o = {}) { return this.ball(r, col, { d: 1, j: r * .32, v: .07, ...o }); }
  /** Plano fino con contorno (x,y) extruido en z. */
  slab(pts, t, col, o = {}) {
    const n = pts.length, A = pts.map(p => [p[0], p[1], t / 2]), B = pts.map(p => [p[0], p[1], -t / 2]), f = [[...Array(n).keys()], [...Array(n).keys()].map(i => 2 * n - 1 - i)];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([i, i + n, j + n, j]); }
    return this.poly([...A, ...B], f, col, o);
  }

  build() {
    const g = new THREE.BufferGeometry(), P = new Float32Array(this.P), n = P.length / 3, N = new Int8Array(n * 4), C = new Uint16Array(n * 4), L = new Uint16Array(n * 4);
    for (let i = 0; i < P.length; i += 9) {
      const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2];
      let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const S = this.sm && this.N;
      for (let k = 0; k < 3; k++) { const o = (i / 3 + k) * 4; if (S) { x = S[i + k * 3]; y = S[i + k * 3 + 1]; z = S[i + k * 3 + 2]; } N[o] = x * 127; N[o + 1] = y * 127; N[o + 2] = z * 127; for (let q = 0; q < 3; q++) { C[o + q] = Math.min(1, this.C[i + k * 3 + q]) * 65535; L[o + q] = Math.min(1, this.G[i + k * 3 + q] / 8) * 65535; } }
    }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(C.map((v, i) => i % 4 === 3 ? 65535 : v), 4, true));
    g.setAttribute('glow', new THREE.BufferAttribute(L, 4, true));
    return g;
  }
  get empty() { return !this.P.length; }
}
const same = (a, b) => Math.abs(a[0] - b[0]) < 1e-5 && Math.abs(a[1] - b[1]) < 1e-5 && Math.abs(a[2] - b[2]) < 1e-5;

/** Uniforms compartidos por el material estático (recorte de muros delante de la cámara). */
export const cutU = { uCam: { value: new THREE.Vector3() }, uTgt: { value: new THREE.Vector3(0, -999, 0) }, uCut: { value: 0 } };

/** chr: personajes, con sombra fría, luces cálidas, contorno iluminado y textura de pincel. */
export function makeMat({ cut = false, side = THREE.FrontSide, chr = false } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side });
  const u = m.userData.u = { uGlow: { value: new THREE.Color(0, 0, 0) }, uFlash: { value: new THREE.Color(0, 0, 0) }, uFade: { value: 1 }, uEm: { value: 1 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, cut ? cutU : {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 glow; varying vec3 vGlow; varying vec3 vWp;' + (chr ? ' varying vec3 vOp;' : ''))
      .replace('#include <project_vertex>', '#include <project_vertex>\nvGlow = glow * 8.; vWp = (modelMatrix * vec4(transformed,1.)).xyz;' + (chr ? ' vOp = position;' : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vGlow; varying vec3 vWp; uniform vec3 uGlow; uniform vec3 uFlash; uniform float uFade; uniform float uEm;
${chr ? `varying vec3 vOp;
float h31(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float brush(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }` : ''}
${cut ? 'uniform vec3 uCam; uniform vec3 uTgt; uniform float uCut;' : ''}
float bayer(vec2 p){ p=mod(floor(p),4.); return mod(p.x*2.+mod(p.y,2.)*3.+floor(p.y*.5)*1.+p.x*p.y*5.,16.)/16.+.03; }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if(uFade<.99 && uFade<bayer(gl_FragCoord.xy)) discard;
${cut ? `if(uCut>.5 && vWp.y>uTgt.y+.25){ vec3 ax=uTgt+vec3(0.,1.,0.)-uCam; float L=length(ax); ax/=L; vec3 q=vWp-uCam; float t=dot(q,ax);
 if(t<L-.6){ float d=length(q-ax*t); float r=mix(1.2,2.7,clamp(t/L,0.,1.)); float a=smoothstep(r*.6,r,d); if(a<bayer(gl_FragCoord.xy)) discard; } }` : ''}`)
      .replace('#include <emissivemap_fragment>', (chr ? `
vec3 wUp=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); float upK=dot(normal,wUp)*.5+.5; float bz=brush(vOp*vec3(24.,9.,24.))*.6+brush(vOp*vec3(60.,26.,60.))*.4;
diffuseColor.rgb*=mix(vec3(.60,.60,.78),vec3(1.12,1.07,.98),smoothstep(.12,.85,upK+(bz-.5)*.3))*(.86+.28*bz);
float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.); totalEmissiveRadiance+=rim*(diffuseColor.rgb*.8+.02)*uGlow*(.5+upK);
` : '') + 'totalEmissiveRadiance += vGlow*uEm + diffuseColor.rgb*uGlow + uFlash;');
  };
  m.customProgramCacheKey = () => 'dk2' + cut + side + chr;
  return m;
}

let haloTex;
export function haloTexture() {
  if (haloTex) return haloTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(.6, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  haloTex = new THREE.CanvasTexture(c); return haloTex;
}
export function halo(color, size, op = .6) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(), color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size); return s;
}
