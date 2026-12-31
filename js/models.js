// Personajes, criaturas y armas low-poly con esqueleto de piezas y animación procedural.
import * as THREE from 'three';
import { Geo, makeMat, mulberry, clamp, lerp, damp, smooth } from './geo.js';
import { CLASSES, ITEMS, SKINS, HAIRS, CLOTHS } from './data.js';

const PI = Math.PI;
// Arco vertical con la panza hacia delante cuando el brazo apunta al frente.
const BOWQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)));
const node = (parent, x = 0, y = 0, z = 0) => { const n = new THREE.Group(); n.position.set(x, y, z); parent.add(n); return n; };
function put(parent, mat, fn, seed = 3) {
  const g = new Geo(mulberry(seed)); fn(g); if (g.empty) return null;
  const m = new THREE.Mesh(g.build(), mat); m.castShadow = true; m.receiveShadow = false; parent.add(m); return m;
}
const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();

/* ---------------- armas ---------------- */
// Las armas apuntan hacia +y con la empuñadura en el origen.
export function itemGeo(it, g = new Geo(mulberry(5))) {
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
    case 'cuero': case 'malla': case 'placas':
      g.lathe([[.2, 0], [.26, .06], [.24, .3], [.34, .5], [.2, .62]], 8, c, { sz: .7, e });
      g.box(.5, .08, .36, h, { y: .08 }); if (it.k !== 'cuero') for (const s of [-1, 1]) g.ball(.14, h, { x: s * .34, y: .52, sy: .8 }); break;
    case 'capucha': case 'yelmo': case 'cuernos': case 'corona': headgear(g, it.k, c, h, e); break;
    case 'amuleto':
      for (let i = 0; i < 9; i++) { const a = PI * (.12 + i / 8 * .76); g.ball(.03, 0xcdb27a, { x: Math.cos(a) * .26, y: Math.sin(a) * -.3 + .3 + .12 }); }
      g.at(0, -.0, 0, 0, () => g.ball(.15, c, { e, sy: 1.35 }).lathe([[.09, .13], [.1, .2]], 6, h)); break;
    case 'flecha':
      g.box(.025, .75, .025, 0x9a6a35, { y: -.3 }).slab([[-.05, .44], [.05, .44], [0, .6]], .03, c, { e }).box(.1, .14, .01, 0xe9e0c8, { y: -.3 }).box(.01, .14, .1, 0xe9e0c8, { y: -.3 }); break;
  }
  return g;
}
const itemCache = {};
export function itemMeshGeo(id) { return itemCache[id] ||= itemGeo(typeof id === 'string' && ITEMS[id] ? ITEMS[id] : EXTRA[id]).build(); }
export const EXTRA = {
  baston: { k: 'baston', c: 0x7fc4ff, g: 0x5b3a26 }, flecha: { k: 'flecha', c: 0xc3ccd4 }, fuego: { k: 'flecha', c: 0xff8a2a, e: 2 },
  hueso: { k: 'espada', c: 0xa79c86, g: 0x5a4a3a }, porra: { k: 'hacha', c: 0x6d6258, g: 0x5a3b26 }, alabarda: { k: 'lanza', c: 0xa892e8, g: 0x2c2740, e: .5 },
  mazo: { k: 'martillo', c: 0x6b5a4a, g: 0x4a3020 }, arcohueso: { k: 'arco', c: 0xb8ab90, g: 0x6b4526 },
};

