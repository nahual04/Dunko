// Escenas de presentación: splash con los héroes y aldea del menú principal.
import * as THREE from 'three';
import { Geo, makeMat, mulberry, halo, lerp, smooth, damp } from './geo.js';
import { makeHero, pose, itemMeshGeo, DEF_AVATAR } from './models.js';
import { gfx, cardArt } from './gfx.js';
import { FAMILY } from './data.js';

const PI = Math.PI;
const mesh = (scene, mat, fn, seed = 1, shadow = true) => { const g = new Geo(mulberry(seed)); fn(g); const m = new THREE.Mesh(g.build(), mat); m.castShadow = m.receiveShadow = shadow; scene.add(m); return m; };
const idle = t => ({ t, spd: 0, atk: -1, combo: 0, aim: 0, roll: -1, hurt: 0, dead: 0 });

/* ================= SPLASH ================= */
export const HEROES = [
  { cls: 'enano', sex: 'h', skin: 1, hair: 2, style: 'corto', beard: 'larga', cloth: 0, helm: true, hood: false, x: -3.0, z: .5, ry: .28, gear: { arma: 'martillo' }, line: 'Primero derriba el muro,\nluego pregunta si es duro' },
  { cls: 'caballero', sex: 'h', skin: 1, hair: 0, style: 'corto', beard: 'no', cloth: 0, helm: true, hood: false, x: -1.6, z: -.05, ry: .14, gear: { escudo: 'hierro', arma: 'soldado' }, line: 'Detrás de su escudo fuerte\npasa de largo la muerte' },
  { cls: 'runico', sex: 'h', skin: 0, hair: 4, style: 'calvo', beard: 'no', cloth: 0, helm: true, hood: true, x: 0, z: .5, ry: 0, gear: {}, mask: true, line: 'Lee la runa dormida\ny la despierta encendida' },
  { cls: 'montaraz', sex: 'm', skin: 0, hair: 4, style: 'coleta', beard: 'no', cloth: 0, helm: true, hood: false, x: 1.55, z: .1, ry: -.16, gear: { arco: 'largo' }, line: 'Su flecha sale en silencio\ny abre puertas a lo lejos' },
  { cls: 'sombra', sex: 'm', skin: 1, hair: 0, style: 'corto', beard: 'no', cloth: 0, helm: true, hood: false, x: 2.85, z: .6, ry: -.3, gear: { arma: 'daga' }, line: 'Donde otros ven solo piedra,\nella un cofre entre la hiedra' },
];

/** Trazo angular de ancho variable: P = [x, y, ancho]. */
function stroke(g, P, c, o, s, shut) {
  const n = P.length; for (let i = 0; i < (shut ? n : n - 1); i++) { const [ax, ay, a] = P[i], [bx, by, b] = P[(i + 1) % n], dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, ex = dx / l * Math.min(a, .06), ey = dy / l * Math.min(b, .06); g.slab([[ax - nx * a - ex, ay - ny * a - ey], [bx - nx * b + ex, by - ny * b + ey], [bx + nx * b + ex, by + ny * b + ey], [ax + nx * a - ex, ay + ny * a - ey]].map(q => [q[0] * s, q[1] * s]), .08, c, o); }
}
/** Sello de El Eco, el símbolo del monolito: un ojo de rombo cuya voz rebota a los lados. */
export function runeGeo(g, c, e, s = 1, z = 0) {
  const o = { z, e, v: 0 }, fill = L => g.slab(L.map(q => [q[0] * s, q[1] * s]), .08, c, o);
  stroke(g, [[0, .74, .09], [-.5, 0, .09], [0, -.74, .09], [.5, 0, .09]], c, o, s, true); fill([[0, .3], [-.2, 0], [0, -.3], [.2, 0]]);
  fill([[-.07, .84], [.07, .84], [0, 1.45]]); fill([[0, -1.45], [.07, -.84], [-.07, -.84]]);
  for (const q of [-1, 1]) { stroke(g, [[q * .5, .62, .02], [q * .84, 0, .085], [q * .5, -.62, .02]], c, o, s); stroke(g, [[q * .9, .42, .015], [q * 1.14, 0, .06], [q * .9, -.42, .015]], c, o, s); }
}
/** Las tres runas que guardan los jefes y abren el Santuario. */
export const RUNES = [{ n: 'Runa del Hueso', c: 0xffc04a }, { n: 'Runa de la Ciénaga', c: 0x7fe04a }, { n: 'Runa de la Fragua', c: 0xff6a2a }];
export function keyRune(g, i, e, s = 1, z = 0) {
  const c = RUNES[i].c, o = { z, e, v: 0 }, fill = L => g.slab(L.map(q => [q[0] * s, q[1] * s]), .08, c, o);
  if (i === 0) { stroke(g, [[-.62, -.36, .09], [-.86, .6, .07], [-.36, .1, .09], [0, .92, .07], [.36, .1, .09], [.86, .6, .07], [.62, -.36, .09]], c, o, s, true); fill([[-.66, -.86], [.66, -.86], [.7, -.64], [-.7, -.64]]); }
  if (i === 1) { stroke(g, [[0, 1, .06], [-.56, .06, .1], [-.52, -.5, .1], [0, -.84, .1], [.52, -.5, .1], [.56, .06, .1]], c, o, s, true); stroke(g, [[-.3, -.2, .03], [-.08, -.06, .08], [.1, -.3, .08], [.3, -.16, .03]], c, o, s); }
  if (i === 2) { fill([[-.84, .3], [-.64, .16], [.6, .16], [.84, .36], [.84, .68], [.6, .84], [-.64, .84], [-.84, .7]]); stroke(g, [[0, .1, .11], [0, -.7, .11]], c, o, s); fill([[-.22, -.94], [.22, -.94], [.16, -.72], [-.16, -.72]]); for (const q of [-1, 1]) stroke(g, [[q * .36, -.04, .065], [q * .74, -.5, .015]], c, o, s); }
}

