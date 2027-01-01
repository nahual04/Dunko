// Personajes, criaturas y armas low-poly con esqueleto de piezas y animación procedural.
import * as THREE from 'three';
import { Geo, makeMat, mulberry, clamp, lerp, damp, smooth, halo } from './geo.js';
import { CLASSES, ITEMS, SKINS, HAIRS, CLOTHS } from './data.js';

const PI = Math.PI;
// Arco vertical con la panza hacia delante cuando el brazo apunta al frente.
const BOWQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)));
const node = (parent, x = 0, y = 0, z = 0) => { const n = new THREE.Group(); n.position.set(x, y, z); parent.add(n); return n; };
// Las criaturas se repiten mucho: su geometría se construye una vez por especie.
const kept = {}; let kind = null, part = 0;
function put(parent, mat, fn, seed = 3) {
  const key = kind && kind + part++; let geo = key && kept[key];
  if (!geo) { const g = new Geo(mulberry(seed), .55); fn(g); if (g.empty) return null; geo = g.build(); if (key) kept[key] = geo; }
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = false; parent.add(m); return m;
}
const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();
const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();

/* ---------------- armas ---------------- */
// Las armas apuntan hacia +y con la empuñadura en el origen.
export function itemGeo(it, g = new Geo(mulberry(5), .6)) {
  const c = it.c, h = it.g ?? 0x6b4526, e = it.e || 0, dk = shade(c, .6);
  switch (it.k) {
    case 'espada': case 'mandoble': {
      const L = it.k === 'mandoble' ? 1.35 : .92, w = it.k === 'mandoble' ? .17 : .12;
      g.cyl(.028, .03, .26, 5, h, { y: -.2 }).ball(.05, dk, { y: -.22 });
      g.box(w * 2.6, .06, .08, dk, { y: .05, b: .02 });
      g.slab([[-w / 2, .1], [w / 2, .1], [w * .46, L * .82], [0, L], [-w * .46, L * .82]], .035, c, { e, v: .02 });
      g.box(.03, L * .7, .05, shade(c, 1.25), { y: .1, e }); break;
    }
    case 'daga':
      g.cyl(.025, .03, .16, 5, h, { y: -.12 }).box(.2, .05, .07, dk, { y: .04 });
      g.slab([[-.05, .08], [.05, .08], [.06, .34], [0, .56], [-.04, .34]], .03, c, { e }); break;
    case 'hacha':
      g.cyl(.03, .035, 1.05, 5, h, { y: -.3 });
      g.slab([[.02, .5], [.3, .38], [.38, .6], [.3, .84], [.02, .7]], .06, c, { e }).slab([[-.02, .52], [-.16, .58], [-.16, .66], [-.02, .7]], .06, dk); break;
    case 'martillo':
      g.cyl(.035, .04, 1.05, 6, h, { y: -.3 });
      g.box(.52, .32, .32, c, { y: .62, b: .05, bb: .05 }).box(.1, .36, .36, shade(c, .7), { y: .6, x: -.15 }).box(.1, .36, .36, shade(c, .7), { y: .6, x: .15 }); break;
    case 'lanza':
      g.cyl(.025, .025, 1.75, 5, h, { y: -.65 }).cyl(.05, .04, .1, 5, dk, { y: 1.05 });
      g.slab([[-.03, 1.12], [.03, 1.12], [.09, 1.25], [0, 1.52], [-.09, 1.25]], .04, c, { e }); break;
    case 'baston':
      g.cyl(.03, .045, 1.7, 5, h, { y: -.75 });
      for (let i = 0; i < 4; i++) g.box(.04, .3, .04, h, { x: Math.cos(i * PI / 2) * .09, z: Math.sin(i * PI / 2) * .09, y: .9, rz: -Math.cos(i * PI / 2) * .35, rx: Math.sin(i * PI / 2) * .35 });
      g.ball(.12, c, { y: 1.2, e: 1.5, sy: 1.5 }); break;
    case 'arco': {
      const p = [[-.02, -.72], [.09, -.6], [.19, -.35], [.2, 0], [.19, .35], [.09, .6], [-.02, .72]];
      for (let i = 0; i < 6; i++) {
        const [a, b] = p[i], [x, y] = p[i + 1], dx = x - a, dy = y - b, l = Math.hypot(dx, dy);
        g.box(.055, l + .02, .06, i === 2 || i === 3 ? h : c, { x: a, y: b, rz: -Math.atan2(dx, dy), e });
      }
      g.box(.012, 1.44, .012, 0xe9e0c8, { x: -.02, y: -.72 }); break;
    }
    case 'redondo':
      g.lathe([[.4, 0], [.42, .03], [.36, .07]], 9, c, { rx: PI / 2 }).lathe([[.43, 0], [.45, .02], [.43, .045]], 9, h, { rx: PI / 2 }).ball(.1, h, { z: .08 }); break;
    case 'cometa': case 'torre': {
      const P = it.k === 'torre' ? [[-.34, .5], [.34, .5], [.4, .3], [.36, -.35], [0, -.6], [-.36, -.35], [-.4, .3]] : [[-.32, .42], [0, .5], [.32, .42], [.34, .05], [0, -.58], [-.34, .05]];
      g.slab([...P].reverse(), .06, h).slab([...P].reverse().map(p => [p[0] * .84, p[1] * .84]), .1, c);
      g.slab([[0, .2], [-.13, 0], [0, -.24], [.13, 0]], .16, shade(h, 1.2), { e }); break;
    }
    case 'cuero': case 'malla': case 'placas': {
      const pl = it.k === 'placas', ml = it.k === 'malla'; g.limb([[-.16, .2, .15], [-.05, .165, .125], [.05, .16, .12], [.2, .21, .15], [.31, .225, .15], [.39, .17, .12], [.44, .1, .1], [.45, .08, .08]], 16, c, { e });
      for (const f of [1, -1]) g.cloth([[-.34, .24, .19], [-.24, .22, .17], [-.12, .2, .155]], f > 0 ? -.1 : PI - .1, f > 0 ? PI + .1 : 2 * PI + .1, 13, shade(c, .8), { fold: .02, hem: pl ? 0 : .04 });
      g.limb([[-.13, .19, .14], [-.12, .205, .155], [-.07, .195, .145], [-.06, .18, .13]], 16, pl || ml ? h : shade(h, .8)).box(.07, .07, .03, 0xe2b04a, { y: -.13, z: .15, b: .01 });
      if (pl) g.tube([[0, -.04, .135, .02, .014], [0, .12, .155, .024, .014], [0, .32, .15, .02, .014]], 5, shade(c, 1.35)).tube([[-.17, .36, .06, .014], [-.08, .3, .15, .014], [0, .28, .165, .014], [.08, .3, .15, .014], [.17, .36, .06, .014]], 5, h);
      if (ml) for (let y = 0; y < 5; y++) for (let x = -3; x < 4; x++) g.ball(.017, shade(c, 1.3), { x: x * .045 + (y % 2) * .022, y: .02 + y * .06, z: Math.sqrt(Math.max(.1, 1 - (x * .045 / .2) ** 2)) * (.13 + y * .006) }); if (!pl && !ml) for (const s of [-1, 1]) g.tube([[s * .15, .4, .05, .024, .01], [s * .06, .2, .15, .024, .01], [-s * .1, -.05, .13, .024, .01]], 4, h);
      for (const s of [-1, 1]) if (it.k === 'cuero') g.limb([[-.14, .075], [-.02, .09], [.05, .06], [.07, .01]], 10, h, { x: s * .235, y: .33 }); else for (let i = 0; i < 3; i++) g.limb([[-.12 + i * .05, .1, .105], [-.05 + i * .05, .115, .12], [.02 + i * .05, .07]], 11, i % 2 ? h : shade(pl ? c : h, 1.1), { x: s * .25, y: .34 }); break;
    }
    case 'capucha': case 'yelmo': case 'cuernos': case 'corona': headgear(g, it.k, c, h, e); break;
    case 'amuleto':
      for (let i = 0; i < 9; i++) { const a = PI * (.12 + i / 8 * .76); g.ball(.03, 0xcdb27a, { x: Math.cos(a) * .26, y: Math.sin(a) * -.3 + .3 + .12 }); }
      g.at(0, -.0, 0, 0, () => g.ball(.15, c, { e, sy: 1.35 }).lathe([[.09, .13], [.1, .2]], 6, h)); break;
    case 'antorcha':
      g.limb([[-.24, .016], [-.22, .024], [.2, .028], [.3, .034]], 7, 0x6b4526).limb([[-.1, .031], [.06, .033]], 7, 0x3a2a26); for (const y of [-.08, -.02, .04]) g.limb([[y, .036], [y + .018, .036]], 7, 0x7a5a3a);
      g.limb([[.24, .04], [.28, .062], [.42, .07], [.47, .05]], 8, 0x8a7452, { j: .012 }).limb([[.27, .068], [.3, .07]], 8, 0x4b4550).limb([[.4, .076], [.43, .076]], 8, 0x4b4550).ball(.05, 0xff7a22, { y: .47, e: 1.5, d: 1 }); break;
    case 'flecha':
      g.box(.025, .75, .025, 0x9a6a35, { y: -.3 }).slab([[-.05, .44], [.05, .44], [0, .6]], .03, c, { e }).box(.1, .14, .01, 0xe9e0c8, { y: -.3 }).box(.01, .14, .1, 0xe9e0c8, { y: -.3 }); break;
  }
  if (it.fg) { if (it.slot === 'armadura') g.at(0, 0, 0, 0, g => forged(g, 'armadura', it.fg, c, { z: .165, W: 1 }), .9); else forged(g, it.slot, it.fg, c); }
  return g;
}
const itemCache = {};
export function itemMeshGeo(id) { return itemCache[id] ||= itemGeo(typeof id === 'string' && ITEMS[id] ? ITEMS[id] : EXTRA[id]).build(); }
export const EXTRA = {
  baston: { k: 'baston', c: 0x7fc4ff, g: 0x5b3a26 }, flecha: { k: 'flecha', c: 0xc3ccd4 }, fuego: { k: 'flecha', c: 0xff8a2a, e: 2 },
  hueso: { k: 'espada', c: 0xa79c86, g: 0x5a4a3a }, porra: { k: 'hacha', c: 0x6d6258, g: 0x5a3b26 }, alabarda: { k: 'lanza', c: 0xa892e8, g: 0x2c2740, e: .5 },
  antorcha: { k: 'antorcha', c: 0xffa048 }, mazo: { k: 'martillo', c: 0x6b5a4a, g: 0x4a3020 }, arcohueso: { k: 'arco', c: 0xb8ab90, g: 0x6b4526 },
};