function headgear(g, k, c, trim, e = 0) {
  switch (k) {
    case 'capucha':
      g.lathe([[.25, -.2], [.275, 0], [.26, .16], [.13, .3], [.02, .36]], 8, c, { z: -.045, open: true, skip: (r, i) => r < 2 && i === 1 });
      g.box(.3, .07, .1, shade(c, .8), { y: .165, z: .19, rx: .3 }).lathe([[.31, -.27], [.25, -.17]], 8, shade(c, .85)); break;
    case 'yelmo':
      g.lathe([[.24, -.2], [.265, 0], [.24, .16], [.12, .28], [.01, .33]], 8, c, { v: .03 });
      g.box(.36, .055, .1, 0x15131a, { y: .0, z: .21 }).box(.05, .3, .08, trim, { y: -.18, z: .225 }).box(.05, .12, .42, trim, { y: .24 }); break;
    case 'cuernos': case 'gorro':
      g.lathe([[.255, .03], [.265, .1], [.2, .24], [.08, .32]], 8, c).lathe([[.275, .02], [.28, .08]], 8, trim).box(.05, .16, .05, trim, { y: -.09, z: .24 });
      if (k === 'cuernos') for (const s of [-1, 1]) g.lathe([[.075, 0], [.06, .13], [.01, .32]], 5, trim, { x: s * .22, y: .13, rz: -s * 1.0 }); break;
    case 'corona':
      g.lathe([[.24, .08], [.25, .17]], 8, c, { v: .03 });
      for (let i = 0; i < 6; i++) g.cyl(0, .06, .15, 4, c, { x: Math.sin(i * PI / 3) * .21, z: Math.cos(i * PI / 3) * .21, y: .17 });
      g.ball(.04, trim, { z: .25, y: .13, e: .8 }); break;
    case 'mitra':
      g.lathe([[.24, -.22], [.27, 0], [.25, .2], [.17, .46], [.05, .56]], 6, c, { v: .03 });
      g.box(.1, .5, .04, 0x1a1822, { y: -.22, z: .235 }).box(.3, .06, .04, 0x1a1822, { y: .03, z: .235 });
      for (const s of [-1, 1]) g.box(.06, .035, .03, 0xdff2ff, { x: s * .085, y: .042, z: .25, e: 1.6 }); break;
  }
}