export class Splash {
  constructor() {
    const S = this.scene = new THREE.Scene(); S.background = new THREE.Color(0x3a3850); S.fog = new THREE.Fog(0x3f3c58, 9, 38);
    this.cam = new THREE.PerspectiveCamera(42, 1, .1, 80); this.t = 0;
    const mat = makeMat(), R = mulberry(11);
    S.add(new THREE.HemisphereLight(0x8f86c8, 0x3a3038, 1.35));
    const key = new THREE.DirectionalLight(0xffe2b8, 2.5); key.position.set(-5, 9, 9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -9, right: 9, top: 11, bottom: -4, far: 34 }); key.shadow.bias = -.0008; key.shadow.normalBias = .03; S.add(key);
    const rim = new THREE.DirectionalLight(0x8d7bff, 2.2); rim.position.set(5, 8, -9); S.add(rim);
    this.rl = new THREE.PointLight(0x9d8bff, 20, 14); this.rl.position.set(0, 6, 1.5); S.add(this.rl);
    this.fl = new THREE.PointLight(0x6fc4ff, 14, 7); S.add(this.fl);
    // suelo
    mesh(S, mat, g => {
      g.box(60, .4, 60, 0x4a4048, { y: -.42 });
      for (let i = 0; i < 90; i++) { const x = (R() - .5) * 15, z = (R() - .55) * 11; g.lathe([[.5 + R() * .5, 0], [.45 + R() * .4, .05]], 5 + (i % 3), [0x8a7355, 0x7a6650, 0x6a5a50][i % 3], { x, z, y: -.03, sz: .7, ry: R() * 6, j: .08 }); }
      for (let i = 0; i < 90; i++) { const a = R() * PI * 2, d = 3.6 + R() * 5; g.rock(.1 + R() * .35, 0x5a5468, { x: Math.cos(a) * d, z: Math.sin(a) * d * .7, y: .05, sy: .7 }); }
      for (let i = 0; i < 70; i++) { const x = (R() - .5) * 11, z = 1 + (R() - .5) * 4; for (let k = 0; k < 3; k++) g.cyl(0, .025, .16 + R() * .2, 3, 0x7d8a3a, { x: x + k * .05, z, rz: (R() - .5) * .8, rx: (R() - .5) * .8 }); }
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.rock(.7 + R() * .5, 0x2b2734, { x: s * (4.6 + R() * 1.6), z: 3.2 + R(), y: .1, sy: .8 });
    });
    // torres en ruina a los lados
    const tower = (g, x, z, s, H, c) => {
      for (let y = 0, r = 0; y < H; r++) {
        const h = .62 + R() * .3; let a = R() * .4;
        for (let i = 0; i < 9; i++) { const A = a + i / 9 * PI * 2; if (y > H - 1.6 && R() < .45) continue; g.box(1.32, h - .03, .8, c, { x: x + Math.cos(A) * 1.65 * s, z: z + Math.sin(A) * 1.65 * s, y, ry: -A + PI / 2, b: .08, bb: .05, j: .07, v: .13 }); }
        g.cyl(1.4 * s, 1.4 * s, h, 9, 0x2b2738, { x, z, y }); y += h;
      }
      g.box(4.2 * s, .7, 4.2 * s, 0x8f83b0, { x, z, y: H, b: .12, bb: .3, j: .15 });
    };
    mesh(S, mat, g => { tower(g, -5.1, -1.2, 1, 9.5, 0x77708a); tower(g, 5.1, -1.2, 1, 9.8, 0x77708a); }, 4);
    mesh(S, mat, g => { for (const [x, z, h] of [[-8, -10, 9], [8.5, -11, 10], [-4.4, -15, 7.5], [4.8, -17, 8.5], [-13, -18, 13], [13, -18, 12], [0, -22, 6]]) tower(g, x, z, 1.15, h, 0x6d6788); }, 9, false);
    // puentes colgantes rotos y velas
    mesh(S, mat, g => {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 8; i++) { const k = i / 7, x = s * (3.7 - k * 2.0), y = 5.0 - Math.sin(k * 1.9) * .75 + k * .12; g.box(.3, .11, 1.0 - R() * .2, [0x8a5230, 0x7a4526, 0x9a6238][i % 3], { x, y, z: -.6, rz: s * (.55 - k * .75), rx: (R() - .5) * .25, j: .04 }); g.box(.34, .035, .035, 0x3a2a22, { x, y: y + .5, z: -.15, rz: s * (.5 - k * .75) }); if (i % 2) g.box(.05, .55, .05, 0x6b3f22, { x, y, z: -.15 }); }
        for (let i = 0; i < 5; i++) { const h = .12 + R() * .2, x = s * (3.55 + (i % 3) * .2), z = .35 + (i > 2) * .22; g.cyl(.05, .06, h, 6, 0xe8cf9a, { x, z, y: 5.12 }).cyl(0, .04, .15, 5, 0xffc04a, { x, z, y: 5.14 + h, e: 4 }); }
        g.box(1.4, .25, 1.6, 0x6d667f, { x: s * 3.8, y: 4.88, z: -.1, b: .06, bb: .08, j: .05 });
      }
    }, 5);
    for (const s of [-1, 1]) { const l = new THREE.PointLight(0xffb04a, 12, 5); l.position.set(s * 3.4, 5.6, .7); S.add(l); const h = halo(0xffa840, 2.2, .5); h.position.set(s * 3.7, 5.42, .45); S.add(h); }
    // monolito flotante
    const M = this.mono = new THREE.Group(); M.position.set(0, 6.3, -1.6); S.add(M);
    mesh(M, mat, g => {
      const j = .16, c = 0x5d5673;
      g.lathe([[.2, -2.6], [.8, -1.9], [1.2, -.7], [1.18, .6], [1.02, 1.7], [.55, 2.35], [.2, 2.45]], 8, c, { j, sz: .7, v: .1 });
      g.lathe([[.15, -1.9], [.75, -1.3], [.85, -.2], [.5, .25], [.1, .3]], 7, 0x6d6684, { x: .3, z: .45, j, v: .1 }); g.lathe([[.1, -1.2], [.5, -.8], [.5, .5], [.2, 1]], 6, 0x514a68, { x: -.85, z: .1, j });
      g.lathe([[.1, -.8], [.45, -.5], [.4, .5], [.1, .9]], 6, 0x7a7296, { x: .95, y: .5, j });
    }, 21);
    mesh(M, mat, g => runeGeo(g, 0xc9bcff, 3.2, .78, 0), 2, false).position.set(0, 1.0, .93);
    const h = halo(0x8f7bff, 6.5, .55); h.position.set(0, 1.0, 1.1); M.add(h); this.h1 = h;
    // las tres runas del juego, cada una en su piedra
    this.keys = RUNES.map((r, i) => { const K = new THREE.Group(); S.add(K); mesh(K, mat, g => g.lathe([[.12, -.95], [.5, -.68], [.66, -.1], [.6, .42], [.3, .82], [.1, .86]], 7, 0x4a4462, { j: .07, sz: .5, v: .1 }), 50 + i); mesh(K, mat, g => keyRune(g, i, .55, .42), 2, false).position.set(0, -.03, .4); const q = halo(r.c, 2.1, .3); q.position.z = .5; K.add(q); K.userData.h = q; return K; });
    this.bits = []; for (let i = 0; i < 16; i++) { const a = R() * 6, m = mesh(S, mat, g => g.rock(.06 + R() * .16, 0x5d5673), i + 30); m.position.set(Math.cos(a) * (1.3 + R()), 2.9 + R() * 5.6, -1.5 + Math.sin(a) * .8); m.userData = { y: m.position.y, p: R() * 6 }; this.bits.push(m); }
    // héroes
    this.h = HEROES.map(h => { const m = makeHero(h, h.gear); m.group.position.set(h.x * 1.12, 0, h.z + 1); m.group.rotation.y = h.ry; S.add(m.group); m.group.scale.setScalar(h.cls === 'runico' ? 1.62 : h.cls === 'caballero' ? 1.45 : h.cls === 'sombra' ? 1.2 : 1.36); return m; });
    const st = this.staff = new THREE.Mesh(itemMeshGeo('baston'), mat); st.castShadow = true; st.position.set(.84, 1.35, 1.95); st.scale.setScalar(1.66); S.add(st);
    this.flame = halo(0x6fc4ff, 1.7, .9); this.flame.position.set(.84, 3.5, 1.95); S.add(this.flame); this.fl.position.set(.84, 3.5, 2.4);
    this.fire = mesh(S, mat, g => { g.lathe([[.05, 0], [.17, .16], [.1, .42], [0, .72]], 6, 0xa9e0ff, { e: 3, j: .03 }); }, 3, false); this.fire.position.set(.84, 3.22, 1.95);
    this.pos = new THREE.Vector3(0, 3, 14); this.look = new THREE.Vector3(0, 3, 0); this.first = true;
  }
  /** focus: -1 = plano general, 0..4 = héroe */
  update(dt, focus) {
    const t = this.t += dt;
    this.mono.position.y = (gfx.h > gfx.w ? 6.3 : 5.75) + Math.sin(t * .7) * .16; this.mono.rotation.y = Math.sin(t * .3) * .12; this.h1.material.opacity = .5 + Math.sin(t * 2) * .1; this.rl.intensity = 20 + Math.sin(t * 2) * 5;
    const up = gfx.h > gfx.w; this.keys.forEach((K, i) => { K.visible = focus < 0; K.position.set((i - 1) * (up ? 1.62 : 2.1), (i === 1 ? (up ? 9.95 : 8.8) : up ? 9.2 : 7.75) + Math.sin(t * .9 + i * 2) * .09, -1); K.rotation.set(0, Math.sin(t * .6 + i * 1.7) * .22, 0); K.scale.setScalar(up ? .95 : .78); K.userData.h.material.opacity = .28 + Math.sin(t * 2.2 + i * 2.1) * .1; });
    for (const b of this.bits) { b.position.y = b.userData.y + Math.sin(t * .8 + b.userData.p) * .18; b.rotation.y += dt * .4; }
    this.fire.scale.set(1 + Math.sin(t * 13) * .08, 1 + Math.sin(t * 9) * .15, 1); this.fire.rotation.y += dt * 2;
    this.h.forEach((m, i) => {
      m.group.visible = focus < 0 || focus === i; const s = idle(t + i * 1.3), cls = HEROES[i].cls;
      if (cls === 'caballero') s.block = true;
      if (cls === 'montaraz') s.aim = focus === i ? 1 : .55;
      pose(m, s, dt); m.group.position.x = HEROES[i].x * (gfx.h > gfx.w ? .74 : 1.12);
      if (cls === 'enano') { m.rig.aR.rotation.set(-1.25, 0, -.75); m.rig.aRe.rotation.x = -1.45; m.rig.handR.rotation.x = PI / 2 + .4; }
      if (cls === 'runico') { m.rig.aL.rotation.set(-.85, .2, .35); m.rig.aLe.rotation.x = -.75; }
      if (cls === 'sombra') { m.rig.aR.rotation.set(-.7, .4, -.1); m.rig.aRe.rotation.x = -1.2; }
    });
    this.staff.visible = this.fire.visible = this.flame.visible = focus < 0 || focus === 2;
    const P = new THREE.Vector3(), L = new THREE.Vector3(), tall = gfx.h > gfx.w;
    if (focus < 0) { const z = tall ? 15.2 * Math.max(1, .53 * gfx.h / gfx.w) : 15; P.set(Math.sin(t * .25) * .5, tall ? 2.3 : 2.1, z); L.set(0, tall ? 4.15 : 4.95, 0); }
    else { const h = HEROES[focus], hx = h.x * (tall ? .74 : 1.12), y = h.cls === 'enano' ? 1.4 : h.cls === 'runico' ? 2.3 : h.cls === 'sombra' ? 1.6 : 1.85; P.set(hx + Math.sin(h.ry) * 3 + (tall ? 0 : .5), y + .1, h.z + 1 + (tall ? 5.2 : 4.2)); L.set(hx + (tall ? 0 : 1.1), y - (tall ? .5 : 0), h.z + 1); }
    const k = this.first ? 999 : focus < 0 ? 2.2 : 5; this.first = false;
    this.pos.lerp(P, 1 - Math.exp(-k * dt)); this.look.lerp(L, 1 - Math.exp(-k * dt));
    this.cam.position.copy(this.pos); this.cam.lookAt(this.look);
  }
}