function headgear(g, k, c, trim, e = 0) {
  const dk = shade(c, .72), lt = shade(c, 1.2), open = (r0, r1) => (r, i) => r >= r0 && r < r1 && i > 0 && i < 4;
  switch (k) {
    case 'capucha':
      g.limb([[-.27, .235, .22, 0, -.05], [-.12, .268, .262, 0, -.04], [.04, .27, .275, 0, -.045], [.16, .235, .25, 0, -.06], [.27, .14, .17, 0, -.1], [.33, .03, .05, 0, -.17]], 12, c, { skip: open(0, 3), open: true });
      // borde vuelto de la capucha y pico trasero
      g.tube([[-.2, -.26, .1, .035, .028], [-.225, -.1, .13, .036, .03], [-.205, .06, .165, .036, .03], [-.12, .175, .18, .036, .03], [0, .205, .188, .036, .03], [.12, .175, .18, .036, .03], [.205, .06, .165, .036, .03], [.225, -.1, .13, .036, .03], [.2, -.26, .1, .035, .028]], 6, lt);
      g.tube([[0, .27, -.14, .09, .07], [0, .22, -.29, .06, .05], [0, .08, -.36, .012]], 6, dk); break;
    case 'yelmo':
      g.limb([[-.24, .2, .205, 0, -.03], [-.12, .235, .245, 0, -.02], [.05, .25, .262, 0, -.01], [.16, .232, .25], [.26, .15, .17, 0, -.01], [.325, .02, .03, 0, -.02]], 12, c, { skip: open(0, 2), open: true });
      g.tube([[-.18, -.24, .13, .022, .03], [-.205, -.1, .155, .022, .03], [-.19, .05, .18, .022, .03]], 5, trim).tube([[.18, -.24, .13, .022, .03], [.205, -.1, .155, .022, .03], [.19, .05, .18, .022, .03]], 5, trim);
      g.limb([[.035, .262, .275, 0, -.01], [.05, .272, .286, 0, -.01], [.085, .27, .283, 0, -.01], [.1, .25, .265, 0, -.01]], 12, trim).slab([[-.022, .08], [.022, .08], [.03, -.04], [0, -.07], [-.03, -.04]].reverse(), .03, trim, { z: .262 });
      g.tube([[0, .1, .285, .02], [0, .25, .2, .024], [0, .345, .02, .026], [0, .29, -.17, .024], [0, .1, -.28, .018]], 5, trim);
      for (const s of [-1, 1]) g.ball(.028, lt, { x: s * .262, y: .07, z: 0, d: 1 }); g.limb([[-.3, .2, .19, 0, -.08], [-.22, .205, .205, 0, -.05]], 12, dk, { skip: (r, i) => i > 0 && i < 4, open: true }); break;
    case 'yelmoc':
      g.limb([[-.22, .22, .23], [-.02, .262, .27], [.14, .245, .25], [.27, .13, .14], [.33, .01]], 10, c); g.box(.36, .055, .1, 0x15131a, { z: .21 }).box(.05, .3, .08, trim, { y: -.18, z: .24 }).box(.05, .12, .42, trim, { y: .24 }); break;
    case 'cuernos': case 'gorro':
      g.limb([[.03, .245, .255], [.1, .26, .27], [.2, .215, .225], [.29, .1, .11], [.33, .015]], 12, c).limb([[.015, .262, .275], [.03, .28, .292], [.085, .278, .29], [.1, .258, .27]], 12, trim).slab([[-.024, .05], [.024, .05], [.03, -.05], [0, -.09], [-.03, -.05]].reverse(), .035, trim, { z: .27 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + .39; g.ball(.02, shade(trim, 1.35), { x: Math.cos(a) * .28, y: .058, z: Math.sin(a) * .292 }); } g.tube([[-.245, .1, 0, .016], [0, .345, 0, .02], [.245, .1, 0, .016]], 5, trim);
      if (k === 'cuernos') for (const s of [-1, 1]) g.tube([[s * .22, .12, 0, .07], [s * .34, .15, .01, .062], [s * .43, .25, .03, .044], [s * .45, .38, .05, .02], [s * .43, .46, .06, .004]], 7, 0xe2d9c0); break;
    case 'corona':
      g.limb([[.075, .222, .232], [.085, .24, .25], [.17, .245, .255], [.18, .225, .235]], 14, c); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + PI / 2; g.at(Math.cos(a) * .235, .17, Math.sin(a) * .245, 0, g => g.cyl(.004, .045, i ? .11 : .17, 4, c).ball(.018, trim, { y: i ? .11 : .17, e: .6 })); } g.ball(.032, trim, { z: .255, y: .125, e: .8, d: 1 }); break;
    case 'mitra': // tocado rúnico, tan alto como cualquier yelmo: rostro a la vista
      g.limb([[-.27, .225, .21, 0, -.05], [-.1, .255, .25, 0, -.04], [.06, .26, .268, 0, -.02], [.17, .225, .235, 0, -.02], [.26, .14, .155, 0, -.025], [.325, .03, .035, 0, -.03]], 12, c, { skip: open(0, 2), open: true });
      g.limb([[.045, .266, .275, 0, -.015], [.06, .276, .287, 0, -.015], [.12, .272, .28, 0, -.015], [.135, .25, .26, 0, -.015]], 12, trim).slab([[0, .1], [-.045, .02], [0, -.06], [.045, .02]], .03, trim, { y: .155, z: .235, rx: -.28 }).ball(.03, 0x8fd0ff, { y: .165, z: .262, e: 1.6, d: 1 }).tube([[0, .24, .18, .014], [0, .335, 0, .018], [0, .25, -.19, .014]], 5, trim);
      for (const s of [-1, 1]) g.tube([[s * .2, .02, .12, .035, .012], [s * .21, -.2, .14, .035, .012], [s * .19, -.42, .16, .04, .012]], 4, trim); break;
    case 'mitrac': // casco cerrado, a la altura de un yelmo
      g.limb([[-.22, .22, .23], [0, .262, .27], [.15, .24, .25], [.26, .14, .15], [.33, .02]], 10, c).tube([[0, .1, .27, .016], [0, .25, .19, .02], [0, .345, 0, .022], [0, .25, -.19, .018]], 5, trim); g.box(.07, .22, .04, 0x1a1822, { y: -.22, z: .245 }).box(.3, .07, .04, 0x1a1822, { y: .025, z: .25 }); for (const s of [-1, 1]) g.box(.075, .038, .03, 0xdff2ff, { x: s * .08, y: .042, z: .265, e: 1.8 }); break;
  }
}