/* ---------------- humanoides ---------------- */
/** p: h altura, w ancho, skin, colores, estilo. Devuelve el "rig" con nodos animables. */
function humanoid(p, mat, fem = false) {
  const G = new THREE.Group(), body = node(G, 0, .8), hips = node(body), torso = node(body, 0, .02);
  const W = p.w ?? 1, B = p.bulk ?? 1, thin = p.thin, sh = (fem ? .225 : .265) * W, hw = (fem ? .115 : .105) * W;
  const main = p.main, alt = p.alt, trim = p.trim, skin = p.skin, boots = p.boots ?? 0x3b2a22, sleeve = p.sleeve ?? main, glove = p.glove ?? skin;
  const R = { group: G, body, hips, torso, mat, legs: [], arms: [], fem, base: .8 };
  // piernas
  for (const s of [1, -1]) {
    const a = node(hips, s * hw, 0), k = node(a, 0, -.38);
    if (thin) { put(a, mat, g => g.box(.07, .36, .07, skin, { y: -.38, b: .02, bb: .02 }).ball(.06, skin, { y: -.38 })); put(k, mat, g => g.box(.06, .36, .06, skin, { y: -.37 }).box(.11, .07, .24, skin, { y: -.42, z: .05, b: .02 })); }
    else {
      put(a, mat, g => g.box(.17 * B, .42, .19 * B, p.pants ?? shade(main, .6), { y: -.4, tx: 1.15, tz: 1.1, bb: .02 }));
      put(k, mat, g => g.box(.17 * B, .3, .19 * B, boots, { y: -.34, tx: 1.15 }).box(.18 * B, .13, .33 * B, shade(boots, .85), { y: -.42, z: .05, b: .05 }).box(.21 * B, .06, .23 * B, trim ?? shade(boots, 1.4), { y: -.07 }));
    }
    R.legs.push(a, k);
  }
  // torso
  put(torso, mat, g => {
    if (thin) {
      g.box(.07, .5, .07, skin, { y: 0 }).box(.24, .12, .14, skin, { y: -.06, b: .03 });
      for (let i = 0; i < 4; i++) g.box((.4 - Math.abs(i - 2) * .03) * W, .05, .24, shade(skin, 1 - i * .03), { y: .18 + i * .095, b: .015, rx: .1 });
      g.box(.46 * W, .07, .1, skin, { y: .5 });
      if (p.rag) g.box(.36, .42, .22, p.rag, { y: -.42, tx: .8, j: .05 }).box(.4, .07, .26, shade(p.rag, .6), { y: -.04 });
    } else {
      const wa = fem ? .15 : .185, ch = fem ? .215 : .25, hp = fem ? .2 : .19;
      const prof = [[hp * W * B, -.08], [wa * W * B, .12], [ch * W * B, .34], [(ch + .02) * W, .46], [.1, .56]];
      g.lathe(prof, 8, p.chest ?? main, { sz: .72, v: .04 });
      g.box(hp * 2.15 * W * B, .075, .31 * B, p.belt ?? 0x4a2f20, { y: .02 }).box(.09, .09, .04, trim ?? 0xd0a045, { y: .012, z: .16 * B });
      // faldón frontal y trasero
      g.slab([[-.09, 0], [.09, 0], [.11, -.36], [0, -.42], [-.11, -.36]], .03, alt, { y: .03, z: .15 * B, rx: -.08 });
      g.box(hp * 2 * W * B, .26, .27 * B, shade(p.skirt ?? main, .85), { y: -.2, tx: .95 });
      if (p.strap !== 0) g.box(.06, .62, .33, p.strap ?? 0x4a2f20, { y: -.02, rz: .55, x: .15, sz: .95 });
      if (p.plate) { g.lathe([[wa * W * B + .02, .1], [(ch + .035) * W * B, .33], [(ch + .03) * W, .45], [.12, .53]], 8, p.plate, { sz: .76, v: .03 }); g.slab([[0, .1], [-.07, 0], [0, -.1], [.07, 0]], .04, trim, { y: .34, z: .2 * W * B }); }
      if (p.fur) for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; g.ball(.13, p.fur, { x: Math.sin(a) * .25 * W, z: Math.cos(a) * .17, y: .5, j: .06 }); }
    }
  });
  // brazos
  for (const s of [1, -1]) {
    const a = node(torso, s * sh, .44), el = node(a, 0, -.27), h = node(el, 0, -.3);
    if (thin) { put(a, mat, g => g.box(.055, .27, .055, skin, { y: -.27 }).ball(.065, skin)); put(el, mat, g => g.box(.05, .26, .05, skin, { y: -.27 }).box(.09, .1, .08, skin, { y: -.35, b: .02 })); }
    else {
      put(a, mat, g => { g.box(.14 * B, .3, .15 * B, sleeve, { y: -.28, tx: 1.15, tz: 1.1 }); if (p.pad) g.ball(.15 * B, p.pad, { y: .0, sy: .8, sx: 1.05 }).lathe([[.165 * B, -.05], [.15 * B, .0]], 7, trim); });
      put(el, mat, g => g.box(.13 * B, .22, .14 * B, p.bracer ?? shade(alt, .8), { y: -.22, tx: 1.1 }).box(.14 * B, .15, .15 * B, glove, { y: -.36, b: .03, bb: .03 }));
    }
    R.arms.push(a, el, h);
  }
  // cabeza
  const head = R.head = node(torso, 0, p.neck ?? .72);
  if (p.skull) put(head, mat, g => {
    g.lathe([[.13, -.1], [.2, .02], [.2, .14], [.1, .24]], 7, skin, { sz: 1.05 }).box(.2, .09, .16, shade(skin, .92), { y: -.18, z: .06, b: .02 });
    for (const s of [-1, 1]) g.box(.09, .08, .05, 0x120d14, { x: s * .075, y: .0, z: .175 }).box(.04, .035, .03, p.eye ?? 0xff7a3a, { x: s * .075, y: .02, z: .197, e: 2.2 });
    g.box(.035, .05, .03, 0x120d14, { y: -.07, z: .19 });
    for (let i = -2; i < 3; i++) g.box(.022, .04, .02, 0xf2ead6, { x: i * .035, y: -.13, z: .15 });
  });
  else if (!p.nohead) put(head, mat, g => {
    const f = fem ? .94 : 1;
    g.lathe([[.1, -.2], [.17 * f, -.1], [.2, .04], [.19, .15], [.09, .23]], 8, skin, { sz: 1.02, v: .025 }).cyl(.075, .085, .14, 6, shade(skin, .85), { y: -.28 });
    g.box(.05, .07, .07, shade(skin, 1.06), { y: -.055, z: .185, tz: .4 });
    for (const s of [-1, 1]) {
      g.box(.068, fem ? .066 : .055, .02, 0xffffff, { x: s * .08, y: .0, z: .182, e: .15, v: 0 }).box(.034, fem ? .06 : .05, .02, p.eyec ?? 0x2a1e1a, { x: s * .074, y: .002, z: .19, v: 0 });
      g.box(.09, .022, .03, p.browc ?? 0x2a1e1a, { x: s * .082, y: .078, z: .182, rz: s * (p.angry ? .35 : fem ? .02 : .1) }).ball(.045, skin, { x: s * .195, y: -.02 });
      if (p.ears) g.cyl(0, .055, .3, 4, skin, { x: s * .2, y: 0, rz: -s * 1.2 });
      if (p.tusk) g.cyl(0, .03, .12, 4, 0xf2ead6, { x: s * .07, y: -.12, z: .19 });
    }
    g.box(fem ? .06 : .08, .018, .02, shade(skin, .62), { y: -.112, z: .165 });
  });
  R.L = R.legs; [R.lL, R.lLk, R.lR, R.lRk] = R.legs; [R.aL, R.aLe, R.handL, R.aR, R.aRe, R.handR] = R.arms;
  // Con la persona mirando a +z, su izquierda es +x.
  R.handR.rotation.x = PI / 2; R.gear = {};
  return R;
}