/* ================= ALDEA (HOME) ================= */
function roof(g, w, d, rise, col, R, over = .45) {
  // Dos aguas con tejas individuales sobre el eje x.
  const L = Math.hypot(d / 2 + over, rise * (1 + over / (d / 2))), a = Math.atan2(rise, d / 2);
  for (const s of [1, -1]) g.at(0, rise, 0, s > 0 ? 0 : PI, g => g.at(0, 0, 0, 0, g => {
    g.box(w + over * 2, .1, L, 0x4a2f22, { z: L / 2, y: -.06 });
    const rows = Math.round(L / .52), n = Math.round((w + over * 2) / .56);
    for (let r = 0; r < rows; r++) for (let i = 0; i <= n; i++) {
      const tw = (w + over * 2) / n, x = -w / 2 - over + (i + (r % 2 ? .5 : 0)) * tw; if (x > w / 2 + over + .05) continue;
      const dk = 1 - R() * .16; const c = new THREE.Color(col).multiplyScalar(dk).getHex();
      g.box(tw * (.9 + R() * .12), .09, .72, c, { x, y: .06 + R() * .03, z: L - r * (L / rows) - .3, rx: .1 + R() * .05, ry: (R() - .5) * .1, rz: (R() - .5) * .06, b: .025, j: .035 });
    }
  }, 1, a));
  g.box(w + over * 2.1, .16, .3, new THREE.Color(col).multiplyScalar(.85).getHex(), { y: rise - .02, b: .04, j: .03 });
}
function house(g, { w = 5, d = 4, h = 2.4, rise = 2.1, roofC, wallC = 0xe9cfa0, stilts = 0, chim = 1, dormer = 0 }, R) {
  const T = 0x6b2f22, y = stilts;
  if (stilts) { for (const x of [-w / 2 + .2, 0, w / 2 - .2]) for (const z of [-d / 2 + .2, d / 2 - .2]) g.box(.24, stilts + .1, .24, T, { x, z, j: .03 }); g.box(w + .3, .2, d + .3, 0x7a3a28, { y: y - .1 }); }
  else for (let i = 0; i < 26; i++) { const p = i / 26 * 2 * (w + d); const [x, z] = p < w ? [p - w / 2, d / 2] : p < w + d ? [w / 2, d / 2 - (p - w)] : p < 2 * w + d ? [w / 2 - (p - w - d), -d / 2] : [-w / 2, (p - 2 * w - d) - d / 2]; g.rock(.3, 0xb9aa98, { x, z, y: .05, sy: .8 }); }
  g.box(w, h, d, wallC, { y, v: .02 });
  // frontón
  for (const s of [-1, 1]) { g.poly([[s * w / 2, y + h, -d / 2], [s * w / 2, y + h, d / 2], [s * w / 2, y + h + rise, 0]], [s > 0 ? [0, 2, 1] : [0, 1, 2]], wallC); g.box(.14, rise, .2, T, { x: s * w / 2, y: y + h }); for (const q of [-1, 1]) g.box(.12, 1.1, .14, T, { x: s * w / 2, z: q * d * .3, y: y + h - .1, rx: -q * .62 }); }
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) g.box(.3, h + .05, .3, T, { x, z, y, j: .03 });
  for (const z of [-d / 2, d / 2]) { g.box(w + .3, .24, .2, T, { z, y: y + h - .2 }).box(w + .2, .2, .18, T, { z, y }); for (const x of [-w / 4, w / 4]) g.box(.18, h, .16, T, { x, z: z * 1.01, y }); g.box(.14, h * 1.05, .14, T, { x: -w * .375, z: z * 1.01, y, rz: .38 }); }
  for (const x of [-w / 2, w / 2]) g.box(.2, .24, d + .2, T, { x, y: y + h - .2 }).box(.2, .2, d, T, { x, y });
  const win = (x, z, ry) => g.at(x, y + h * .42, z, ry, g => { g.box(.86, .8, .08, T, {}).box(.64, .58, .06, 0xffd27a, { y: .11, z: .03, e: .35 }).box(.05, .6, .04, T, { y: .1, z: .07 }).box(.66, .05, .04, T, { y: .38, z: .07 }); for (const s of [-1, 1]) g.box(.36, .76, .06, 0x8a4a2c, { x: s * .62, y: .02, z: .06, ry: s * .35 }); });
  win(0, d / 2 + .02, 0); win(0, -d / 2 - .02, PI); win(w / 2 + .02, d * .22, PI / 2); win(-w / 2 - .02, d * .22, -PI / 2);
  g.at(w * .36, y, d / 2 + .04, 0, g => { g.box(1.05, 1.75, .12, T, {}).box(.8, 1.55, .1, 0x8a4a2c, { z: .05 }); for (const q of [.4, 1.1]) g.box(.8, .1, .04, 0x3a2a26, { y: q, z: .11 }); g.ball(.05, 0xd0a045, { x: .25, y: .8, z: .14 }); });
  g.at(0, y + h - .05, 0, 0, g => roof(g, w, d, rise, roofC, R));
  if (chim) { const x = -w * .3; for (let i = 0; i < 7; i++) g.box(.62, .34, .62, 0xc4ab8c, { x, z: d * .22, y: y + h + .3 + i * .34, j: .05, b: .04, v: .1 }); g.box(.8, .16, .8, 0x9a8468, { x, z: d * .22, y: y + h + 2.7 }); }
  if (dormer) g.at(-w * .05, y + h + rise * .32, d * .3, 0, g => { g.box(1.1, .9, 1, wallC, {}).box(.6, .55, .06, 0xffd27a, { y: .15, z: .5, e: .35 }).box(.05, .6, .05, T, { y: .12, z: .54 }); for (const s of [-1, 1]) g.box(.95, .1, 1.5, roofC, { x: s * .36, y: .98, z: .1, rz: -s * .75, j: .03 }); });
}
export function pine(g, x, z, s, R, y = 0) {
  g.at(x, y, z, R() * 6, g => {
    g.cyl(.1, .16, .8, 6, 0x5a3424);
    for (let i = 0; i < 5; i++) { const r = 1.05 - i * .19, yy = .5 + i * .52, n = 9, off = R(); g.loft([0, 1].map(k => Array.from({ length: n * 2 }, (_, q) => { const a = q / (n * 2) * PI * 2 + off, rr = k ? .06 : r * (q % 2 ? 1.06 : .68) * (1 + (R() - .5) * .16); return [Math.cos(a) * rr, k ? yy + .82 : yy - (q % 2 ? .14 : -.05), Math.sin(a) * rr]; })), [0x5f7f34, 0x6f8f3a, 0x82a044, 0x93ad4c, 0xa9bd58][i], { v: .09 }); }
  }, s);
}
function barrel(g, x, z, o = {}) { g.at(x, o.y || 0, z, o.ry || 0, g => { g.lathe([[.27, 0], [.36, .25], [.37, .5], [.28, .82]], 9, 0x9a5a34, { v: .12 }); for (const y of [.14, .6]) g.lathe([[y < .3 ? .33 : .365, y], [y < .3 ? .345 : .36, y + .07]], 9, 0xc9b49a); g.cyl(.24, .24, .02, 9, 0x7a4428, { y: .81 }); }, 1, o.rx || 0, 0); }