/* ---------------- humanoides ---------------- */
// Siluetas del torso por sexo: [y, medio ancho, medio fondo, adelanto]
const TORSO = {
  h: [[-.09, .165, .115], [.03, .16, .112], [.14, .16, .108], [.29, .205, .13, .008], [.4, .222, .128, .004], [.48, .165, .1], [.54, .08, .075], [.6, .068, .068]],
  m: [[-.09, .178, .122], [.02, .162, .112], [.135, .122, .09], [.27, .158, .118, .012], [.34, .168, .128, .018], [.42, .166, .108, .006], [.49, .118, .08], [.54, .062, .06], [.6, .052, .054]],
};
/** p: w ancho, bulk grosor, colores y capas de ropa. Devuelve el "rig" con nodos animables. */
function humanoid(p, mat, fem = false) {
  const leg = p.leg ?? .45, base = leg + .49, G = new THREE.Group(), body = node(G, 0, base), hips = node(body), torso = node(body, 0, .02);
  const W = p.w ?? 1, B = p.bulk ?? 1, thin = p.thin, sh = (fem ? .192 : .238) * W, hw = (fem ? .088 : .092) * W, lm = (fem ? .86 : 1) * B * (p.slim ?? 1);
  const main = p.main, alt = p.alt, trim = p.trim ?? 0xc9a54a, skin = p.skin, boots = p.boots ?? 0x4a3226, sleeve = p.sleeve ?? main, glove = p.glove ?? skin, pants = p.pants ?? shade(main, .55), leather = p.belt ?? 0x5a3a26;
  const R = { group: G, body, hips, torso, mat, legs: [], arms: [], fem, base, W };
  // ---- piernas
  for (const s of [1, -1]) {
    const a = node(hips, s * hw, 0), k = node(a, 0, -leg);
    if (thin) {
      put(a, mat, g => g.limb([[-leg, .045, .05], [-leg + .05, .03], [-.08, .032], [.0, .055]], 6, skin)); put(k, mat, g => g.limb([[-.43, .036], [-.38, .024], [-.1, .03], [-.02, .045]], 6, skin).tube([[0, -.42, -.05, .03], [0, -.45, .05, .04, .03], [0, -.465, .17, .045, .02]], 6, skin).ball(.045, shade(skin, .9), { z: .03, d: 1 }));
    } else {
      put(a, mat, g => {
        g.limb([[-leg - .03, .062 * lm, .068 * lm], [-leg * .6, .078 * lm, .088 * lm, 0, .006], [-.1, .096 * lm, .104 * lm], [.05, .088 * lm, .1 * lm]], 9, pants);
        g.limb([[-leg - .05, .07 * lm, .076 * lm], [-leg + .01, .085 * lm, .09 * lm], [-leg + .08, .074 * lm, .082 * lm]], 9, fem ? boots : shade(pants, .9), { j: .008 });
        if (fem && !p.wraps) g.limb([[-leg + .02, .078, .086], [-leg + .15, .092, .1], [-leg + .19, .094, .102], [-leg + .2, .076, .084]], 9, shade(boots, 1.25)).box(.018, .1, .02, trim, { x: s * .09, y: -leg + .08 });
        if (p.greave) g.limb([[-leg * .8, .085 * lm, .09 * lm, 0, .012], [-leg * .45, .102 * lm, .108 * lm, 0, .012], [-leg * .3, .1 * lm, .1 * lm, 0, .012]], 9, p.greave, { skip: (r, i) => i > 4 });
      });
      put(k, mat, g => {
        g.limb([[-.44, .05 * lm, .058 * lm], [-.32, .056 * lm, .062 * lm, 0, -.004], [-.15, .07 * lm, .078 * lm, 0, -.012], [-.02, .064 * lm, .07 * lm]], 9, boots);
        if (p.wraps) for (let i = 0; i < 7; i++) { const y = -.38 + i * .055; g.limb([[y, (.062 + i * .004) * lm, (.07 + i * .004) * lm, 0, -.004], [y + .034, (.067 + i * .004) * lm, (.075 + i * .004) * lm, 0, -.006], [y + .046, (.06 + i * .004) * lm, (.068 + i * .004) * lm, 0, -.006]], 10, i % 3 === 1 ? trim : shade(boots, i % 2 ? 1.3 : .9), { x: i % 2 ? .003 : -.003, rz: i % 2 ? .1 : -.1, y: 0 }); }
        else if (!fem) g.limb([[-.15, .078 * lm, .084 * lm, 0, -.008], [-.11, .096 * lm, .1 * lm, 0, -.008], [-.05, .09 * lm, .096 * lm, 0, -.005], [-.03, .07 * lm, .074 * lm]], 9, shade(boots, 1.35), { j: .01 });
        // pie: del talón a la punta, con suela y hebillas
        g.limb([[-.09, .04 * B, .035, 0, .018], [-.05, .054 * B, .062, 0, .0], [.04, .05 * B, .064, 0, -.006], [.12, .058 * B, .042, 0, .016], [.19, .048 * B, .03, 0, .028], [.22, .02 * B, .016, 0, .04]], 9, boots, { rx: PI / 2, y: -.43 });
        g.slab([[-.05, -.1], [.05, -.1], [.062, .1], [.04, .22], [-.04, .22], [-.062, .1]].map(q => [q[0] * B, q[1]]), .024, shade(boots, .5), { rx: PI / 2, y: -.48 }); for (const y of [-.36, -.24]) g.limb([[y, .064 * lm, .07 * lm, 0, -.004], [y + .024, .066 * lm, .072 * lm, 0, -.004]], 9, shade(boots, .65)).box(.03, .034, .012, trim, { y: y - .004, z: .07 * lm });
        if (p.greave) { g.limb([[-.4, .066 * lm, .078 * lm, 0, .006], [-.18, .084 * lm, .094 * lm, 0, .006], [-.06, .08 * lm, .094 * lm, 0, .01]], 9, p.greave, { skip: (r, i) => i > 4 }); g.ball(.075 * lm, shade(p.greave, 1.1), { z: .04, y: .005, d: 1, sz: .75 }).slab([[0, .05], [-.03, 0], [0, -.06], [.03, 0]], .02, trim, { z: .102 * lm }); }
      });
    }
    R.legs.push(a, k);
  }
  // ---- torso
  const T = TORSO[fem ? 'm' : 'h'].map(([y, x, z, o = 0]) => [y, x * (y > .52 ? 1 : W * (y < .2 ? B ** .7 : 1)), z * (y > .52 ? 1 : B ** .8), 0, o]), grow = (k, a, b) => T.filter(r => r[0] >= a && r[0] <= b).map(([y, x, z, q, o]) => [y, x + k, z + k, q, o]);
  const front = y => { for (let i = 1; i < T.length; i++) if (T[i][0] >= y) { const [a, b] = [T[i - 1], T[i]], f = (y - a[0]) / (b[0] - a[0]); return lerp(a[2] + a[4], b[2] + b[4], f); } return .07; };
  put(torso, mat, g => {
    if (thin) {
      g.limb([[-.05, .1, .06], [.02, .14, .075], [.06, .06, .05]], 8, skin); for (let i = 0; i < 6; i++) g.ball(.038, shade(skin, .92), { y: .08 + i * .075, z: -.03, d: 1, sy: .75 });
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const y = .16 + i * .075, w = (.2 - Math.abs(i - 2.6) * .022) * W; g.tube([[0, y + .02, -.05, .018], [s * w * .8, y + .015, -.05, .02], [s * w, y - .01, .03, .02], [s * w * .7, y - .035, .105, .018], [s * .03, y - .04, .125, .014]], 5, shade(skin, 1 - i * .02)); }
      g.box(.05, .3, .03, skin, { y: .14, z: .12, b: .01 }); for (const s of [-1, 1]) g.tube([[0, .5, .06, .022], [s * .13, .53, .04, .024], [s * .24 * W, .48, -.01, .03]], 5, skin).slab([[s * .06, .46], [s * .2, .48], [s * .13, .26]], .02, skin, { z: -.085 });
      if (p.rag) { g.limb([[-.06, .15, .1], [0, .165, .105], [.03, .15, .095]], 9, shade(p.rag, .6)); g.tube([[-.2, .5, .06, .05, .015], [0, .3, .14, .05, .015], [.16, .05, .1, .05, .015]], 4, p.rag).tube([[-.2, .5, -.02, .05, .015], [0, .3, -.1, .05, .015], [.16, .05, -.09, .05, .015]], 4, p.rag); }
      return;
    }
    const chest = p.chest ?? main;
    g.limb(T.filter(r => r[0] < .5), 14, chest).limb(T.filter(r => r[0] > .47).concat([[.72, fem ? .046 : .06, fem ? .048 : .062]]), 12, p.hidden ? main : skin);
    if (p.shirt !== 0) g.limb([[.45, fem ? .13 : .15, .1], [.5, fem ? .105 : .125, .093], [.535, .088, .088], [.55, .076, .078]], 12, p.shirt ?? 0xd9cdb4, { j: .008 });
    if (p.collar) g.limb([[.45, fem ? .13 : .155, .108], [.51, fem ? .1 : .12, .096], [.55, .088, .09], [.605, .08, .084], [.625, .084, .088], [.635, .07, .074]], 14, p.collar, { j: .006 });
    // solapa cruzada con botones de hueso
    if (p.toggles && !p.plate) { g.tube([[.13 * W, .46, front(.44) * .7, .012, .01], [.085 * W, .34, front(.34) + .004, .014, .01], [.075 * W, .18, front(.18) + .006, .014, .01], [.08 * W, .02, front(.04) + .008, .014, .01]], 5, shade(chest, .72)); for (const y of [.37, .28, .19]) g.tube([[.045 * W, y + .008, front(y) + .012, .011], [.085 * W, y, front(y) + .02, .015], [.125 * W, y - .008, front(y) - .004, .011]], 6, 0x2e2b36); }
    // costuras, cierre y pespuntes
    const zf = y => front(y) + .004; if (!p.plate && !p.toggles) { for (const y of [.12, .19, .26, .33, .4]) g.at(0, y, zf(y), 0, g => fem ? g.box(.075 - (y > .3 ? .02 : 0), .008, .01, shade(leather, .8), { rz: .5 }).box(.075 - (y > .3 ? .02 : 0), .008, .01, shade(leather, .8), { rz: -.5 }) : g.ball(.013, trim, { x: .02 })); for (const s of [-1, 1]) g.tube([.1, .22, .32, .44].map(y => { const q = front(y), r = T.find(r => r[0] >= y) || T[4]; return [s * r[1] * .56, y, q * .87, .008, .006]; }), 4, shade(chest, .7)); }
    if (fem && !p.plate) g.limb(grow(.012, .0, .3).map((r, i, L) => i === L.length - 1 ? [.25, r[1] - .004, r[2] - .003, 0, r[4]] : r), 14, p.bodice ?? leather);
    // cinturón con hebilla, bolsas y daga
    const w0 = T[1][1] + .012, d0 = T[1][2] + .012; g.limb([[-.015, w0, d0], [-.01, w0 + .012, d0 + .012], [.045, w0 + .008, d0 + .008], [.05, w0 - .004, d0 - .004]], 14, leather); g.box(.075, .072, .02, trim, { y: -.018, z: d0 + .012, b: .01 }).box(.04, .036, .024, shade(leather, .6), { y: 0, z: d0 + .014 });
    if (p.pouch !== 0) { g.box(.085, .1, .06, shade(leather, 1.25), { x: w0 * .8, y: -.1, z: d0 * .62, ry: .7, b: .02, bb: .02 }).box(.09, .045, .066, shade(leather, .85), { x: w0 * .8, y: -.035, z: d0 * .62, ry: .7, b: .012 }).ball(.01, trim, { x: w0 * .8 + .026, y: -.03, z: d0 * .62 + .034 }); g.limb([[-.12, .024], [-.1, .036], [-.05, .032], [-.03, .016]], 7, 0x9a6a4a, { x: -w0 * .72, z: d0 * .8 }); if (!p.nodag) g.at(-w0 - .015, -.02, -.01, 0, g => g.limb([[-.2, .008, .012], [-.17, .018, .026], [0, .022, .032]], 6, shade(leather, .7)).limb([[0, .012], [.08, .015], [.09, .02]], 6, 0x2f2430).box(.03, .015, .075, trim, { y: -.002 }), 1, .1, -.12); }
    if (p.strap !== 0) { const y = [.44, .3, .14, .03], S = y.map((q, i) => [lerp(.15, -.15, i / 3) * W, q, front(q) * (1 - Math.abs(i - 1.5) * .12) + .018 + (p.plate ? .03 : 0), .026, .008]); g.tube(S, 4, leather).tube([[.17 * W, .47, 0, .026, .012], [.1 * W, .34, -.14 * B, .026, .008], [-.12 * W, .08, -.13 * B, .026, .008]], 4, leather); g.at(S[1][0], S[1][1], S[1][2] + .006, 0, g => g.box(.05, .05, .014, trim, { rz: .75, c: 1 })); }
    if (p.quilt) for (let i = -2; i < 3; i++) g.tube([.14, .24, .34, .43].map(y => [i * .055 * W, y, front(y) * Math.sqrt(Math.max(.2, 1 - (i * .055 / .2) ** 2)) + .004, .006, .006]), 4, shade(chest, .72));
    if (p.plate) {
      g.limb(grow(.02, .1, .45), 14, p.plate); g.tube([.13, .24, .33, .42].map(y => [0, y, front(y) + .028, .022, .012]), 5, shade(p.plate, 1.25)); const r = T.find(r => r[0] >= .13), q = T.find(r => r[0] >= .4); g.limb([[r[0] - .03, r[1] + .024, r[2] + .024, 0, r[4]], [r[0] + .005, r[1] + .032, r[2] + .032, 0, r[4]], [r[0] + .02, r[1] + .024, r[2] + .024, 0, r[4]]], 14, trim); g.tube([-1, -.5, 0, .5, 1].map(i => [i * q[1] * .72, .43 - (1 - i * i) * .05, front(.4) + .024 - i * i * .05, .012, .012]), 5, trim); g.slab([[0, .06], [-.045, 0], [0, -.06], [.045, 0]], .025, trim, { y: .28, z: front(.28) + .035 });
    }
    if (p.fur) for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) { const a = (i + r * .5) / 16 * PI * 2, c = Math.cos(a), s = Math.sin(a), w = (.12 + r * .07) * W; g.tube([[c * w, .55 - r * .045, s * w * .72, .045, .03], [c * (w + .075), .52 - r * .06, s * (w + .06) * .75, .04, .025], [c * (w + .1), .455 - r * .06, s * (w + .08) * .78, .006]], 5, shade(p.fur, .86 + (i * 7 % 5) * .06)); }
    if (p.scarf) { g.limb([[.46, .15, .125, 0, .01], [.5, .165, .14, 0, .012], [.55, .14, .125, 0, .006], [.585, .105, .1]], 11, p.scarf, { j: .018 }).tube([[.05, .5, .13, .045, .02], [.09, .38, .165, .05, .014], [.075, .24, .165, .055, .012], [.1, .16, .16, .05, .008]], 5, shade(p.scarf, .88)); }
    if (p.mantle) { g.cloth([[.25, .3 * W, .235, -.01], [.38, .275 * W, .21, -.005], [.48, .19 * W, .15], [.545, .11, .1]], -PI, PI, 19, p.mantle, { fold: .022, hem: p.torn ? .085 : .025, lining: shade(p.mantle, .5) }); if (p.torn) { g.cloth([[.33, .275 * W, .21, -.01], [.44, .235 * W, .175], [.5, .17 * W, .135], [.56, .12, .112]], -PI, PI, 23, shade(p.mantle, 1.28), { fold: .026, hem: .06, lining: shade(p.mantle, .6) }); g.limb([[.5, .15, .13], [.545, .135, .125], [.575, .12, .115], [.58, .1, .1]], 14, shade(p.mantle, 1.1), { j: .012 }); } if (!p.torn) g.ball(.03, trim, { y: .475, z: .155, d: 1 }).ball(.016, 0xffffff, { y: .478, z: .182, d: 1 }); }
    if (p.fg) forged(g, 'armadura', p.fg, trim, { W, z: front(.33) + (p.plate ? .045 : .02) });
    if (p.pack) g.at(0, .26, -.215 * B ** .8, 0, g => { g.box(.27, .32, .15, p.pack, { c: 1, b: .035, bb: .04 }).box(.285, .13, .165, shade(p.pack, .8), { y: .06, b: .03 }).box(.2, .13, .06, shade(p.pack, 1.15), { y: -.15, z: -.09, b: .02, bb: .02 }); for (const s of [-1, 1]) g.box(.025, .26, .012, leather, { x: s * .08, y: -.12, z: -.085 }).box(.04, .035, .016, trim, { x: s * .08, y: .035, z: -.09 }); g.limb([[-.18, .058], [-.16, .066], [.16, .066], [.18, .058]], 9, 0xa88a5c, { rz: PI / 2, y: .225, z: -.01 }); for (const s of [-1, 1]) g.limb([[s * .1 - .012, .07], [s * .1 + .012, .07]], 9, leather, { rz: PI / 2, y: .225, z: -.01 }); });
    if (p.pack) for (const s of [-1, 1]) g.tube([[s * .12, .5, -.1, .024, .008], [s * .13, .515, .02, .024, .01], [s * .135, .38, front(.36) + .012, .024, .008], [s * .15, .22, front(.22) * .7, .022, .008]], 4, leather);
  });
  // ---- faldón partido: delante y detrás siguen a las piernas
  if (!thin && p.skirt !== 0) {
    const c = p.skirt ?? main, len = p.long ?? (fem ? .44 : .3), rx = T[1][1] + .014, rz = T[1][2] + .014, fl = fem ? .085 : .055; R.skirt = [];
    for (const f of [1, -1]) { const n = node(hips, 0, .02); put(n, mat, g => {
      const rows = [[-len, rx + fl, rz + fl], [-len + .035, rx + fl * .97, rz + fl * .97], [-len * .5, rx + fl * .6, rz + fl * .6], [.015, rx, rz]], a0 = f > 0 ? -.12 : PI - .12, a1 = f > 0 ? PI + .12 : 2 * PI + .12, slit = f > 0 && (fem || p.slit) ? { skip: (r, i) => r < 2 && i > 5 && i < 8 } : {};
      g.cloth(rows, a0, a1, 15, c, { fold: .016, lining: shade(c, .45), hem: p.ragged ? .055 : 0, ...slit }); if (!p.ragged) g.cloth(rows.slice(0, 2).map(r => [r[0], r[1] + .005, r[2] + .005]), a0, a1, 15, p.hem ?? trim, { fold: .016, ...slit });
      if (f > 0 && alt) { const L = len * (fem ? .92 : 1.12); g.tube([[0, .02, rz + .012, .07, .008], [0, -L * .55, rz + fl * .62 + .018, .078, .008], [0, -L, rz + fl + .02, .085, .008]], 4, alt).tube([[0, -L + .005, rz + fl + .021, .088, .01], [0, -L - .035, rz + fl + .024, .05, .01], [0, -L - .07, rz + fl + .026, .006, .008]], 4, trim); }
      if (p.wrap && !p.tasset) { // paño cruzado con nudo en la cadera
        const z = rz + .012, L = len; for (let i = 0; i < 4; i++) { const q = i / 3; g.tube([[-rx * .98, .035 - i * .025, f * .02, .05, .012], [-rx * .6, -.0 - q * L * .28, f * (z + fl * q * .4) * .8, .055, .014], [0, -.03 - q * L * .5, f * (z + fl * q * .62), .06, .014], [rx * .62, -.03 - q * L * .42, f * (z + fl * q * .55) * .84, .052, .014], [rx * 1.04, .0 - q * .05, f * .02, .04, .014]], 6, i % 2 ? shade(p.wrap, .88) : p.wrap); }
        if (f > 0) { g.ball(.05, p.wrap, { x: rx * .92, y: .0, z: rz * .62, d: 1, sz: .8 }).ball(.034, shade(p.wrap, .85), { x: rx * .92 + .02, y: .035, z: rz * .7, d: 1 }); for (const k of [0, 1]) g.tube([[rx * .95, -.01, rz * .72, .03, .012], [rx * (1.12 - k * .16), -.12, rz * .9, .048, .012], [rx * (1.2 - k * .24), -.25 - k * .06, rz * 1.02, .055, .01], [rx * (1.2 - k * .24), -.31 - k * .06, rz * 1.04, .012, .008]], 5, k ? shade(p.wrap, .82) : p.wrap); }
      }
      if (p.tasset) for (const s of [-1, 1]) g.tube([[s * rx * .72, .0, f * rz * .8, .07, .016], [s * rx * .85, -.12, f * (rz * .85 + .03), .08, .018], [s * rx * .92, -.2, f * (rz * .85 + .045), .06, .014]], 6, p.tasset);
    }); R.skirt.push(n); }
  }
  // ---- brazos
  for (const s of [1, -1]) {
    const a = node(torso, s * sh, .435), el = node(a, 0, -.27), h = node(el, 0, -.3);
    if (thin) { put(a, mat, g => g.limb([[-.27, .036], [-.22, .022], [-.05, .025], [.01, .045]], 6, skin)); put(el, mat, g => { g.limb([[-.27, .028], [-.2, .02], [-.05, .024], [0, .036]], 6, skin); fist(g, skin, s, .95); }); }
    else {
      put(a, mat, g => {
        g.limb([[-.285, .046 * lm], [-.16, .06 * lm, .064 * lm], [-.05, .07 * lm, .076 * lm], [.03, .064 * lm, .07 * lm], [.075, .025 * lm]], 10, sleeve); if (p.bare && !p.pad) { for (const [y, h] of [[-.2, .012], [-.175, .007], [-.075, .016], [-.05, .007]]) if (s > 0) g.limb([[y, .0645 * lm, .0685 * lm], [y + h, .0655 * lm, .0695 * lm]], 10, shade(skin, .5)); } else if (!p.pad) g.limb([[-.13, .073 * lm, .078 * lm], [-.1, .086 * lm, .09 * lm], [.0, .083 * lm, .088 * lm], [.06, .055 * lm, .06 * lm], [.085, .012]], 9, shade(sleeve, .85), { j: .006 });
          if (p.pad && (s > 0 || !p.pad1)) { const k = lm * (fem ? .95 : 1); for (let i = 0; i < 3; i++) g.limb([[-.13 + i * .055, (.094 + i * .008) * k, (.1 + i * .008) * k, s * .01], [-.075 + i * .055, (.106 + i * .004) * k, (.112 + i * .004) * k, s * .01], [-.01 + i * .055, .085 * k, .09 * k, s * .004]], 10, shade(p.pad, .86 + i * .12)); g.limb([[.04, .098 * k, .102 * k], [.085, .075 * k, .08 * k], [.115, .02 * k]], 10, shade(p.pad, 1.1)); g.limb([[-.14, .098 * k, .104 * k, s * .01], [-.122, .104 * k, .11 * k, s * .01]], 10, trim); }
      });
      put(el, mat, g => {
        g.limb([[-.25, .034 * lm, .038 * lm], [-.12, .046 * lm, .05 * lm], [-.02, .05 * lm], [.03, .04 * lm]], 10, p.cuff ? skin : sleeve); const c = p.bracer ?? shade(leather, 1.1);
        if (p.cuff && !p.bracer) { g.limb([[-.15, .092 * lm, .098 * lm], [-.13, .094 * lm, .1 * lm], [-.03, .068 * lm, .072 * lm], [.03, .058 * lm, .062 * lm], [.035, .04 * lm]], 10, p.cuff, { j: .014 }).limb([[-.158, .08 * lm, .086 * lm], [-.14, .09 * lm, .096 * lm]], 10, shade(p.cuff, .45)); fist(g, glove, s, (fem ? .86 : .98) * B ** .6); return; }
        if (p.armwrap && !p.bracer) { if (s > 0) for (let i = 0; i < 6; i++) { const y = -.25 + i * .04, k = .04 + i * .0042; g.limb([[y, k * lm, (k + .004) * lm], [y + .024, (k + .005) * lm, (k + .009) * lm], [y + .036, (k + .001) * lm, (k + .005) * lm]], 10, shade(p.armwrap, i % 2 ? 1.2 : .9), { rz: i % 2 ? .12 : -.12 }); } else g.limb([[-.24, .04 * lm, .044 * lm], [-.215, .042 * lm, .046 * lm]], 10, trim); fist(g, glove, s, .86 * B ** .6); return; }
        g.limb([[-.25, .042 * lm, .046 * lm], [-.235, .046 * lm, .05 * lm], [-.09, .06 * lm, .064 * lm], [-.06, .064 * lm, .068 * lm], [-.05, .05 * lm]], 9, c); for (const y of [-.21, -.16, -.11]) g.limb([[y, .052 * lm, .056 * lm], [y + .012, .053 * lm, .057 * lm]], 9, shade(c, .65)); g.limb([[-.068, .066 * lm, .07 * lm], [-.05, .067 * lm, .071 * lm]], 9, trim); fist(g, glove, s, (fem ? .88 : 1.04) * B ** .6);
      });
    }
    R.arms.push(a, el, h);
  }
  // ---- cabeza
  const head = R.head = node(torso, 0, p.neck ?? .715); head.scale.setScalar(p.hs ?? (fem ? .8 : .84));
  if (p.skull) put(head, mat, g => {
    g.limb([[-.1, .11, .12, 0, .02], [-.02, .165, .17, 0, .01], [.08, .195, .205], [.18, .165, .18, 0, -.01], [.26, .07, .09, 0, -.02], [.275, .01, .01, 0, -.02]], 10, skin).tube([[-.13, -.06, .02, .03], [-.115, -.17, .08, .03], [0, -.195, .165, .04, .03], [.115, -.17, .08, .03], [.13, -.06, .02, .03]], 6, shade(skin, .92));
    for (const s of [-1, 1]) g.ball(.05, 0x120d14, { x: s * .075, y: .025, z: .155, d: 1 }).ball(.02, p.eye ?? 0xff7a3a, { x: s * .075, y: .025, z: .2, e: 2.2, d: 1 }).tube([[s * .02, .075, .2, .018], [s * .08, .095, .195, .022], [s * .15, .06, .13, .016]], 5, skin).tube([[s * .06, -.035, .185, .018], [s * .13, -.03, .14, .024], [s * .175, 0, .05, .014]], 5, skin);
    g.slab([[-.022, -.045], [.022, -.045], [0, .012]], .02, 0x120d14, { z: .185 }); for (let i = -3; i < 4; i++) g.box(.02, .035, .02, 0xf2ead6, { x: i * .026, y: -.115, z: .15 - i * i * .004, b: .006 }).box(.019, .03, .02, 0xe2d9c0, { x: i * .025, y: -.158, z: .165 - i * i * .005 });
  });
  else if (!p.nohead) { put(head, mat, g => face(g, p, fem)); if (p.hero) { R.lids = put(head, mat, g => lids(g, p, fem)); R.lids.castShadow = false; R.lids.visible = false; } }
  [R.lL, R.lLk, R.lR, R.lRk] = R.legs; [R.aL, R.aLe, R.handL, R.aR, R.aRe, R.handR] = R.arms;
  // Con la persona mirando a +z, su izquierda es +x.
  R.handR.rotation.x = PI / 2; R.gear = {};
  return R;
}
/** Puño cerrado alrededor de una empuñadura que apunta al frente. */
function fist(g, c, s, k = 1) {
  g.limb([[-.335, .02 * k, .034 * k], [-.3, .028 * k, .042 * k], [-.26, .026 * k, .036 * k], [-.235, .026 * k, .03 * k]], 7, c, { x: s * .012 });
  for (let i = 0; i < 4; i++) { const z = (.033 - i * .022) * k; g.tube([[s * .022, -.318, z, .0125 * k], [s * .014, -.35 - (i === 1 || i === 2 ? .006 : 0), z, .0125 * k], [-s * .016, -.352, z, .012 * k], [-s * .032, -.325, z, .01 * k]], 5, shade(c, .94 + (i % 2) * .08)); }
  g.tube([[0, -.27, .035 * k, .015 * k], [-s * .024, -.29, .052 * k, .014 * k], [-s * .036, -.322, .044 * k, .01 * k]], 5, c);
}
const HEADF = [[-.225, .022, .024, 0, .1], [-.2, .056, .064, 0, .078], [-.145, .1, .118, 0, .044], [-.07, .14, .16, 0, .018], [.02, .16, .178, 0, .004], [.1, .162, .178], [.17, .14, .155, 0, -.006], [.225, .085, .098, 0, -.01], [.245, .02, .02, 0, -.01]];
const HEADH = [[-.24, .04, .036, 0, .1], [-.21, .082, .08, 0, .072], [-.15, .122, .134, 0, .038], [-.07, .15, .166, 0, .016], [.02, .164, .182, 0, .004], [.1, .165, .182], [.17, .144, .16, 0, -.006], [.225, .088, .102, 0, -.01], [.245, .02, .02, 0, -.01]];
/** Profundidad de la piel en (x, y), para apoyar los rasgos sobre la cabeza. */
const skinZ = (H, x, y) => { let i = 0; while (i < H.length - 2 && H[i + 1][0] < y) i++; const A = H[i], B = H[i + 1], k = (y - A[0]) / (B[0] - A[0]), l = n => lerp(A[n] || 0, B[n] || 0, k); return l(4) + l(2) * Math.sqrt(Math.max(.05, 1 - (x / l(1)) ** 2)); };
/** Cabeza con rostro: ojos grandes, cejas del color del pelo, nariz y boca que dependen del personaje. */
function heroFace(g, p, fem) {
  const skin = p.skin, H = fem ? HEADF : HEADH, Z = (x, y) => skinZ(H, x, y), kid = p.kid, M = (c, k) => new THREE.Color(skin).lerp(new THREE.Color(c), k).getHex();
  g.limb(H, 18, skin);
  const ey = .012, ex = .066, w = kid ? 1.16 : fem ? 1.06 : .94, h = kid ? 1.2 : fem ? 1.05 : .8, line = shade(skin, .3), brow = shade(p.browc ?? 0x2a1e1a, .8), old = p.old;
  for (const s of [-1, 1]) {
    const x = s * ex, z = Z(ex, ey), ry = s * .36;
    g.ball(.034, shade(skin, .92), { x: s * (fem ? .158 : .165), y: -.02, z: -.008, d: 1, sx: .45, sy: 1.25 });
    g.at(x, ey, z - .004, ry, g => {
      g.ball(.036, 0xfaf6ee, { d: 1, sx: w, sy: h * .8, sz: .3, v: 0, e: .1 });
      g.ball(.0205, p.eyec ?? 0x4a3220, { x: -s * .003, z: .0075, d: 1, sy: 1.16 * Math.min(h, 1.05), sz: .3, v: 0, e: .1 }).ball(.011, 0x0d0a10, { x: -s * .003, z: .0115, d: 1, sy: 1.15, sz: .3, v: 0 }).ball(.0056, 0xffffff, { x: .006, y: .01, z: .0155, d: 1, sz: .4, e: 1, v: 0 });
      const X = .037 * w, T = .027 * h; g.tube([[-s * X, -.004, .003, .0045], [-s * X * .45, T * .85, .009, .0072], [s * X * .3, T, .008, .008], [s * X * 1.02, T * .3, .0, .0065], ...(fem ? [[s * X * 1.34, T * .85, -.006, .0015]] : [])], 5, line);
      if (old) g.tube([[-s * X * .7, -.036, .004, .002], [s * X * .3, -.04, .004, .004], [s * X, -.03, -.004, .002]], 4, shade(skin, .78));
    });
    // cejas
    const by = ey + (kid ? .062 : fem ? .057 : .046), t = p.angry ? .018 : p.sad ? -.012 : 0, br = fem || kid ? .0062 : .0115;
    g.tube([[s * .028, by - t, Z(.028, by) + .004, br * .9], [s * .066, by + (fem ? .012 : .006), Z(.066, by) + .004, br], [s * .108, by - .006 + t, Z(.108, by) + .002, br * .4]], 5, brow);
    if (fem || kid) g.at(s * .088, -.056, Z(.088, -.056) - .001, s * .62, g => g.ball(.024, M(0xe0584a, .3), { d: 1, sy: .6, sz: .1, v: 0 }));
  }
  const b = p.nose ?? (kid ? .72 : fem ? .84 : 1.15), zn = Z(0, -.03), nose = M(0xd8604a, .14);
  g.tube([[0, .03, zn - .008, .009 * b], [0, -.012, zn + .008, .0125 * b], [0, -.045, zn + .02 * b, .0185 * b, .017 * b]], 7, nose).ball(.0178 * b, nose, { y: -.047, z: zn + .017 * b, d: 1, sz: .9 }); for (const s of [-1, 1]) g.ball(.0125 * b, nose, { x: s * .018 * b, y: -.05, z: zn + .004, d: 1 });
  const my = -.112, mw = fem ? .036 : kid ? .034 : .044, zm = x => Z(x, my) + .001, lip = fem ? M(0xb02f3a, .6) : M(0x6a2420, .5), sm = p.grin ?? .008;
  g.tube([[-mw, my + sm, zm(mw), .002], [-mw * .45, my + (fem ? .003 : 0), zm(mw * .45) + .002, fem ? .0072 : .0045], [0, my, zm(0) + .002, fem ? .006 : .005], [mw * .45, my + (fem ? .003 : 0), zm(mw * .45) + .002, fem ? .0072 : .0045], [mw, my + sm, zm(mw), .002]], 5, lip);
  if (fem) g.tube([[-.022, my - .01, zm(.022), .002], [0, my - .013, zm(0) + .002, .0078], [.022, my - .01, zm(.022), .002]], 5, shade(lip, 1.2)); else g.tube([[-.02, my - .018, Z(.02, my - .018), .002], [0, my - .02, Z(0, my - .02) + .001, .006], [.02, my - .018, Z(.02, my - .018), .002]], 5, shade(skin, .88));
  if (p.scar) g.tube([[-.1, .075, Z(.1, .075), .002], [-.084, .03, Z(.084, .03) + .012, .0042], [-.078, -.05, Z(.078, -.05), .0042], [-.07, -.075, Z(.07, -.075), .001]], 4, M(0xc0504a, .5));
  if (p.rune) { const z = Z(0, .1); g.slab([[0, .034], [-.016, 0], [0, -.034], [.016, 0]], .006, 0x8fd0ff, { y: .1, z, e: 1.3 }); for (const s of [-1, 1]) g.tube([[s * .06, -.04, Z(.06, -.04), .003], [s * .066, -.075, Z(.066, -.075), .004], [s * .055, -.1, Z(.055, -.1), .002]], 4, 0x8fd0ff, { e: .9 }); }
  if (p.paint) for (const s of [-1, 1]) for (const q of [0, 1]) g.tube([[s * .06, -.04 - q * .022, Z(.06, -.04) - .002, .005], [s * .115, -.03 - q * .022, Z(.115, -.03) - .002, .004]], 4, p.paint);
}
/** Párpados: ocultos casi siempre, tapan los ojos al parpadear. */
function lids(g, p, fem) {
  const H = fem ? HEADF : HEADH, k = p.kid ? 1.2 : fem ? 1.06 : .96; for (const s of [-1, 1]) g.at(s * .066, .012, skinZ(H, .066, .012) - .002, s * .36, g => g.ball(.039, shade(p.skin, .93), { d: 1, sx: k, sy: k * .84, sz: .42, v: 0 }).tube([[-.036, -.012, .008, .004], [0, -.022, .014, .006], [.036, -.012, .008, .004]], 5, shade(p.skin, .32)));
}
/** Adornos de lo forjado: nivel 1 dorado; nivel 2, además, runas encendidas. */
function forged(g, slot, lv, col, o = {}) {
  const gold = 0xe2b04a, hot = lv > 1 ? 0x8fe4ff : 0xffb24a, W = o.W ?? 1, e = lv > 1 ? 1.5 : .7;
  if (slot === 'armadura') {
    const z = o.z ?? .16; g.slab([[0, .085], [-.06, .02], [-.04, -.06], [0, -.1], [.04, -.06], [.06, .02]], .024, gold, { y: .33, z }).ball(.03, hot, { y: .335, z: z + .018, d: 1, e, sz: .6 });
    for (const s of [-1, 1]) { g.tube([[s * .03, .3, z, .014, .01], [s * .11 * W, .36, z * .84, .018, .01], [s * .19 * W, .44, z * .45, .012, .01]], 5, gold); g.tube([[s * .22 * W, .5, -.02, .045, .02], [s * .3 * W, .6, -.05, .04, .016], [s * .36 * W, .74, -.1, .004]], 5, gold); if (lv > 1) { g.tube([[s * .25 * W, .46, -.04, .05, .02], [s * .37 * W, .52, -.08, .042, .016], [s * .48 * W, .66, -.14, .004]], 5, col); g.tube([[s * .1, .52, -.1, .05, .014], [s * .15, .68, -.15, .045, .012], [s * .17, .84, -.17, .004]], 5, gold); for (let i = 0; i < 3; i++) g.box(.045, .012, .012, hot, { x: s * .07, y: .1 + i * .045, z: z - .012, rz: s * .5, e: 1.6 }); } }
  } else if (slot === 'casco') {
    for (const s of [-1, 1]) for (let i = 0; i <= lv; i++) g.tube([[s * .235, .04 + i * .05, -.02 - i * .03, .034, .014], [s * (.32 + i * .01), .14 + i * .07, -.08 - i * .04, .03, .012], [s * (.36 + i * .02), .32 + i * .09, -.17 - i * .05, .004]], 5, i % 2 ? shade(gold, 1.2) : gold);
    g.ball(.036, hot, { y: .115, z: .262, d: 1, e, sz: .7 }); if (lv > 1) g.tube([[0, .2, .2, .02, .02], [0, .36, .12, .03, .02], [0, .46, -.06, .028, .02], [0, .42, -.24, .004]], 5, hot, { e: .9 });
  } else { // escudo
    for (const [x, y] of [[-.3, .36], [.3, .36], [-.31, -.05], [.31, -.05], [0, -.42]]) g.ball(.038, gold, { x, y, z: .05, d: 1 }); g.ball(.06, hot, { z: .1, d: 1, e, sz: .6 });
    for (const s of [-1, 1]) { g.tube([[s * .07, .02, .075, .018, .014], [s * .2, .12, .065, .024, .014], [s * .3, .28, .055, .006, .01]], 5, gold); g.tube([[s * .3, .3, .02, .04, .02], [s * .4, .42, .01, .032, .016], [s * .42, .6, 0, .004]], 5, gold); if (lv > 1) g.tube([[s * .32, -.1, .02, .035, .018], [s * .44, -.06, .01, .028, .014], [s * .52, .08, 0, .004]], 5, gold).box(.02, .2, .02, hot, { x: s * .1, y: -.28, z: .065, rz: s * .35, e: 1.6 }); }
  }
}
/** Rostro: mandíbula, ojos, cejas, nariz y labios distintos en hombre y mujer. */
function face(g, p, fem) {
  if (p.hero) return heroFace(g, p, fem);
  const skin = p.skin, dk = shade(skin, .74), brow = p.browc ?? 0x2a1e1a, warm = new THREE.Color(skin).lerp(new THREE.Color(0xc8503c), .16).getHex();
  g.limb(fem ? [[-.215, .035, .035, 0, .095], [-.18, .078, .085, 0, .065], [-.11, .128, .14, 0, .03], [-.02, .163, .175, 0, .01], [.07, .175, .186], [.16, .158, .172, 0, -.005], [.225, .09, .105, 0, -.01], [.245, .02, .02, 0, -.01]]
    : [[-.235, .062, .05, 0, .09], [-.195, .108, .1, 0, .06], [-.12, .15, .152, 0, .028], [-.02, .17, .178, 0, .01], [.07, .178, .19], [.16, .162, .176, 0, -.005], [.225, .095, .11, 0, -.01], [.245, .02, .02, 0, -.01]], 14, skin);
  for (const s of [-1, 1]) {
    const x = s * .072, zE = fem ? .166 : .168; // cuenca, globo, iris, párpado
    g.ball(.042, dk, { x, y: .004, z: zE - .014, d: 1, sy: .72, sz: .6, sx: 1.1 }).ball(.034, 0xf4ede0, { x, y: .002, z: zE - .002, d: 1, sy: fem ? .82 : .6, sz: .62, sx: 1.08, e: .06, v: 0 }).ball(.018, p.eyec ?? 0x4a3220, { x: x - s * .003, y: .002, z: zE + .013, d: 1, sz: .5, sy: fem ? 1.1 : .95, v: 0 }).ball(.006, 0xffffff, { x: x + .006, y: .012, z: zE + .023, e: .5 });
    g.tube([[x - s * .036, .006, zE + .006, .006], [x, fem ? .031 : .022, zE + .018, fem ? .009 : .007], [x + s * .038, fem ? .014 : .004, zE - .006, .006], ...(fem ? [[x + s * .056, .026, zE - .022, .002]] : [])], 5, fem ? 0x1c1214 : shade(skin, .5));
    g.tube([[x - s * .042, fem ? .05 : .046, zE + .018, fem ? .007 : .012], [x, (fem ? .066 : .058) + (p.angry ? .01 : 0), zE + .018, fem ? .0075 : .015], [x + s * .05, (fem ? .054 : .046) + (p.angry ? .045 : 0), zE - .012, fem ? .003 : .006]], 5, brow);
    if (p.ears) g.tube([[s * .16, .0, 0, .05, .025], [s * .27, .035, -.02, .052, .018], [s * .4, .09, -.05, .03, .01], [s * .5, .12, -.08, .004]], 6, skin).tube([[s * .19, .005, .022, .025, .008], [s * .3, .045, 0, .024, .008], [s * .38, .08, -.03, .008]], 4, warm);
    else g.ball(.036, skin, { x: s * (fem ? .168 : .178), y: -.012, z: -.005, d: 1, sx: .45, sy: 1.25 }); if (p.tusk) g.tube([[s * .06, -.12, .15, .018], [s * .066, -.08, .18, .012], [s * .062, -.045, .185, .002]], 5, 0xf2ead6);
  }
  const big = p.nose ?? (fem ? .82 : 1.12); g.tube([[0, .035, .172, .011 * big, .012], [0, -.01, .19, .014 * big, .016], [0, -.05, .2 + (big - 1) * .05, .021 * big, .02], [0, -.066, .182, .012 * big, .008]], 7, shade(skin, 1.07)); for (const s of [-1, 1]) g.ball(.013 * big, shade(skin, .96), { x: s * .017 * big, y: -.056, z: .182, d: 1 });
  const lip = fem ? new THREE.Color(skin).lerp(new THREE.Color(0xb02f3a), .55).getHex() : shade(skin, .68), y = -.112, m = fem ? .012 : .022; g.at(0, 0, m, 0, g => g.tube([[-.038, y, .143, .003], [-.014, y + (fem ? .007 : .003), .162, fem ? .0075 : .005], [0, y + .004, .165, fem ? .006 : .005], [.014, y + (fem ? .007 : .003), .162, fem ? .0075 : .005], [.038, y, .143, .003]], 5, lip).tube([[-.03, y - .008, .146, .003], [0, y - (fem ? .014 : .01), .161, fem ? .0095 : .006], [.03, y - .008, .146, .003]], 5, shade(lip, 1.15)));
  if (!fem && !p.ears) g.ball(.03, shade(skin, 1.03), { y: -.19, z: .128, d: 1, sy: .8 });
}