function hair(g, style, c, fem) {
  if (style === 'calvo') return;
  const cap = (o = {}) => g.lathe([[.205, .03], [.222, .12], [.17, .24], [.05, .29]], 8, c, { z: -.025, v: .08, ...o });
  if (style === 'cresta') { for (let i = 0; i < 6; i++) { const a = -.7 + i * .42; g.box(.06, .17, .12, c, { y: Math.cos(a) * .17, z: -Math.sin(a) * .2 + .02, rx: -a, tz: .5 }); } return; }
  cap();
  g.box(.36, .09, .08, c, { y: .1, z: .16, rx: .25, b: .02 }).box(.17, .11, .06, shade(c, 1.15), { x: -.09, y: .07, z: .18, rz: .25 });
  for (const s of [-1, 1]) g.box(.05, fem || style === 'largo' ? .24 : .13, .13, c, { x: s * .2, y: fem || style === 'largo' ? -.14 : -.02, z: .02 });
  g.box(.36, .22, .09, c, { y: -.1, z: -.19, b: .03 });
  if (style === 'largo') g.loft([[.2, -.42], [.23, -.2], [.21, .08]].map(([w, y]) => [[w, y, -.24], [w, y, -.08], [-w, y, -.08], [-w, y, -.24]]), c, { v: .08 });
  if (style === 'coleta') g.ball(.075, 0xb8322c, { y: .12, z: -.25 }).lathe([[.02, -.45], [.075, -.28], [.09, -.1], [.05, .02]], 6, c, { y: .1, z: -.29, rx: .22 });
  if (style === 'mono') g.ball(.125, c, { y: .27, z: -.12, d: 1, j: .02 });
}
function beard(g, k, c) {
  if (k === 'corta') g.box(.27, .11, .1, c, { y: -.21, z: .1, b: .03 }).box(.17, .035, .04, c, { y: -.092, z: .18 });
  if (k === 'larga') g.slab([[-.17, .06], [.17, .06], [.19, -.14], [.09, -.42], [-.09, -.42], [-.19, -.14]], .16, c, { y: -.13, z: .15, rx: -.05, j: .03 }).box(.26, .07, .09, shade(c, 1.15), { y: -.115, z: .2, b: .02 }).cyl(.05, .05, .05, 6, 0xd0a045, { y: -.44, z: .19 });
}
function capeMesh(parent, mat, c, len = .95, w = .27) {
  const n = node(parent, 0, .5, -.17);
  put(n, mat, g => {
    const ring = (W, y, z, k) => [[W, y, z], [W * .35, y, z + .06], [-W * .35, y, z + .06], [-W, y, z], [-W * .35, y, z - .05 - k], [W * .35, y, z - .05 - k]].reverse();
    g.loft([ring(w * 1.5, -len, -.13, .09), ring(w * 1.25, -len * .5, -.06, .04), ring(w, 0, 0, 0)].map(r => r.reverse()), c, { j: .035, v: .1 });
  });
  return n;
}

