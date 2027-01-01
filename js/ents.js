// Mallas de los objetos interactivos.
import * as THREE from 'three';
import { Geo, makeMat, mulberry, halo } from './geo.js';
import { ZONES } from './data.js';
import { WALL_H } from './world.js';
import { runeGeo } from './scenes.js';
const PI = Math.PI;
const M = (parent, mat, fn, seed = 4) => { const g = new Geo(mulberry(seed)); fn(g); const m = new THREE.Mesh(g.build(), mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
const share = {};
const mat = () => share.m ||= makeMat();

export function entMesh(e, w) {
  const G = new THREE.Group(), z = ZONES[w.zone[w.i(e.cx, e.cz)] || w.nearZone(e.cx, e.cz)], y = w.t(e.cx, e.cz) === 1 ? w.ground(e.x, e.z) : 0; e.y0 = y; e.g = G; G.position.set(e.x, y, e.z);
  const cells = e.cells || []; if (cells.length) { G.position.x = cells.reduce((s, c) => s + c[0] * 2 + 1, 0) / cells.length; G.position.z = cells.reduce((s, c) => s + c[1] * 2 + 1, 0) / cells.length; e.x = G.position.x; e.z = G.position.z; }
  const L = Math.max(1, cells.length) * 2, rot = e.ax === 'z' ? PI / 2 : 0;
  switch (e.k) {
    case 'cofre': case 'cofreJefe': {
      const big = e.k === 'cofreJefe' || e.big, wood = e.k === 'cofreJefe' ? 0x5a2f3a : 0x7a4a2a, met = big ? 0xd0a045 : 0x7d8791; G.rotation.y = e.ry || 0;
      M(G, mat(), g => { g.box(1.15, .6, .75, wood, { b: .02 }); for (const x of [-.5, 0, .5]) g.box(.12, .63, .8, met, { x }); g.box(1.2, .1, .8, met, { y: .0 }).box(1.2, .08, .8, met, { y: .54 }).box(1, .04, .6, 0x1a1210, { y: .59 }); if (big) for (let i = 0; i < 9; i++) g.ball(.07, 0xffc53a, { x: -.4 + i * .1, z: (i % 3 - 1) * .15, y: .62, e: .5 }); });
      const lid = e.lid = new THREE.Group(); lid.position.set(0, .62, -.37); G.add(lid);
      M(lid, mat(), g => { g.loft([-.57, .57].map(x => [[x, 0, 0], [x, .24, .1], [x, .34, .37], [x, .24, .64], [x, 0, .74]].reverse()), wood); for (const x of [-.5, 0, .5]) g.loft([x - .06, x + .06].map(x => [[x, -.01, -.02], [x, .27, .08], [x, .38, .37], [x, .27, .66], [x, -.01, .77]].reverse()), met); g.box(.2, .24, .08, 0xd0a045, { y: -.13, z: .75 }); });
      G.scale.setScalar(big ? 1.3 : 1); e.r = .75; e.circ = w.circle(e.x, e.z, big ? .85 : .65); break;
    }
    case 'hoguera':
      M(G, mat(), g => { const R = g.rng; for (let i = 0; i < 9; i++) g.rock(.2, 0x7d7680, { x: Math.cos(i / 9 * 6.28) * .62, z: Math.sin(i / 9 * 6.28) * .62, y: .08 }); for (let i = 0; i < 5; i++) g.box(.13, .85, .13, 0x5a3424, { ry: i * 1.25, rx: 1.15, y: .06 }); g.lathe([[.1, 0], [.34, .2], [.2, .6], [0, 1.05]], 6, 0xff7a22, { e: 2, j: .05, y: .1 }); g.box(.09, 1.25, .04, 0xb9c3cc, { y: .2, rz: .12 }).box(.32, .07, .07, 0x8c6a3a, { y: 1.12, rz: .12, x: -.13 }); });
      M(G, mat(), g => { // campamento: antorchas clavadas, tienda, petate y cajón
        const R = g.rng; for (const [x, zz] of e.posts || []) g.at(x - e.x, 0, zz - e.z, R() * 6, g => { g.limb([[0, .05], [.9, .038], [1.5, .042]], 6, 0x5a3a26, { rz: (R() - .5) * .1 }).limb([[1.38, .06], [1.5, .1], [1.66, .11], [1.7, .07]], 8, 0x4b4550).limb([[1.62, .07], [1.75, .11], [1.95, .05], [2.12, .004]], 7, 0xff8a2a, { e: 2.6, j: .02 }); for (let i = 0; i < 4; i++) g.rock(.1, 0x7d7680, { x: Math.cos(i * 1.6) * .16, z: Math.sin(i * 1.6) * .16, y: .04 }); });
        if (e.tent) g.at(e.tent[0] - e.x, 0, e.tent[1] - e.z, e.tent[2], g => {
          const c = [0x8a5a3a, 0x6f6f4e, 0x7a4a4a][(e.cx + e.cz) % 3], d = shade(c), H = 1.55, D = 1.0; for (const s of [-1, 1]) { g.poly([[0, H, -D], [0, H, D], [s * .98, .02, D * .96], [s * .98, .02, -D * .96]], s > 0 ? [[0, 1, 2, 3], [3, 2, 1, 0]] : [[3, 2, 1, 0], [0, 1, 2, 3]], c, { v: .05 }); g.poly([[0, H - .02, D], [s * .97, .02, D * .96], [s * .42, .02, D * 1.12]], [[0, 1, 2], [2, 1, 0]], shade(d), { v: .05 }); g.cyl(.03, .035, H + .3, 5, 0x5a3a26, { x: s * .02, z: s * D, rz: s * .04 }); }
          g.poly([[0, H, -D], [.98, .02, -D], [-.98, .02, -D]], [[0, 1, 2], [2, 1, 0]], d); g.box(.72, .1, 1.5, 0x3f5a6b, { y: .03, z: .1, b: .04 }).limb([[-.32, .1], [.32, .1]], 8, 0xc9b48a, { rz: PI / 2, y: .16, z: -.5 }); g.tube([[0, H + .06, -D - .05, .03], [0, H + .02, 0, .035], [0, H + .06, D + .1, .03]], 5, 0x5a3a26); g.box(.3, .42, .02, 0xc0392f, { y: H - .32, x: .2, z: D + .08 });
        }); else g.box(.62, .1, 1.3, 0x3f5a6b, { x: 1.1, y: .02, ry: .5, b: .04 });
      });
      { const h = halo(0xff8a3a, 4.2, .5); h.position.y = .7; G.add(h); } e.circ = w.circle(e.x, e.z, .75); break;
    case 'jaula': {
      const L2 = 1.05; M(G, mat(), g => { g.lathe([[1.35, 0], [1.4, .12], [1.2, .22]], 10, z.trim).lathe([[1.05, .2], [1.05, .26]], 10, z.wall2); });
      e.move = M(G, mat(), g => { for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; g.cyl(.035, .045, 2.5, 5, 0x565a66, { x: Math.cos(a) * L2, z: Math.sin(a) * L2, y: .2 }); g.at(0, 2.7, 0, -a, g => g.box(L2, .06, .06, 0x565a66, { x: L2 / 2, y: .1, rz: -.42 })); } for (const y of [.35, .9, 2.65]) g.lathe([[L2 + .03, y], [L2 + .07, y + .05], [L2 + .03, y + .1]], 12, 0x3f434e); g.box(.22, .28, .12, 0xb8862f, { x: 0, y: 1.32, z: L2 + .06, b: .03 }).ball(.12, 0x8a7bd0, { y: 3.35, e: .6, sy: 1.5 }); });
      e.halo = halo(0xffb060, 3.6, .3); e.halo.position.y = 1.2; G.add(e.halo); e.circ = w.circle(e.x, e.z, 1.35); break;
    }
    case 'cartel': M(G, mat(), g => g.box(.14, 1.3, .14, 0x5a3424, { rz: .05 }).box(1.05, .62, .1, 0x9a6a3c, { y: .72, z: .09, rz: -.04, j: .03 }).box(.7, .05, .03, 0x3a241a, { y: 1.1, z: .16 }).box(.55, .05, .03, 0x3a241a, { y: .97, z: .16, x: -.05 }).box(.64, .05, .03, 0x3a241a, { y: .84, z: .16 })); e.circ = w.circle(e.x, e.z, .3); break;
    case 'reja': case 'rejaJefe': {
      G.rotation.y = rot; const c = e.k === 'rejaJefe' ? 0x7a3a34 : 0x5d6470;
      e.move = M(G, mat(), g => { const n = Math.round(L / .4); for (let i = 0; i < n; i++) g.box(.11, 3.3, .11, c, { x: -L / 2 + (i + .5) * L / n, ry: PI / 4 }).cyl(0, .13, .35, 4, c, { x: -L / 2 + (i + .5) * L / n, y: 3.3 }); for (const y of [.5, 1.6, 2.7]) g.box(L, .14, .18, shade(c), { y }); if (e.k === 'rejaJefe') g.ball(.32, 0xe2d9c0, { y: 1.7, z: .15, d: 1, j: .03 }).box(.1, .1, .06, 0x120d14, { x: -.11, y: 1.7, z: .43 }).box(.1, .1, .06, 0x120d14, { x: .11, y: 1.7, z: .43 }).box(.24, .14, .2, 0xe2d9c0, { y: 1.32, z: .25 }); }); break;
    }
    case 'puertaRunas': {
      G.rotation.y = rot; e.move = M(G, mat(), g => { for (const s of [-1, 1]) { g.box(L / 2 - .04, 3.9, .55, z.wall2, { x: s * L / 4, b: .1 }).box(L / 2 - .4, 3.2, .7, z.trim, { x: s * L / 4, y: .3, b: .1, bb: .1 }); } });
      e.runes = [0, 1, 2].map(i => { const m = M(e.move, makeMat(), g => runeGeo(g, 0xb9a8ff, 0, .42, .42), 6); m.position.set((i - 1) * 1.2, i === 1 ? 2.6 : 1.9, 0); return m; }); break;
    }
    case 'telarana': G.rotation.y = rot; e.move = M(G, mat(), g => { const c = 0xe6e2ea, N = 9, H = 1.9; const P = i => [Math.cos(i / N * 2 * PI) * L * .56, H + Math.sin(i / N * 2 * PI) * 2.0]; for (let i = 0; i < N; i++) { const [x, y] = P(i); strip(g, 0, H, x, y, .045, c); for (let r = 1; r < 6; r++) { const a = P(i), b = P((i + 1) % N), k = r / 5.6, s = .93; strip(g, a[0] * k, H + (a[1] - H) * k, b[0] * k * s, H + (b[1] - H) * k * s, .03, c); } } for (let q = 0; q < 5; q++) g.ball(.16, 0xd8d4de, { x: Math.sin(q * 2.4) * L * .3, y: .8 + q * .5, j: .05, sy: 1.5 }); }); break;
    case 'grieta': case 'falso': {
      G.rotation.y = rot || (w.t(e.cx, e.cz - 1) === 0 && w.t(e.cx, e.cz + 1) === 0 ? PI / 2 : 0); const LL = L;
      e.move = M(G, mat(), g => { const R = g.rng; for (const s of [-1, 1]) g.at(0, 0, s * .62, s < 0 ? PI : 0, g => { let y = 0, row = 0; while (y < WALL_H - .3) { const n = LL * (row % 2 ? 1 : .5); for (let i = 0; i < n; i++) { const wd = LL / n; g.box(wd - .04, .78, .5, i % 2 ? z.wall2 : z.wall, { x: -LL / 2 + (i + .5) * wd, y, b: .05, bb: .04, j: e.k === 'grieta' ? .09 : .03 }); } y += .82; row++; } if (e.k === 'grieta') { const pts = [[-.1, .5], [.25, 1.1], [-.15, 1.7], [.3, 2.3], [0, 3.1]]; for (let i = 0; i < 4; i++) strip(g, ...pts[i], ...pts[i + 1], .1, 0x14101a, .3); strip(g, .25, 1.1, .8, 1.4, .07, 0x14101a, .3); strip(g, -.15, 1.7, -.8, 2.1, .07, 0x14101a, .3); strip(g, .3, 2.3, .8, 2.8, .06, 0x14101a, .3); } else g.box(.1, .5, .05, 0xffd98a, { y: 1.6, z: .26, rz: .8, e: .35 }).box(.1, .5, .05, 0xffd98a, { y: 1.6, z: .26, rz: -.8, e: .35 }); }); g.box(LL, .3, 1.7, z.trim, { y: WALL_H - .35 }); }); break;
    }
    case 'cristal': {
      G.position.y = y + (e.y - y); e.ty = G.position.y; const m = e.mt = makeMat(); e.move = M(G, m, g => { g.lathe([[0, -.7], [.34, -.1], [.34, .15], [0, .75]], 6, e.col, { v: .16, e: .25 }); }); M(G, mat(), g => { for (let i = 0; i < 3; i++) g.at(0, 0, 0, i * 2.09, g => g.box(.07, .5, .1, 0xd0a045, { z: .44, y: -.25, rx: .25 })); if (e.pole || e.y - y < 3.4) g.box(.16, e.y - y - .6, .16, 0x4a3b34, { y: -(e.y - y) }).box(.5, .15, .5, z.trim, { y: -(e.y - y) }); }); e.halo = halo(e.col, 2.4, .35); G.add(e.halo); e.r = .95; break;
    }
    case 'brasero': G.position.y = 0; e.ty = .95; M(G, mat(), g => { g.cyl(.42, .6, 9, 7, 0x5a4038, { y: -9.1, j: .1 }).box(1.3, .2, 1.3, 0x7a5a3e, { y: -.1 }).lathe([[.15, .1], [.12, .5], [.5, .85], [.55, 1]], 8, 0x4b4550); }); e.fire = M(G, mat(), g => g.lathe([[.12, 0], [.42, .25], [.24, .8], [0, 1.35]], 7, 0xff7a22, { e: 2.2, j: .06, y: .9 })); e.halo = halo(0xff8a3a, 6, .6); e.halo.position.y = 1.5; G.add(e.halo); e.fire.visible = e.halo.visible = false; e.r = 1.2; break;
    case 'hachon': {
      // hachón de pie (o sobre un pilar en el vacío) con su emblema tallado
      const pil = e.pillar; if (pil) G.position.y = 0; e.ty = (pil ? 0 : y) + 1.75; const c = pil ? 0x5a4a52 : z.wall;
      M(G, mat(), g => {
        if (pil) g.cyl(.5, .7, 9, 7, c, { y: -9.1, j: .1 }); g.box(1, .22, 1, z.trim, { b: .05 }).box(.72, .2, .72, c, { y: .22, b: .04 }).lathe([[.17, .4], [.13, .7], [.13, 1.15], [.22, 1.3]], 8, c); for (let i = 0; i < 6; i++) g.at(0, 1.3, 0, i / 6 * PI * 2, g => g.box(.05, .5, .035, 0x3b3540, { z: .2, rx: .28 }));
        g.lathe([[.2, 1.28], [.27, 1.36], [.22, 1.4]], 9, 0x4b4550).lathe([[.34, 1.62], [.37, 1.66], [.34, 1.7]], 9, 0x4b4550).rock(.17, 0x4a2f22, { y: 1.55 }).ball(.07, 0xff6a22, { y: 1.62, e: .9 });
        if (e.sym) g.at(0, .82, .2, e.ry || 0, g => { g.lathe([[.27, 0], [.29, .03], [.27, .07]], 12, 0x3a3440, { rx: PI / 2 }); symbol(g, e.sym); });
      });
      e.fire = M(G, mat(), g => g.lathe([[.1, 0], [.27, .2], [.18, .6], [0, 1.05]], 8, 0xff7a22, { e: 2.2, j: .05, y: 1.5 }).lathe([[.05, 0], [.15, .16], [.09, .42], [0, .66]], 7, 0xffd070, { e: 3, y: 1.56 })); e.fire.castShadow = false; e.halo = halo(0xff9440, 5.5, .6); e.halo.position.y = 2; G.add(e.halo); e.fire.visible = e.halo.visible = false; e.r = .95; if (!pil) e.circ = w.circle(e.x, e.z, .5); break;
    }
    case 'portal': {
      // Portón tematizado: el marco cuenta a qué calabozo lleva
      G.rotation.y = e.ry || 0; const T = e.theme, zz = ZONES[T]; M(G, share.pc ||= makeMat({ cut: true }), g => {
        const R = g.rng; for (const [w, h, q] of [[4.4, .18, 2.6], [3.6, .18, 2]]) g.box(w, h, q, zz.trim, { y: q > 2.3 ? 0 : .18, b: .05 });
        if (T === 'osario') { for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) g.limb([[0, .2], [.12, .27], [.42, .2], [.5, .25]], 7, 0xd9cfb6, { x: s * 1.5, y: .3 + i * .5 }); g.tube([[s * 1.5, 3.2, 0, .24], [s * 1.25, 4, 0, .2], [s * .6, 4.5, 0, .16]], 7, 0xcabf9f); } g.at(0, 4.35, .15, 0, g => { g.lathe([[.3, -.3], [.55, .1], [.5, .45], [.15, .7]], 9, 0xe2d8bd).box(.5, .26, .34, 0xd2c7aa, { y: -.42, z: .14 }); for (const q of [-1, 1]) g.box(.19, .2, .12, 0x120d14, { x: q * .2, y: .06, z: .46 }).cyl(0, .09, .5, 4, 0xd0a045, { x: q * .3, y: .62 }); g.cyl(0, .09, .65, 4, 0xd0a045, { y: .7 }); }); }
        if (T === 'pantano') { for (const s of [-1, 1]) { g.tube([[s * 1.8, 0, .1, .42], [s * 1.5, 1.5, 0, .28], [s * 1.55, 2.8, 0, .24], [s * .9, 4, 0, .2], [s * -.1, 4.35, .05, .1]], 8, 0x5a4630, { v: .1 }); g.tube([[s * 2.3, 0, .5, .2], [s * 1.7, .9, .15, .14], [s * 1.5, 1.8, .2, .05]], 6, 0x6a5238); for (let i = 0; i < 4; i++) g.at(s * (1.75 - i * .12), .9 + i * .75, .25, 0, g => g.lathe([[.32, -.02], [.26, .12], [0, .2]], 8, [0x58c46a, 0xb05ad6, 0x46a8c0][i % 3], { e: .6 })); } for (let i = 0; i < 6; i++) { const x = -1 + i * .4; g.tube([[x, 4.2, .1, .05], [x + .05, 3.7, .14, .05], [x, 3.2 + (i % 3) * .2, .1, .008]], 4, 0x6b9a3a); } }
        if (T === 'fragua') { for (const s of [-1, 1]) { g.box(.8, 3.6, .9, 0x4a3e42, { x: s * 1.6, y: .36, b: .08, j: .03 }); for (let y = 0; y < 4; y++) g.box(.92, .16, 1, 0x7a5a3a, { x: s * 1.6, y: .7 + y * .9 }).ball(.07, 0xd0a045, { x: s * 1.6, y: .78 + y * .9, z: .53 }); g.box(.5, .9, .1, 0xff6a1a, { x: s * 1.6, y: 1.2, z: .46, e: 1.6 }); } g.box(4.4, .7, 1.05, 0x5a4a4c, { y: 3.9, b: .1 }); g.at(0, 4.9, .1, .2, g => { g.lathe([[.62, -.12], [.62, .12]], 12, 0x8a663e, { rx: PI / 2 }).lathe([[.25, -.2], [.25, .2]], 8, 0xa8824a, { rx: PI / 2 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; g.box(.24, .24, .22, 0x8a663e, { x: Math.cos(a) * .72, y: Math.sin(a) * .72, rz: a, c: 1 }); } }); }
        if (T === 'vacio') { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const h = 2.2 + (i % 3) * .9; g.lathe([[.14, 0], [.26, h * .4], [.2, h * .8], [0, h]], 5, [0x9d86ea, 0xb79cff, 0x7a6ad0][i % 3], { x: s * (1.45 + (i % 2) * .42), z: (i - 2) * .22, y: .2, rz: -s * (i * .07 - .12), e: .5 }); } for (let i = 0; i < 7; i++) { const a = PI * (i + .5) / 7; g.rock(.24, 0x6a5f9a, { x: Math.cos(a) * 1.7, y: 3 + Math.sin(a) * 1.5 }); } }
      });
      e.mt = makeMat({ cut: true }); const disc = M(G, e.mt, g => { const c = new THREE.Color(e.col), N = 26; for (let r = 0; r < 4; r++) for (let i = 0; i < N; i++) { const a = i / N * 6.283 + r * .45, b = a + .2, q0 = .1 + r * .27, q1 = q0 + .3, k = .35 + ((i + r * 2) % 4) * .24; g.poly([[Math.cos(a) * q0, Math.sin(a) * q0, 0], [Math.cos(b) * q0, Math.sin(b) * q0, 0], [Math.cos(b + .35) * q1, Math.sin(b + .35) * q1, 0], [Math.cos(a + .35) * q1, Math.sin(a + .35) * q1, 0]], [[0, 1, 2, 3], [3, 2, 1, 0]], c.clone().multiplyScalar(k).getHex(), { e: .3, v: .05 }); } }); disc.castShadow = false; disc.scale.set(1, 1.5, 1); disc.position.set(0, 2.15, 0); const sw = new THREE.Group(); G.add(sw); sw.add(disc); e.swirl = disc; e.halo = halo(e.col, 6.5, .3); e.halo.position.set(0, 2.1, .4); G.add(e.halo); e.circ = w.circle(e.x, e.z, 1); break;
    }
    case 'campana': {
      const k = e.size, H = 1.9 + k * .9, cr = w.zone[w.i(e.cx, e.cz)] === 'vacio', fr = cr ? 0x6a5f9a : 0xd9cfb6, bz = cr ? 0xb79cff : 0xb8862f; M(G, mat(), g => { g.box(1.5 + k * .9, .2, 1.1, z.trim, { b: .05 }); for (const s of [-1, 1]) g.tube([[s * (.55 + k * .42), .15, 0, .16], [s * (.6 + k * .46), H * .55, 0, .11], [s * (.4 + k * .4), H, 0, .13]], 6, fr); g.tube([[-.5 - k * .5, H, 0, .1], [0, H + .16, 0, .13], [.5 + k * .5, H, 0, .1]], 6, fr); });
      const sw = e.swing = new THREE.Group(); sw.position.y = H + .05; G.add(sw); e.mt = makeMat(); M(sw, e.mt, g => { g.lathe([[.55, -1.3], [.58, -1.2], [.42, -.95], [.34, -.5], [.2, -.22], [.06, -.12]].map(([r, y]) => [r * k, y * k]), 12, bz, { e: cr ? .4 : .06 }).lathe([[.5, -1.28], [.3, -.9], [.1, -.4]].map(([r, y]) => [r * k, y * k]).reverse(), 12, shade(bz)).ball(.11 * k, 0x3b3540, { y: -1.32 * k }).cyl(.03, .03, .2, 5, 0x3b3540, { y: -.15 }); g.lathe([[.475 * k, -1.06 * k], [.49 * k, -1.0 * k], [.455 * k, -.94 * k]], 12, 0xf0cf7a); }); e.halo = halo(cr ? 0xb79cff : 0xffd35a, 3.4 * k, .12); e.halo.position.y = H - .7 * k; G.add(e.halo); e.circ = w.circle(e.x, e.z, .55 + k * .2); break;
    }
    case 'puenteLuz': {
      G.position.set(0, 0, 0); e.mt = makeMat(); if (e.seta || e.cris) { e.tiles = M(G, e.mt, g => { const R = g.rng; for (const [x, zz] of e.cells) { const X = x * 2 + 1, Z = zz * 2 + 1; if (e.seta) { g.cyl(.2, .34, 1.2, 7, 0xd8cfa8, { x: X, z: Z, y: -1.3 }).lathe([[1.04, -.22], [1.1, -.1], [.9, .0], [0, .06]], 11, [0x58c46a, 0x46a8c0, 0x7ad65a][(x + zz) % 3], { x: X, z: Z, e: .45, j: .03 }); for (let i = 0; i < 5; i++) g.ball(.1, 0xf4f0c8, { x: X + Math.cos(i * 1.9) * .55, z: Z + Math.sin(i * 1.9) * .55, y: .02, d: 1, sy: .4, e: .8 }); } else { g.lathe([[.1, -1.1], [.7, -.35], [1.02, -.08], [.95, 0]], 6, [0x9d86ea, 0xb79cff][(x + zz) % 2], { x: X, z: Z, ry: R(), e: .55, j: .04 }); } } }); G.visible = false; break; }
      e.tiles = M(G, e.mt, g => { for (const [x, zz] of e.cells) { g.box(1.86, .22, 1.86, 0xc98a4a, { x: x * 2 + 1, z: zz * 2 + 1, y: -.2, b: .05, bb: .05, e: .16 }); for (const s of [0, 1]) g.at(x * 2 + 1, .02, zz * 2 + 1, PI / 4 + s * PI / 2, g => g.box(.09, .02, 1.5, 0xffc060, { e: 1 })); g.box(.5, .03, .5, 0xffd890, { x: x * 2 + 1, z: zz * 2 + 1, y: .02, ry: PI / 4, e: 1.1 }); } }); G.visible = false; break;
    }
    case 'poste': M(G, mat(), g => g.box(.55, .3, .55, z.trim, { b: .05 }).box(.24, 2.1, .24, 0x5a3a28, { y: .2, tx: .8, tz: .8 }).box(.42, .14, .42, 0xd0a045, { y: 2.2 })); { const r = new THREE.Mesh(share.ring ||= ringGeo(), mat()); r.position.y = 2.62; r.castShadow = true; G.add(r); e.ring = r; } break;
  }
  return G;
}
/** Emblemas de los hachones, en relieve sobre el medallón. */
function symbol(g, k) {
  const c = 0xe8d6a8, o = { z: .1, e: .12 };
  if (k === 'luna') g.slab(Array.from({ length: 9 }, (_, i) => { const a = -2.1 + i * .525; return [Math.cos(a + PI) * .19, Math.sin(a + PI) * .19]; }).concat(Array.from({ length: 7 }, (_, i) => { const a = 1.75 - i * .583; return [Math.cos(a + PI) * .13 + .075, Math.sin(a + PI) * .14]; })), .05, c, o);
  if (k === 'espada') g.slab([[-.028, -.06], [.028, -.06], [.028, .14], [0, .21], [-.028, .14]], .05, c, o).box(.17, .035, .05, c, { ...o, y: -.09 }).box(.035, .1, .05, c, { ...o, y: -.19 });
  if (k === 'corona') g.slab([[-.17, -.12], [.17, -.12], [.19, .12], [.085, .01], [0, .16], [-.085, .01], [-.19, .12]], .05, c, o);
  if (k === 'calavera') { g.lathe([[.1, -.06], [.16, .02], [.14, .12], [.05, .18]], 9, c, { ...o, sz: .35 }).box(.15, .1, .05, c, { ...o, y: -.16 }); for (const s of [-1, 1]) g.box(.065, .07, .04, 0x120d14, { x: s * .06, y: .0, z: .15 }); }
}
const shade = c => new THREE.Color(c).multiplyScalar(.75).getHex();
function strip(g, x, y, a, b, w, c, z = 0) { const l = Math.hypot(a - x, b - y); g.box(w, l, .05, c, { x, y, z, rz: -Math.atan2(a - x, b - y), e: z ? 0 : .12 }); }
function ringGeo() { const g = new Geo(mulberry(2)); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.box(.09, .2, .09, 0xffc53a, { x: Math.cos(a) * .27, y: Math.sin(a) * .27, rz: a, c: 1, e: .5 }); } return g.build(); }