function hair(g, style, c, fem) {
  if (style === 'calvo') { if (fem) g.limb([[.05, .176, .188, 0, -.006], [.15, .166, .18, 0, -.01], [.225, .1, .115, 0, -.012], [.25, .02, .02, 0, -.012]], 12, shade(c, .8), { skip: (r, i) => r === 0 && i > 0 && i < 5 }); return; }
  const lock = (P, k = 1) => g.tube(P, 6, shade(c, k)), R = [1, .84, 1.16, .92, 1.08];
  if (style === 'cresta') { g.limb([[.0, .172, .18, 0, -.01], [.14, .172, .182, 0, -.01], [.225, .1, .12, 0, -.012]], 12, shade(c, .5), { skip: (r, i) => i > 0 && i < 5, open: true }); for (let i = 0; i < 9; i++) { const a = -.75 + i * .33, y = Math.cos(a), z = -Math.sin(a); lock([[0, y * .19, z * .2, .035], [0, y * .29, z * .28, .04, .03], [0, y * .38, z * .34 - .03, .004]], R[i % 5]); } return; }
  g.limb([[-.06, .176, .165, 0, -.045], [.04, .194, .19, 0, -.032], [.13, .192, .2, 0, -.018], [.21, .135, .155, 0, -.015], [.262, .03, .04, 0, -.02]], 14, shade(c, .9), { skip: (r, i) => r < 2 && i > 1 && i < 5 });
  // flequillo y mechones laterales
  const long = style === 'largo', up = style === 'coleta' || style === 'mono';
  if (fem) { for (let i = 0; i < 5; i++) { const x = .05 - i * .045; lock([[.055, .225, .09, .03], [x * .9, .19, .178, .032, .02], [x * 1.6 - .02, .115, .195 - Math.abs(i - 1.5) * .014, .022, .012], [x * 2 - .02, .07, .182 - Math.abs(i - 1.5) * .022, .004]], R[i]); } for (const s of [-1, 1]) lock([[s * .1, .2, .11, .03], [s * .178, .08, .115, .03, .02], [s * .186, -.06, .1, .024, .016], [s * .165, long ? -.24 : -.17, .115, .004]], s > 0 ? 1.1 : .92); }
  else for (let i = 0; i < 6; i++) { const x = -.125 + i * .046, b = 1 - (x / .16) ** 2; lock([[.07, .215, .02, .03], [x * .55 + .035, .222 + b * .022, .1, .034, .024], [x * .95 + .012, .175 + b * .025, .172 - x * x * 1.5, .03, .018], [x * 1.12 - .015, .118 + b * .012, .192 - x * x * 3, .018, .012], [x * 1.15 - .035, .085, .184 - x * x * 3.2, .003]], R[i % 5]); }
  for (let i = 0; i < 9; i++) { // nuca
    const a = PI + .15 + i / 8 * (PI - .3), x = Math.cos(a), z = Math.sin(a), L = long ? (fem ? -.56 : -.36) : up ? -.12 : fem ? -.22 : -.15;
    if (long) lock([[x * .16, .16, z * .16 - .02, .04, .03], [x * .205, 0, z * .2 - .02, .045, .03], [x * .22, L * .5, z * .22 - .03, .045, .026], [x * .2 + Math.sin(i * 2) * .02, L, z * .23 - .03, .006]], R[i % 5]); else lock([[x * .16, .14, z * .16 - .02, .04, .03], [x * .2, 0, z * .2 - .02, .042, .028], [x * (up ? .14 : .185), L, z * (up ? .19 : .2) - .02, up ? .02 : .006]], R[i % 5]);
  }
  if (style === 'coleta') { g.limb([[-.03, .05], [0, .058], [.03, .05]], 8, 0xb8322c, { y: .13, z: -.215, rx: 1.1 }); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .03; lock([[x * .5, .14, -.22, .035], [x * 1.4, .12, -.33, .04], [x * 1.8, -.06, -.37, .038], [x * 1.4 + .02, fem ? -.42 : -.24, -.33 + (i % 2) * .03, .004]], R[i]); } }
  if (style === 'mono') { g.ball(.1, c, { y: .245, z: -.14, d: 1 }); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; lock([[Math.cos(a) * .1, .245 + Math.sin(a) * .1, -.13, .03], [Math.cos(a + .9) * .085, .245 + Math.sin(a + .9) * .085, -.21, .032], [Math.cos(a + 1.9) * .03, .245 + Math.sin(a + 1.9) * .03, -.245, .016]], R[i]); } g.tube([[-.13, .3, -.17, .008], [.13, .2, -.13, .01]], 5, 0xd0a045).ball(.018, 0xb8322c, { x: -.135, y: .302, z: -.17 }); }
}
/** Pelo que asoma bajo capuchas y yelmos. */
function underHair(g, style, c, fem) {
  if (style === 'calvo' || style === 'cresta') return; const lock = (P, k = 1) => g.tube(P, 6, shade(c, k)); for (let i = 0; i < (fem ? 5 : 4); i++) { const x = (fem ? -.09 : -.075) + i * .048; lock([[x * .8, .13, .17, .03, .018], [x * 1.2 + .015, .09, .19 - x * x * 3, .025, .014], [x * 1.45 + .03, .045, .186 - x * x * 4, .004]], .88 + (i % 3) * .12); }
  if (fem) { // trenza al frente
    for (const s of style === 'largo' ? [-1, 1] : [1]) { for (let i = 0; i < 7; i++) g.ball(.04 - i * .0028, shade(c, i % 2 ? .88 : 1.1), { x: s * (.15 + Math.sin(i * .5) * .025), y: -.12 - i * .058, z: .13 + Math.sin(i * .55) * .055, d: 1, sy: 1.05, rz: i % 2 ? .5 : -.5 }); g.limb([[-.02, .022], [.02, .022]], 7, 0xb8322c, { x: s * .16, y: -.53, z: .13 }).tube([[s * .16, -.54, .13, .024], [s * .165, -.59, .135, .026], [s * .16, -.65, .13, .003]], 6, c); }
    for (const s of [-1, 1]) lock([[s * .13, .1, .14, .025], [s * .16, -.02, .13, .024, .016], [s * .145, -.15, .125, .004]]);
  } else if (style === 'largo') for (const s of [-1, 1]) lock([[s * .16, .02, .1, .03], [s * .175, -.16, .11, .032, .022], [s * .15, -.34, .13, .004]]);
}
function beard(g, k, c) {
  const lock = (P, f) => g.tube(P, 6, shade(c, f)); if (k === 'no' || !k) return; const L = k === 'larga';
  g.limb([[-.262, .05, .035, 0, .1], [-.21, .118, .108, 0, .06], [-.14, .16, .16, 0, .026], [-.06, .174, .176, 0, .006]], 14, shade(c, .82), { skip: (r, i) => i > 6 || r === 2, open: true });
  for (const s of [-1, 1]) lock([[0, -.083, .178, .012], [s * .035, -.09, .172, .017, .013], [s * .078, -.115, .14, .013], [s * .09, -.15, .125, .003]], 1.12);
  const n = L ? 9 : 7; for (let i = 0; i < n; i++) { const q = i / (n - 1) * 2 - 1, d = L ? .34 * (1 - q * q * .55) : .06 * (1 - q * q * .4); lock([[q * .135, -.15 - (1 - q * q) * .03, .145 - q * q * .06, .034, .026], [q * .13, -.2 - d * .4, .165 - q * q * .05, .038, .028], [q * .07, -.22 - d, .15 - q * q * .02, .005]], .86 + (i * 3 % 4) * .1); }
  if (L) for (const s of [-1, 1]) { g.limb([[-.03, .026], [-.015, .032], [.015, .032], [.03, .026]], 8, 0xd0a045, { x: s * .055, y: -.4, z: .165 }); lock([[s * .06, -.2, .17, .03], [s * .056, -.4, .165, .024], [s * .05, -.52, .16, .004]], 1.1); }
}
function capeMesh(parent, mat, c, len = 1, w = .27) {
  const n = node(parent, 0, .5, -.06);
  put(n, mat, g => {
    const a = .22, b = PI - .22; // arco de espalda a espalda
    g.cloth([[-len, w * 1.5, .26, -.02], [-len + .05, w * 1.47, .25, -.02], [-len * .62, w * 1.3, .2, -.015], [-len * .28, w * 1.14, .15, -.01], [0, w * .9, .1, 0]], -b, -a, 15, c, { fold: .022, hem: .03, lining: shade(c, .55) });
    g.cloth([[-len - .004, w * 1.51, .264, -.02], [-len + .055, w * 1.48, .256, -.02]], -b, -a, 15, shade(c, 1.45), { fold: .022, hem: .03 }); g.tube([[-w * .92, .0, -.02, .04, .03], [-w * .5, .045, -.09, .045, .03], [0, .06, -.11, .045, .03], [w * .5, .045, -.09, .045, .03], [w * .92, 0, -.02, .04, .03]], 6, shade(c, 1.15));
    for (const s of [-1, 1]) g.ball(.032, 0xd0a045, { x: s * w * .78, y: .01, z: .09, d: 1, sz: .6 }).tube([[s * w * .92, 0, -.02, .035, .02], [s * w * .84, .015, .06, .03, .016], [s * w * .72, .0, .1, .022, .01]], 5, c);
  });
  return n;
}