export const DEF_AVATAR = { name: 'Dunko', sex: 'h', cls: 'caballero', skin: 1, hair: 1, style: 'corto', beard: 'no', cloth: 0, helm: true };

/** Héroe jugable a partir del avatar; setGear() cambia lo que lleva puesto. */
export function makeHero(av, gear = {}) {
  const C = CLASSES[av.cls] || CLASSES.caballero, fem = av.sex === 'm', mat = makeMat(), G = new THREE.Group();
  const main = CLOTHS[av.cloth] ?? C.main, dw = av.cls === 'enano';
  let rig;
  const out = { group: G, mat, av, gear: null };
  out.setGear = gear => {
    if (rig) G.remove(rig.group);
    const arm = ITEMS[gear.armadura], cas = ITEMS[gear.casco];
    const p = {
      w: dw ? 1.28 : av.cls === 'caballero' ? 1.08 : 1, bulk: dw ? 1.3 : 1, skin: SKINS[av.skin], main, alt: C.alt, trim: C.trim, browc: HAIRS[av.hair],
      chest: main, glove: av.cls === 'caballero' ? 0x8d99a6 : 0x4a2f20,
      fur: av.cls === 'runico' ? 0xe9e4da : av.cls === 'enano' ? 0x4a3527 : 0, pad: av.cls === 'caballero' ? 0x8d99a6 : 0,
    };
    if (arm) { if (arm.k === 'cuero') { p.chest = arm.c; p.pad = arm.t > 2 ? arm.g : 0; } else { p.plate = arm.c; p.pad = arm.k === 'placas' ? arm.c : p.pad || arm.g; p.bracer = arm.c; p.trim = arm.g; } }
    rig = humanoid(p, mat, fem); G.add(rig.group);
    if (dw) rig.group.scale.set(1.02, .8, 1.02);
    const clsHead = { caballero: 'yelmo', enano: 'gorro', runico: 'mitra', montaraz: 'capucha', sombra: 'capucha' }[av.cls];
    const hk = av.helm === false ? null : cas ? cas.k : clsHead;
    put(rig.head, mat, g => {
      if (!hk || hk === 'corona') hair(g, av.style, HAIRS[av.hair], fem);
      else if (hk === 'capucha' || hk === 'cuernos' || hk === 'gorro') { if (av.style !== 'calvo') { g.box(.34, .08, .06, HAIRS[av.hair], { y: .07, z: .165 }); if (av.style === 'largo' || fem) for (const s of [-1, 1]) g.box(.06, .34, .09, HAIRS[av.hair], { x: s * .18, y: -.3, z: .13 }); } }
      if (!fem && hk !== 'yelmo' && hk !== 'mitra') beard(g, av.beard, HAIRS[av.hair]);
      if (hk) headgear(g, hk, cas ? cas.c : { caballero: 0x8d99a6, enano: 0x5d6673, runico: 0xe4dfd0, montaraz: shade(main, .9), sombra: shade(main, .9) }[av.cls], cas ? cas.g : C.trim, cas?.e);
    });
    rig.cape = capeMesh(rig.torso, mat, shade(CLOTHS[av.cloth] ? main : { caballero: 0x8f2b2b, enano: 0x6b3a2a, runico: 0x2c3358, montaraz: 0x35592f, sombra: 0x26283c }[av.cls], .95), dw ? .85 : .98, dw ? .32 : .27);
    out.rig = rig; out.gear = { ...gear }; out.bow = false;
    // armas
    const mk = (id, par) => { const m = new THREE.Mesh(itemMeshGeo(id), mat); m.castShadow = true; par.add(m); return m; };
    if (gear.arma) rig.weapon = mk(gear.arma, rig.handR);
    if (gear.escudo) { rig.shield = mk(gear.escudo, rig.aLe); rig.shield.position.set(.12, -.2, 0); rig.shield.rotation.y = PI / 2; }
    if (gear.arco) { rig.bowBack = mk(gear.arco, rig.torso); rig.bowBack.position.set(0, .2, -.27); rig.bowBack.rotation.set(0, 0, .7); rig.bowHand = mk(gear.arco, rig.handL); rig.bowHand.quaternion.copy(BOWQ); rig.bowHand.visible = false; }
    return out;
  };
  out.setGear(gear);
  return out;
}