export class Home {
  constructor() {
    const S = this.scene = new THREE.Scene(); S.background = new THREE.Color(0xcfe0ea); S.fog = new THREE.Fog(0xd6dcd8, 34, 80);
    this.cam = new THREE.PerspectiveCamera(40, 1, .5, 120); this.t = 0;
    const mat = this.mat = makeMat(), R = mulberry(23);
    S.add(this.hemi = new THREE.HemisphereLight(0xe8efff, 0x9a7a58, 1.75));
    const sun = this.sun = new THREE.DirectionalLight(0xffdca4, 3.4); sun.position.set(-14, 20, -5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; S.add(sun);
    // terreno: tierra en el centro, hierba alrededor
    mesh(S, mat, g => {
      const N = 44, D = 60, H = (i, k) => { const x = i / N * D - D / 2, z = k / N * D - D / 2, r = Math.hypot(x, z); return [x + (i % N ? Math.sin(i * 7 + k * 3) * .3 : 0), Math.max(0, r - 11) * .12 * (Math.sin(i * 1.3) * .4 + .7) + Math.sin(i * 3.1 + k * 1.7) * .05, z + Math.cos(i * 5 + k * 2) * .3]; };
      const dirt = new THREE.Color(0x8f6846), grass = new THREE.Color(0x7c8044), c = new THREE.Color();
      for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const a = H(i, k), b = H(i, k + 1), d = H(i + 1, k + 1), e = H(i + 1, k), r = Math.hypot(a[0] * .85, a[2]); const m = smooth((r - 4.5 + Math.sin(i * 2.1 + k) * 1.4) / 6); g.poly([a, b, d, e], (i + k) % 2 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]], c.copy(dirt).lerp(grass, m).getHex(), { v: .035 }); }
    }).castShadow = false;
    mesh(S, mat, g => {
      g.at(-8.4, 0, 2.6, .35, g => house(g, { w: 5.6, d: 5, h: 2.7, rise: 2.7, roofC: 0x7f9cc8, wallC: 0xe0a85e, chim: 0 }, R));
      g.at(-4.6, 0, -8.6, .1, g => house(g, { w: 7, d: 5, h: 2.3, rise: 2.8, roofC: 0x5a504e, stilts: 1.2 }, R));
      g.at(5.8, 0, -5.4, -.35, g => house(g, { w: 6, d: 4.4, h: 2.1, rise: 2.4, roofC: 0xd8343a, wallC: 0xecc995, dormer: 1 }, R));
      g.at(10, 0, 2.6, -.7, g => house(g, { w: 5, d: 4.4, h: 2, rise: 2.1, roofC: 0xa8753c, wallC: 0xecc995 }, R));
    }, 3);
    mesh(S, mat, g => {
      for (const [x, z, s] of [[-2.7, -3.6, 1.35], [-.9, -5, .95], [2.2, -4.2, 1.05], [3.3, -2.4, .85], [-5.8, 7.2, 1.2], [-1.6, 7.4, 1.25], [7.6, 7.4, 1.35], [-12, -3, 1.3], [-10.6, -6.6, 1.5], [1.2, -11, 1.6], [3.6, -12.5, 1.4], [10.8, -8.6, 1.6], [12.6, -4, 1.3], [-13, 8, 1.6], [13, 7.6, 1.5], [6.2, -11, 1.3], [-8.6, -13, 1.4]]) pine(g, x, z, s, R);
      for (let i = 0; i < 46; i++) { const a = -PI * (.02 + R() * .96), d = 16.5 + R() * 9, r = 2 + R() * 2.6; g.rock(r, [0xcbb6a4, 0xbfa794, 0xd8c4b0][i % 3], { x: Math.cos(a) * d, z: Math.sin(a) * d, y: r * .35 + (d - 16) * .5, sy: 1 + R() * .4, ry: R() * 6 }); }
      for (const [cx, cz, n] of [[-1.2, .4, 14], [3.8, 2.6, 18], [1.6, 4.2, 14], [-3, -5.6, 10], [6.6, .4, 12]]) for (let i = 0; i < n; i++) g.lathe([[.2, 0], [.17, .09]], 6, 0xdfe3e6, { x: cx + (R() - .5) * 3, z: cz + (R() - .5) * 2, sz: .75, ry: R() * 6, j: .05, s: .8 + R() * .6 });
      barrel(g, -3.6, 2.6); g.at(-2.7, .36, 3.4, .7, g => barrel(g, 0, 0, { rx: PI / 2 })); barrel(g, .4, -3.2); barrel(g, 7.6, -1.6);
      // leña, tocón con hacha
      g.at(2.7, 0, .1, .35, g => { for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - r; i++) g.cyl(.17, .17, 1.15, 7, 0x8a5230, { rx: PI / 2, x: (i + r / 2) * .34 - .7, y: .17 + r * .29, z: -.55, v: .15 }).cyl(.13, .13, .02, 7, 0xe0b070, { rx: PI / 2, x: (i + r / 2) * .34 - .7, y: .17 + r * .29, z: .6 }); for (const s of [-1, 1]) g.box(.12, 1.5, .12, 0x6b2f22, { x: s * 1.0 - .02, z: .3 }); });
      g.cyl(.34, .42, .55, 9, 0x8a5230, { x: .9, z: 1.2 }).cyl(.3, .3, .02, 9, 0xe0b070, { x: .9, z: 1.2, y: .55 });
      // cercas
      const fence = (x, z, ry, n) => g.at(x, 0, z, ry, g => { for (let i = 0; i < n; i++) g.box(.24, .75 + R() * .3, .08, 0x7a2f22, { x: i * .34, rz: (R() - .5) * .14, j: .04 }); g.box(n * .34, .1, .06, 0x6b2f22, { x: (n - 1) * .17, y: .5, z: -.07 }); });
      fence(-2.9, -2.1, 0, 10); fence(8.4, 5.3, -.6, 9); fence(-11.6, 6.6, .4, 8);
      for (let i = 0; i < 60; i++) { const a = R() * 6.3, d = 6.5 + R() * 8, x = Math.cos(a) * d, z = Math.sin(a) * d; for (let k = 0; k < 5; k++) g.cyl(0, .06, .3 + R() * .35, 3, [0x8fa044, 0x6f8f3a][k % 2], { x: x + (R() - .5) * .4, z: z + (R() - .5) * .4, rz: (R() - .5), rx: (R() - .5) }); }
      g.at(-1, 0, -1.7, .1, g => { g.box(1.3, .09, .4, 0x9a5a34, { y: .42 }); for (const s of [-1, 1]) g.box(.1, .42, .34, 0x7a3a28, { x: s * .5 }); });
    }, 8);
    const ax = this.ax = new THREE.Mesh(itemMeshGeo('hacha'), mat); ax.position.set(.62, 1.1, 1.2); ax.rotation.set(0, 0, -2.3); ax.castShadow = true; S.add(ax);
    this.smoke = []; for (let i = 0; i < 10; i++) { const h = halo(0xffffff, 1, .16); h.material.blending = THREE.NormalBlending; S.add(h); this.smoke.push(h); }
    this.hero = null; this.mode = 'menu'; this.pos = new THREE.Vector3(2, 14, 17); this.look = new THREE.Vector3(0, 0, -1); this.turn = 0; this.first = true;
  }
  /** Los familiares rescatados esperan junto a la casa. */
  setFamily(g) {
    for (const m of this.fam || []) this.scene.remove(m.group); this.fam = FAMILY.filter(f => g?.flags[f.id]).map(f => { const i = FAMILY.indexOf(f), m = makeHero({ ...DEF_AVATAR, skin: g.av.skin, ...f.av, helm: false }); m.group.position.set([3.1, 4.3, 5.2, 2.5][i], 0, [1.7, 2.3, 1.5, 2.9][i]); m.group.rotation.y = [-.5, -.7, -.8, -.3][i]; this.scene.add(m.group); return m; });
  }
  setHero(av, gear) {
    if (!this.card) { // carta detrás del héroe mientras se personaliza
      const T = new THREE.TextureLoader().load(cardArt('t', 2)); T.colorSpace = THREE.SRGBColorSpace; const K = this.card = new THREE.Group(), P = (w, h, m, z) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial(m)); q.position.z = z; K.add(q); }; P(2.1, 2.9, { color: 0x1a0f0d }, 0); P(1.94, 2.72, { map: T }, .01); K.position.set(1.2, 1.36, 2.2); K.rotation.z = -.035; this.scene.add(K);
    }
    if (this.hero) this.scene.remove(this.hero.group);
    this.hero = makeHero(av, gear); this.hero.group.position.set(1.2, 0, 3.1); this.scene.add(this.hero.group);
  }
  update(dt) {
    const t = this.t += dt, tall = gfx.h > gfx.w;
    this.smoke.forEach((h, i) => { const k = (t * .12 + i / 10) % 1; h.position.set(3.9 + k * 2.2 + Math.sin(k * 5 + i) * .2, 5.6 + k * 4.5, -4.0 - k); h.scale.setScalar(.5 + k * 2.4); h.material.opacity = .28 * (1 - k) * smooth(k * 6); });
    if (this.card) this.card.visible = this.mode === 'avatar'; (this.fam || []).forEach((m, i) => pose(m, idle(t + i * 1.7), dt)); if (this.hero) { pose(this.hero, idle(t), dt); this.hero.group.rotation.y = damp(this.hero.group.rotation.y, this.mode === 'avatar' ? this.turn : .15, 8, dt); }
    const P = new THREE.Vector3(), L = new THREE.Vector3(), a = Math.sin(t * .1) * .16 + .1;
    if (this.mode === 'avatar') { P.set(1.2, 1.75, 3.1 + (tall ? 5.6 : 4.4)); L.set(1.2, tall ? .15 : .92, 3.1); }
    else { const d = tall ? 21 : 18; P.set(Math.sin(a) * d + 1, tall ? 15.5 : 12.6, Math.cos(a) * d - 1); L.set(tall ? .5 : -1.5, tall ? -1.2 : .3, -1); }
    const k = this.first ? 999 : 3.2; this.first = false;
    this.pos.lerp(P, 1 - Math.exp(-k * dt)); this.look.lerp(L, 1 - Math.exp(-k * dt)); this.cam.position.copy(this.pos); this.cam.lookAt(this.look);
  }
}