const EYES = [0x3f74a8, 0x6b4020, 0x4a8fd0, 0x4f8a3c, 0x8a5ac0];
export const DEF_AVATAR = { name: 'Dunko', sex: 'h', cls: 'caballero', skin: 1, hair: 1, style: 'corto', beard: 'no', cloth: 0, helm: true };

/** Héroe jugable a partir del avatar; setGear() cambia lo que lleva puesto.
 *  hold: { torch, hand } — con antorcha, la otra mano lleva 'arma' o 'escudo'. */
export function makeHero(av, gear = {}, hold = {}) {
  const C = CLASSES[av.cls] || CLASSES.caballero, fem = av.sex === 'm', mat = makeMat({ chr: true }), G = new THREE.Group();
  const main = CLOTHS[av.cloth] ?? C.main, dw = av.cls === 'enano', cls = av.cls, hairC = HAIRS[av.hair];
  let rig;
  const out = { group: G, mat, av, gear: null };
  out.setGear = (gear, hold = {}) => {
    if (rig) { G.remove(rig.group); rig.group.traverse(o => { if (o.isMesh && !o.userData.shared) o.geometry.dispose(); }); }
    const arm = ITEMS[gear.armadura], cas = ITEMS[gear.casco], steel = 0x8d99a6;
    const wool = { caballero: 0x55423c, enano: 0x4c3a34, runico: 0x2f2a4a, montaraz: 0x5d4136, sombra: 0x2e2638 }[cls], light = mix(main, 0xddd6de, .58);
    const p = {
      hero: 1, kid: av.kid, old: av.old, browc: hairC, eyec: EYES[av.eyes ?? { caballero: 0, enano: 1, runico: 2, montaraz: 3, sombra: 4 }[cls]], scar: cls === 'caballero' && !fem && !av.plain, rune: cls === 'runico' && !av.plain, paint: cls === 'montaraz' && !av.plain ? 0x7a2f28 : 0, angry: cls === 'sombra' && !av.plain, grin: av.plain ? .012 : cls === 'montaraz' ? .01 : .004, slim: .86, toggles: !fem, w: dw ? 1.18 : cls === 'caballero' ? 1 : .95, bulk: dw ? 1.24 : 1, leg: dw ? .34 : fem ? .52 : .51, hs: dw ? (fem ? .84 : .9) : fem ? .71 : .755, neck: dw ? .735 : .745, skin: SKINS[av.skin], main, trim: C.trim, belt: 0x33251f,
      collar: fem ? 0 : mix(main, 0xd8d0a0, .22), shirt: 0, ragged: 1, mantle: !fem || cls === 'caballero' || cls === 'montaraz' ? wool : 0, torn: 1, cuff: fem ? 0 : mix(wool, 0x7a5040, .35), sleeve: fem ? undefined : mix(main, 0xffffff, .06),
      pants: { caballero: 0x3f424c, enano: 0x40322a, runico: 0x332d44, montaraz: 0x43372f, sombra: 0x2a2632 }[cls], boots: { caballero: 0x2d2b33, enano: 0x35261f, runico: 0x2c2430, montaraz: 0x2d2522, sombra: 0x231f28 }[cls],
      pad: cls === 'caballero' ? steel : 0, pad1: 1, bracer: cls === 'caballero' && !fem ? steel : undefined, pack: cls === 'montaraz' ? 0x3f4658 : dw ? 0x5f4632 : 0, long: cls === 'runico' ? .6 : fem ? .36 : .27, slit: cls === 'runico',
    };
    if (fem) { p.bare = 1; p.sleeve = p.skin; p.chest = light; p.bodice = main; p.skirt = shade(main, .72); p.wrap = mix(main, 0xd2cad6, .42); p.armwrap = 0x3a3038; p.wraps = 1; p.pants = cls === 'sombra' || cls === 'montaraz' ? p.skin : p.pants; if (cls === 'caballero') p.collar = mix(main, 0x20202a, .3); }
    if (cls === 'runico') p.fur = 0;
    if (arm) {
      p.trim = arm.g; p.fg = arm.fg; if (arm.k === 'cuero') { p.chest = arm.c; p.bodice = shade(arm.c, .8); p.quilt = 1; p.toggles = 0; p.pad = arm.t > 2 || arm.fg ? arm.g : p.pad; p.pad1 = !arm.fg; p.skirt = shade(arm.c, .8); }
      else { p.plate = arm.c; p.pad = arm.k === 'placas' ? arm.c : arm.g; p.pad1 = 0; p.bracer = arm.c; p.bare = 0; if (fem) p.sleeve = shade(arm.g, .8); if (arm.k === 'placas') { p.greave = p.tasset = arm.c; p.mantle = 0; } }
    }
    rig = humanoid(p, mat, fem); G.add(rig.group);
    rig.group.scale.setScalar((av.kid ? .66 : 1) * (dw ? (fem ? .84 : .88) : fem ? .93 : .97));
    const clsHead = av.hood && { caballero: 'yelmo', enano: 'gorro', runico: av.mask ? 'mitrac' : 'mitra', montaraz: 'capucha', sombra: 'capucha' }[cls]; // tocado de clase: solo en la presentación
    const hk = av.helm === false ? null : cas ? cas.k : clsHead;
    put(rig.head, mat, g => {
      if (!hk || hk === 'corona') hair(g, av.style, hairC, fem); else if (hk !== 'mitrac') underHair(g, av.style, hairC, fem);
      if (!fem && hk !== 'mitrac') beard(g, av.beard, hairC); if (fem && !hk) for (const s of [-1, 1]) g.ball(.015, 0xd0a045, { x: s * .16, y: -.075, z: .0, d: 1 });
      if (hk) headgear(g, hk, cas ? cas.c : { caballero: 0x9aa5b1, enano: 0x5d6673, runico: 0xe4dfd0, montaraz: shade(main, .85), sombra: shade(main, .8) }[cls], cas ? cas.g ?? C.trim : C.trim, cas?.e); if (hk && cas?.fg) forged(g, 'casco', cas.fg, cas.c);
    });
    if (av.plain) p.pack = 1; else if (!p.pack && (cls !== 'sombra' || arm)) rig.cape = capeMesh(rig.torso, mat, arm?.fg ? mix(arm.c, 0x401820, .35) : shade(CLOTHS[av.cloth] ? main : { caballero: 0x6e2a2c, runico: 0x37325a, sombra: 0x2a2436 }[cls], .95), cls === 'sombra' ? .82 : 1.02, fem ? .23 : .27);
    out.rig = rig; out.gear = { ...gear }; out.bow = false; const back = p.pack ? -.34 : -.2;
    // armas: en la mano, o a la espalda cuando la antorcha ocupa la izquierda
    const mk = (id, par) => { const m = new THREE.Mesh(itemMeshGeo(id), mat); m.castShadow = true; m.userData.shared = 1; par.add(m); return m; }, T = !!hold.torch, W2 = ITEMS[gear.arma]?.h2, hand = T ? (hold.hand === 'escudo' && gear.escudo ? 'escudo' : W2 ? '' : 'arma') : '';
    rig.hold = { torch: T, hand };
    if (gear.arma) { rig.weapon = mk(gear.arma, !T || hand === 'arma' ? rig.handR : rig.torso); if (T && hand !== 'arma') { rig.weapon.userData.back = 1; rig.weapon.position.set(-.2, .56, back); rig.weapon.rotation.set(0, 0, PI - .5); } }
    if (gear.escudo) { const on = !T || hand === 'escudo', s = T ? -1 : 1; rig.shield = mk(gear.escudo, on ? (T ? rig.aRe : rig.aLe) : rig.torso); if (on) { rig.shield.position.set(s * .1, -.17, 0); rig.shield.rotation.y = s * PI / 2; } else { rig.shield.userData.back = 1; rig.shield.position.set(0, .22, back - .05); rig.shield.rotation.y = PI; } rig.shield.scale.setScalar(.82); }
    if (gear.arco) { rig.bowBack = mk(gear.arco, rig.torso); rig.bowBack.position.set(.03, .22, back - (rig.shield?.userData.back ? .14 : .07)); rig.bowBack.rotation.set(0, 0, .7); rig.bowHand = mk(gear.arco, rig.handL); rig.bowHand.quaternion.copy(BOWQ); rig.bowHand.visible = false; }
    if (gear.arco) put(rig.torso, mat, g => g.at(-.13, .12, back + .02, 0, g => { g.limb([[-.02, .045], [0, .055], [.34, .062], [.36, .058]], 8, 0x5a3626).limb([[.3, .066], [.33, .067]], 8, C.trim); for (let i = 0; i < 5; i++) g.at(Math.cos(i * 1.3) * .03, .32, Math.sin(i * 1.3) * .03, i, g => g.box(.012, .16, .012, 0xb08a5a).box(.045, .08, .006, 0xe9e0c8, { y: .08 }).box(.006, .08, .045, 0xb8322c, { y: .08 })); }, 1, 0, .45));
    if (T) { rig.torch = mk('antorcha', rig.handL); rig.flame = new THREE.Mesh(flameGeo(), mat); rig.flame.userData.shared = 1; rig.flame.position.y = .46; rig.handL.add(rig.flame); rig.thalo = halo(0xffa048, 1.5, .75); rig.thalo.position.y = .62; rig.handL.add(rig.thalo); }
    return out;
  };
  out.setGear(gear, hold);
  return out;
}
let _flame; function flameGeo() { if (_flame) return _flame; const g = new Geo(mulberry(3), .5); g.limb([[0, .04], [.08, .09], [.2, .07, .07, .01], [.34, .005, .005, .02]], 8, 0xff7a1e, { e: 2.4, j: .012 }).limb([[.02, .025], [.08, .05], [.16, .035], [.24, .003]], 7, 0xffd87a, { e: 4 }).limb([[.08, .035, .035, .06], [.16, .025, .025, .075], [.24, .002, .002, .07]], 6, 0xff8a2a, { e: 2.4 }); return _flame = g.build(); }