/* ---------------- criaturas ---------------- */
export function makeEnemy(kind) {
  const mat = makeMat(), wrap = (rig, s = 1) => { rig.group.scale.setScalar(s); return { group: rig.group, rig, mat }; };
  const wield = (rig, id, off) => { const m = new THREE.Mesh(itemMeshGeo(id), mat); m.castShadow = true; (off ? rig.aLe : rig.handR).add(m); if (off) { m.position.set(.12, -.2, 0); m.rotation.y = PI / 2; } return m; };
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
      const r = humanoid({ skin: 0x7c9a3e, main: 0x6b4a30, alt: 0x8a5a35, trim: 0x9aa4ad, w: .95, ears: 1, angry: 1, eyec: 0xb02a1a, tusk: 1, glove: 0x7c9a3e }, mat);
      r.head.scale.setScalar(1.25); wield(r, 'porra'); return wrap(r, .85);
    }
    case 'gorrak': {
      const r = humanoid({ skin: 0x9c7a52, main: 0x5a3b2a, alt: 0x7a4a2a, trim: 0x8d99a6, w: 1.55, bulk: 1.6, angry: 1, tusk: 1, eyec: 0xc03a1a, pad: 0x6d6258, glove: 0x9c7a52, sleeve: 0x9c7a52, neck: .68, fur: 0x4a3527 }, mat);
      put(r.head, mat, g => { headgear(g, 'cuernos', 0x5d6673, 0xe2d9c0); beard(g, 'larga', 0x3a2418); });
      const w = wield(r, 'mazo'); w.scale.setScalar(1.5); return wrap(r, 1.75);
    }
    case 'guardia': {
      const r = humanoid({ skin: 0x231d38, main: 0x3a335c, alt: 0x4c3f8a, trim: 0x9d86ea, w: 1.12, bulk: 1.12, plate: 0x4d4674, pad: 0x4d4674, glove: 0x3a335c, nohead: 1, bracer: 0x4d4674 }, mat);
      put(r.head, mat, g => { headgear(g, 'yelmo', 0x57507f, 0x9d86ea); for (const s of [-1, 1]) g.box(.08, .035, .04, 0xc9b0ff, { x: s * .08, y: .01, z: .255, e: 2 }); });
      wield(r, 'alabarda'); return wrap(r, 1.12);
    }
    case 'acolito': case 'eco': {
      const E = kind === 'eco', r = humanoid({ skin: 0x1a1526, main: E ? 0x2e2650 : 0x4a3a6a, alt: E ? 0xe4dfd0 : 0x2f2745, trim: 0xb79cff, w: 1.05, nohead: 1, fur: E ? 0xcfc6e8 : 0 }, mat);
      put(r.head, mat, g => { headgear(g, E ? 'mitra' : 'capucha', E ? 0xd8d2ea : 0x4a3a6a, 0xb79cff); g.ball(.19, 0x120e1c, { z: -.01 }); if (!E) for (const s of [-1, 1]) g.box(.05, .05, .03, 0xc9b0ff, { x: s * .07, z: .19, e: 2 }); });
      r.hips.visible = false; r.float = 1;
      put(r.body, mat, g => g.lathe([[.05, -.75], [.2, -.55], [.27, -.3], [.22, .05]], 7, E ? 0x2e2650 : 0x4a3a6a, { j: .05 }));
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
  if (r.orbit) r.orbit.rotation.y += dt * .8;
  // piernas
  const A = .95 * run;
  set(r.lL, -sw * A, 0, .04, 24); set(r.lR, sw * A, 0, -.04, 24);
  set(r.lLk, clamp(Math.cos(ph) * 1.2, 0, 1.2) * run + .05, 0, 0, 24); set(r.lRk, clamp(-Math.cos(ph) * 1.2, 0, 1.2) * run + .05, 0, 0, 24);
  // brazos en reposo
  let aR = [-.25 + sw * .7 * run - .1, 0, -.18 - br * .02], eR = -.55 - run * .35, aL = [-.1 - sw * .7 * run, 0, .18 + br * .02], eL = -.4 - run * .4, ty = sw * .12 * run, tx = br * .02, hx = 0, wr = 0, kk = K;
  if (r.archer) { eL = -.3; }
  if (r.caster) { aR = [-.7, 0, -.35]; eR = -.6; }
  if (s.block) { aL = [-1.15, -.55, .1]; eL = -1.05; ty = -.3; lean += .12; by -= .07; }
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
      aL = [.45, 0, .5];
    }
  }
  if (s.cast) { aR = [-2.9, 0, -.4]; aL = [-2.9, 0, .4]; eR = eL = -.15; by += .05; }
  set(r.aR, ...aR, kk); set(r.aRe, eR, 0, 0, kk); set(r.aL, ...aL, kk); set(r.aLe, eL, 0, 0, kk);
  r.handR.rotation.x = damp(r.handR.rotation.x, PI / 2 + wr, 30, dt);
  set(r.torso, tx, ty, 0, kk); set(r.head, hx - lean * .6, -ty * .8, 0, 14);
  if (r.cape) r.cape.rotation.x = damp(r.cape.rotation.x, .06 + run * .75 + Math.sin(t * 7) * .05 * run + lean * .3, 7, dt);
  if (s.hurt > 0) lean -= .35 * s.hurt;
  b.position.y = by + (s.air || 0) / (m.group.scale.y || 1);
  if (s.roll >= 0) { b.rotation.x = s.roll * PI * 2; b.position.y = lerp(by, .48, Math.sin(s.roll * PI)); set(r.lL, -1.7, 0, 0, 30); set(r.lR, -1.7, 0, 0, 30); set(r.lLk, 1.9, 0, 0, 30); set(r.lRk, 1.9, 0, 0, 30); }
  else b.rotation.x = b.rotation.x > 1 ? 0 : damp(b.rotation.x, lean, 14, dt);
  if (s.dead > 0) { b.rotation.x = -PI / 2 * smooth(s.dead); b.position.y = lerp(by, .22, smooth(s.dead)); }
  if (r.bowHand && r.bowBack) { const on = s.aim > 0; r.bowHand.visible = on; r.bowBack.visible = !on; if (r.shield) r.shield.visible = !on; if (r.weapon) r.weapon.visible = !on; }
}