/* ---------------- criaturas ---------------- */
export function makeEnemy(k) { kind = k + '#'; part = 0; try { return enemyRig(k); } finally { kind = null; } }
function enemyRig(kind) {
  const mat = makeMat({ chr: true }), wrap = (rig, s = 1) => { rig.group.scale.setScalar(s); return { group: rig.group, rig, mat }; };
  const wield = (rig, id, off) => { const m = new THREE.Mesh(itemMeshGeo(id), mat); m.castShadow = true; (off ? rig.aLe : rig.handR).add(m); if (off) { m.position.set(.1, -.17, 0); m.rotation.y = PI / 2; } return m; };
  const bone = 0xd9cfb6;
  switch (kind) {
    case 'esqueleto': case 'arquero': case 'reyoseo': {
      const king = kind === 'reyoseo', r = humanoid({ thin: 1, skull: 1, skin: king ? 0xe6dcc2 : bone, rag: king ? 0x8f2222 : kind === 'arquero' ? 0x4d5a3a : 0x5a4038, eye: king ? 0xff4a2a : 0xff8a3a }, mat);
      if (kind === 'arquero') { r.bowHand = new THREE.Mesh(itemMeshGeo('arcohueso'), mat); r.bowHand.quaternion.copy(BOWQ); r.handL.add(r.bowHand); r.archer = 1; put(r.head, mat, g => headgear(g, 'capucha', 0x4d5a3a)); }
      else wield(r, king ? 'rey' : 'hueso');
      if (king) { put(r.head, mat, g => headgear(g, 'corona', 0xd9a441, 0xff3a2a)); r.cape = capeMesh(r.torso, mat, 0x9a2424, 1.1, .3); put(r.torso, mat, g => { for (const s of [-1, 1]) g.ball(.17, 0x7d5a2a, { x: s * .28, y: .47 }).cyl(0, .06, .2, 4, 0xd9a441, { x: s * .32, y: .54 }); }); }
      else if (kind === 'esqueleto') { const s = wield(r, 'tabla', 1); s.scale.setScalar(.8); }
      return wrap(r, king ? 1.9 : 1);
    }
    case 'trasgo': {
      const r = humanoid({ skin: 0x7c9a3e, main: 0x6b4a30, alt: 0x8a5a35, trim: 0x9aa4ad, w: .92, bulk: .9, leg: .33, ears: 1, angry: 1, eyec: 0xb02a1a, tusk: 1, nose: 1.9, glove: 0x7c9a3e, sleeve: 0x7c9a3e, pants: 0x4a3a2a, shirt: 0, scarf: 0x7a3a2a, hem: 0x3a2a20, slit: 1 }, mat);
      r.head.scale.setScalar(1.08); r.hunch = .3; wield(r, 'porra'); return wrap(r, .85);
    }
    case 'gorrak': {
      const r = humanoid({ skin: 0x9c7a52, main: 0x5a3b2a, alt: 0x7a4a2a, trim: 0x8d99a6, w: 1.55, bulk: 1.6, angry: 1, tusk: 1, eyec: 0xc03a1a, pad: 0x6d6258, glove: 0x9c7a52, sleeve: 0x9c7a52, neck: .7, hs: .95, nose: 1.8, fur: 0x4a3527, quilt: 1, greave: 0x6d6258 }, mat); r.hunch = .16;
      put(r.head, mat, g => { headgear(g, 'cuernos', 0x5d6673, 0xe2d9c0); beard(g, 'larga', 0x3a2418); });
      const w = wield(r, 'mazo'); w.scale.setScalar(1.5); return wrap(r, 1.75);
    }
    case 'guardia': {
      const r = humanoid({ skin: 0x231d38, main: 0x3a335c, alt: 0x4c3f8a, trim: 0x9d86ea, w: 1.12, bulk: 1.12, plate: 0x4d4674, pad: 0x4d4674, glove: 0x3a335c, nohead: 1, hidden: 1, shirt: 0, bracer: 0x4d4674, greave: 0x4d4674, tasset: 0x4d4674 }, mat);
      put(r.head, mat, g => { headgear(g, 'yelmoc', 0x57507f, 0x9d86ea); for (const s of [-1, 1]) g.box(.08, .035, .04, 0xc9b0ff, { x: s * .08, y: .012, z: .27, e: 2 }); });
      wield(r, 'alabarda'); return wrap(r, 1.12);
    }
    case 'acolito': case 'eco': {
      const E = kind === 'eco', r = humanoid({ skin: 0x1a1526, main: E ? 0x2e2650 : 0x4a3a6a, alt: E ? 0xe4dfd0 : 0x2f2745, trim: 0xb79cff, w: 1.05, nohead: 1, hidden: 1, shirt: 0, skirt: 0, pouch: 0, mantle: E ? 0 : 0x3a2d55, fur: E ? 0xcfc6e8 : 0 }, mat);
      put(r.head, mat, g => { headgear(g, E ? 'mitrac' : 'capucha', E ? 0xd8d2ea : 0x4a3a6a, 0xb79cff); g.ball(.19, 0x120e1c, { z: -.01 }); if (!E) for (const s of [-1, 1]) g.box(.05, .05, .03, 0xc9b0ff, { x: s * .07, z: .19, e: 2 }); });
      r.hips.visible = false; r.float = 1;
      put(r.body, mat, g => g.cloth([[-.82, .1, .1, -.06], [-.6, .22, .2, -.03], [-.3, .26, .22], [.06, .2, .15]], -PI, PI, 19, E ? 0x2e2650 : 0x4a3a6a, { fold: .03, hem: .07, lining: 0x120e1c }));
      const st = wield(r, 'baston'); if (!E) st.scale.setScalar(.85); r.cape = capeMesh(r.torso, mat, E ? 0x241d42 : 0x3a2d55, 1.05); r.caster = 1;
      if (E) { r.orbit = node(r.body); for (let i = 0; i < 6; i++) { const n = node(r.orbit); n.rotation.y = i * PI / 3; put(n, mat, g => g.rock(.13, 0x5a4f86, { z: 1.0, y: .3 + (i % 3) * .2, sy: 1.7 }), i + 2); } }
      return wrap(r, E ? 1.6 : 1);
    }
    case 'limo': case 'granlimo': {
      const G = new THREE.Group(), b = node(G), big = kind === 'granlimo', c = big ? 0x6fb52f : 0x86c43f, r = { group: G, body: b, blob: 1, base: 0, mat };
      put(b, mat, g => {
        g.lathe([[.5, 0], [.56, .16], [.47, .42], [.28, .62], [.06, .7]], 9, c, { j: .05, e: .22, v: .1 });
        for (const s of [-1, 1]) g.box(.11, .15, .06, 0x16210e, { x: s * .16, y: .3, z: .43, rx: -.25 }).box(.04, .05, .03, 0xf4ffd8, { x: s * .16 - .02, y: .39, z: .455, e: 1 });
        g.box(.2, .045, .05, 0x16210e, { y: .19, z: .52 });
        if (big) { headgear2(g); g.ball(.1, 0xe2d9c0, { x: .25, y: .2, z: .2 }); }
      });
      G.scale.setScalar(big ? 2.7 : 1); return { group: G, rig: r, mat };
    }
    case 'murcielago': {
      const G = new THREE.Group(), b = node(G, 0, 1.3), r = { group: G, body: b, bat: 1, base: 1.3, mat, wings: [] }, c = 0x5a3f55;
      put(b, mat, g => { g.ball(.2, c, { d: 1, j: .03, sy: 1.1 }); for (const s of [-1, 1]) g.cyl(0, .07, .2, 4, c, { x: s * .1, y: .15 }).box(.05, .05, .03, 0xffb03a, { x: s * .07, y: .03, z: .18, e: 2 }).box(.025, .06, .02, 0xffffff, { x: s * .035, y: -.1, z: .18 }); });
      for (const s of [1, -1]) { const w = node(b, s * .14, .05); put(w, mat, g => g.slab(s > 0 ? [[0, 0], [.32, .2], [.72, .1], [.55, -.12], [.38, -.06], [.22, -.2], [0, -.1]].reverse() : [[0, 0], [-.32, .2], [-.72, .1], [-.55, -.12], [-.38, -.06], [-.22, -.2], [0, -.1]], .025, shade(c, .8))); r.wings.push(w); }
      return { group: G, rig: r, mat };
    }
    case 'arana': {
      const G = new THREE.Group(), b = node(G, 0, .42), r = { group: G, body: b, spider: 1, base: .42, mat, legsS: [] }, c = 0x4a2f3a;
      put(b, mat, g => { g.ball(.36, c, { z: -.38, y: .08, d: 1, j: .05 }).ball(.22, shade(c, 1.25), { z: .1, d: 1, j: .02 }).slab([[0, .14], [-.1, 0], [0, -.14], [.1, 0]], .03, 0xd6483c, { y: .42, z: -.4, rx: PI / 2 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.ball(.035 - .006 * i, 0xff5a3a, { x: s * (.05 + i * .05), y: .08 + i * .03, z: .3 - i * .03, e: 2 }); for (const s of [-1, 1]) g.cyl(.035, 0, .13, 4, 0xe2d9c0, { x: s * .06, y: -.2, z: .28 }); });
      for (let i = 0; i < 8; i++) { const s = i < 4 ? 1 : -1, n = node(b, s * .15, 0, .16 - (i % 4) * .12); n.rotation.y = s * (-.75 + (i % 4) * .48); put(n, mat, g => g.box(.05, .5, .05, shade(c, .8), { rz: -s * 1.0 }).box(.045, .75, .045, shade(c, .7), { x: s * .42, y: .27, rz: s * -(PI - .35) })); r.legsS.push(n); }
      return { group: G, rig: r, mat };
    }
  }
}
function headgear2(g) { g.lathe([[.2, .62], [.22, .72]], 8, 0xd9a441); for (let i = 0; i < 5; i++) g.cyl(0, .05, .1, 4, 0xd9a441, { x: Math.sin(i * 1.257) * .18, z: Math.cos(i * 1.257) * .18, y: .72 }); }

/* ---------------- animación ---------------- */
/** s: {t, spd, atk (0..1|-1), combo, heavy, block, aim (0..1), roll (0..1|-1), hurt, dead (0..1), wind, air} */
export function pose(m, s, dt) {
  const r = m.rig || m, t = s.t, K = 16;
  const set = (n, x, y, z, k = K) => { n.rotation.x = damp(n.rotation.x, x, k, dt); n.rotation.y = damp(n.rotation.y, y, k, dt); n.rotation.z = damp(n.rotation.z, z, k, dt); };
  if (r.blob) {
    const w = Math.sin(t * (3 + s.spd * 2)), hop = s.spd > .3 ? Math.abs(Math.sin(t * 6)) : 0, a = s.atk >= 0 ? Math.sin(s.atk * PI) : 0, q = s.wind ? .3 : 0;
    const y = 1 + w * .06 + hop * .15 - q * .7 + a * .2; r.body.scale.set(1.04 - w * .04 - hop * .06 + q * .4, Math.max(.1, y * (1 - s.dead * .92)), 1.04 - w * .04 - hop * .06 + q * .4 + a * .25);
    if (s.dead) r.body.scale.x = r.body.scale.z = 1 + s.dead * .5;
    r.body.position.y = hop * .22 + (s.air || 0) / m.group.scale.x; return;
  }
  if (r.bat) {
    const f = Math.sin(t * 17) * .75; r.wings[0].rotation.z = f; r.wings[1].rotation.z = -f;
    r.body.position.y = lerp(r.base + Math.sin(t * 3) * .14, .15, s.dead); r.body.rotation.x = s.atk >= 0 ? -.6 * Math.sin(s.atk * PI) : s.spd * .06; r.body.rotation.z = s.dead * 2.6; return;
  }
  if (r.spider) {
    r.legsS.forEach((n, i) => { const p = t * (s.spd > .2 ? 15 : 1.4) + (i % 2) * PI + (i > 3 ? PI : 0); n.rotation.z = Math.sin(p) * (s.spd > .2 ? .22 : .04) * (i < 4 ? 1 : -1); });
    r.body.position.y = r.base + (s.wind ? -.12 : 0) + (s.atk >= 0 ? Math.sin(s.atk * PI) * .35 : 0); r.body.rotation.z = s.dead * PI; r.body.rotation.x = s.wind ? -.35 : 0; return;
  }
  const run = clamp(s.spd / 5, 0, 1.15), ph = t * (6.5 + s.spd * .95), sw = Math.sin(ph), br = Math.sin(t * 2.1);
  const b = r.body;
  let by = r.base + (r.float ? .28 + Math.sin(t * 1.8) * .1 : -Math.abs(Math.cos(ph)) * .07 * run + br * .006), lean = run * .2;
  if (r.lids) { r.bl ??= Math.random() * 4; const q = (t + r.bl) % 4.3; r.lids.visible = s.dead > 0 || s.hurt > .4 || q < .13 || (q > .3 && q < .4 && r.bl > 2); }
  if (r.orbit) r.orbit.rotation.y += dt * .8;
  // piernas
  const A = .95 * run;
  set(r.lL, -sw * A, 0, .04, 24); set(r.lR, sw * A, 0, -.04, 24);
  set(r.lLk, clamp(Math.cos(ph) * 1.2, 0, 1.2) * run + .05, 0, 0, 24); set(r.lRk, clamp(-Math.cos(ph) * 1.2, 0, 1.2) * run + .05, 0, 0, 24);
  // brazos en reposo
  let aR = [-.25 + sw * .7 * run - .1, 0, -.26 - br * .02], eR = -.55 - run * .35, aL = [-.1 - sw * .7 * run, 0, .18 + br * .02], eL = -.4 - run * .4, ty = sw * .12 * run, tx = br * .02, hx = 0, wr = r.caster ? 0 : .5, kk = K;
  const H = r.hold; if (H?.torch) { aL = [-1.12 + br * .02 - Math.abs(sw) * .06 * run, .1, .3]; eL = -.8; if (H.hand === 'escudo') { aR = [-.45 + sw * .3 * run, 0, -.2]; eR = -.95; } }
  if (r.archer) { eL = -.3; }
  if (r.caster) { aR = [-.7, 0, -.35]; eR = -.6; }
  if (s.block && H?.torch) { aR = [-1.15, .55, -.1]; eR = -1.05; ty = .3; lean += .12; by -= .07; }
  else if (s.block) { aL = [-1.15, -.55, .1]; eL = -1.05; ty = -.3; lean += .12; by -= .07; }
  if (s.aim > 0) {
    aL = [-PI / 2, 0, .12]; eL = 0; aR = [-1.45, -.5, -.35 - .25 * s.aim]; eR = -1.9 * s.aim; ty = -.35; aL[1] = .35; hx = 0; kk = 22;
  }
  if (s.wind) { if (r.archer) { aL = [-PI / 2, .3, 0]; eL = 0; aR = [-1.4, -.5, -.6]; eR = -1.9; ty = -.35; } else if (r.caster) { aR = [-2.7, 0, -.3]; eR = -.2; aL = [-2.3, 0, .5]; eL = -.3; } else { aR = [-2.6, 0, -.5]; eR = -.9; ty = -.45; lean -= .15; } }
  if (s.atk >= 0 && !r.archer) {
    const p = s.atk; kk = 34;
    if (r.caster) { aR = [-1.5, 0, 0]; eR = 0; }
    else {
      const c = s.heavy ? 2 : s.combo % 3, w = smooth(p / .28), h = smooth((p - .26) / .2), z = smooth((p - .62) / .38);
      if (c === 0) { ty = lerp(lerp(0, -.95, w), .95, h) * (1 - z); aR = [-1.45, lerp(lerp(0, -.6, w), .7, h), -.3]; eR = lerp(-1.1, -.12, h); wr = lerp(0, 1.3, h); }
      if (c === 1) { ty = lerp(lerp(.3, .95, w), -.9, h) * (1 - z); aR = [-1.4, lerp(lerp(.3, .9, w), -.7, h), -.1]; eR = lerp(-1.3, -.1, h); wr = 1.25; }
      if (c === 2) { aR = [lerp(lerp(-1, -3.0, w), -.75, h), 0, -.12]; eR = lerp(-.9, -.1, h); wr = lerp(0, 1.2, h); lean += lerp(lerp(0, -.25, w), .5, h) * (1 - z); by -= .13 * h * (1 - z); }
      if (!H?.torch) aL = [.45, 0, .5];
    }
  }
  if (s.cast) { aR = [-2.9, 0, -.4]; aL = [-2.9, 0, .4]; eR = eL = -.15; by += .05; }
  set(r.aR, ...aR, kk); set(r.aRe, eR, 0, 0, kk); set(r.aL, ...aL, kk); set(r.aLe, eL, 0, 0, kk);
  r.handR.rotation.x = damp(r.handR.rotation.x, PI / 2 + wr, 30, dt);
  set(r.torso, tx, ty, 0, kk); set(r.head, hx - lean * .6, -ty * .8, 0, 14);
  if (H?.torch) { // la antorcha se mantiene derecha haga lo que haga el brazo
    r.handL.rotation.set(-(r.aL.rotation.x + r.aLe.rotation.x + r.torso.rotation.x) - .12, 0, -r.aL.rotation.z * .7);
    const f = Math.sin(t * 14) * .1 + Math.sin(t * 23) * .06; r.flame.scale.set(1 - f * .5, 1 + f * 1.4, 1 - f * .5); r.flame.rotation.set(-run * .5 + f * .2, t * 2.5, f * .4); r.thalo.material.opacity = .62 + f * .5;
  }
  if (r.skirt) { const a = r.lL.rotation.x, b = r.lR.rotation.x; r.skirt[0].rotation.x = Math.min(a, b, 0) * .82; r.skirt[1].rotation.x = Math.max(a, b, 0) * .82; }
  if (r.cape) r.cape.rotation.x = damp(r.cape.rotation.x, .04 + run * .5 + Math.sin(t * 7) * .05 * run + lean * .3, 7, dt);
  if (s.hurt > 0) lean -= .35 * s.hurt;
  b.position.y = by + (s.air || 0) / (m.group.scale.y || 1); if (r.hunch) { lean += r.hunch; r.head.rotation.x -= 0; }
  if (s.roll >= 0) { b.rotation.x = s.roll * PI * 2; b.position.y = lerp(by, .48, Math.sin(s.roll * PI)); set(r.lL, -1.7, 0, 0, 30); set(r.lR, -1.7, 0, 0, 30); set(r.lLk, 1.9, 0, 0, 30); set(r.lRk, 1.9, 0, 0, 30); }
  else b.rotation.x = b.rotation.x > 1 ? 0 : damp(b.rotation.x, lean, 14, dt);
  if (s.dead > 0) { b.rotation.x = -PI / 2 * smooth(s.dead); b.position.y = lerp(by, .22, smooth(s.dead)); }
  if (r.bowHand && r.bowBack) { const on = s.aim > 0; r.bowHand.visible = on; r.bowBack.visible = !on; if (r.shield) r.shield.visible = !on || !!r.shield.userData.back; if (r.weapon) r.weapon.visible = !on || !!r.weapon.userData.back; }
}
