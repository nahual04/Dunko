// Laberinto: rejilla con alturas, rampas y vacío; mallas por bloques; mapa de la campaña y generador del Versus.
import * as THREE from 'three';
import { Geo, makeMat, mulberry, haloTexture, clamp } from './geo.js';
import { ZONES } from './data.js';
import { runeGeo } from './scenes.js';

export const CELL = 2, WALL_H = 4.2;
const PI = Math.PI, CH = 10;
const SOLID = 0, FLOOR = 1, VOID = 2, LAVA = 3;

export class World {
  constructor(W, H, seed = 1) {
    this.W = W; this.H = H; this.seed = seed; this.rng = mulberry(seed);
    this.type = new Uint8Array(W * H); this.h = new Float32Array(W * H); this.zone = new Array(W * H); this.room = new Int16Array(W * H).fill(-1);
    this.ramp = new Map(); this.block = new Map(); this.rooms = []; this.torches = []; this.props = []; this.circles = new Map(); this.ents = []; this.spawns = []; this.taken = new Set();
    this.group = new THREE.Group();
  }
  i(x, z) { return z * this.W + x; }
  in(x, z) { return x >= 0 && z >= 0 && x < this.W && z < this.H; }
  t(x, z) { return this.in(x, z) ? this.type[z * this.W + x] : 0; }
  /** Sala rectangular de celdas [x0..x1] x [z0..z1]. */
  rect(x0, z0, x1, z1, h, zone, o = {}) {
    let id = -1;
    if (o.room !== false) { id = this.rooms.length; this.rooms.push({ id, x0, z0, x1, z1, h, zone, name: o.name, boss: o.boss, seen: false, secret: o.secret }); }
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const i = this.i(x, z); this.type[i] = o.type ?? FLOOR; this.h[i] = h; this.zone[i] = zone; this.room[i] = id < 0 ? (o.of ?? this.room[i]) : id; }
    return id;
  }
  /** Rampa: h0 en el lado inicial y h1 en el final según el eje dir ('x' | 'z'). */
  stairs(x0, z0, x1, z1, dir, h0, h1) {
    const n = dir === 'x' ? x1 - x0 + 1 : z1 - z0 + 1;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const k = dir === 'x' ? x - x0 : z - z0, a = h0 + (h1 - h0) * k / n, b = h0 + (h1 - h0) * (k + 1) / n, i = this.i(x, z);
      if (!this.type[i]) { this.type[i] = FLOOR; } this.h[i] = (a + b) / 2; this.ramp.set(i, { dir, a, b });
    }
  }
  ground(x, z) {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); if (!this.in(cx, cz)) return 0;
    const i = cz * this.W + cx, r = this.ramp.get(i); if (!r) return this.h[i];
    const f = r.dir === 'x' ? x / CELL - cx : z / CELL - cz; return r.a + (r.b - r.a) * f;
  }
  cell(x, z) { return this.i(Math.floor(x / CELL), Math.floor(z / CELL)); }
  open(x, z, y) {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    if (this.t(cx, cz) !== FLOOR || this.block.has(cz * this.W + cx)) return false;
    return Math.abs(this.ground(x, z) - y) < .75;
  }
  fits(x, z, y, r) { const q = r * .75; return this.open(x + r, z, y) && this.open(x - r, z, y) && this.open(x, z + r, y) && this.open(x, z - r, y) && this.open(x + q, z + q, y) && this.open(x - q, z + q, y) && this.open(x + q, z - q, y) && this.open(x - q, z - q, y); }
  /** Mueve un círculo con deslizamiento. */
  move(p, dx, dz, r) {
    const n = Math.ceil(Math.hypot(dx, dz) / .3) || 1; dx /= n; dz /= n; let hit = false;
    for (let k = 0; k < n; k++) {
      const y = this.ground(p.x, p.z);
      if (this.fits(p.x + dx, p.z, y, r)) p.x += dx; else hit = true;
      if (this.fits(p.x, p.z + dz, this.ground(p.x, p.z), r)) p.z += dz; else hit = true;
      const cx = Math.floor(p.x / CELL), cz = Math.floor(p.z / CELL);
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const L = this.circles.get(this.i(cx + a, cz + b)); if (L) for (const c of L) { const ox = p.x - c.x, oz = p.z - c.z, d = Math.hypot(ox, oz), m = r + c.r; if (d < m && d > 1e-4) { const nx = c.x + ox / d * m, nz = c.z + oz / d * m; if (this.fits(nx, nz, this.ground(p.x, p.z), r * .8)) { p.x = nx; p.z = nz; } hit = true; } } }
    }
    return hit;
  }
  circle(x, z, r) { const i = this.cell(x, z), c = { x, z, r }; if (!this.circles.has(i)) this.circles.set(i, []); this.circles.get(i).push(c); return c; }
  uncircle(c) { const L = this.circles.get(this.cell(c.x, c.z)); if (L) L.splice(L.indexOf(c), 1); }
  /** ¿Un proyectil a altura y choca aquí? */
  solidAt(x, z, y) {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), t = this.t(cx, cz);
    if (t === SOLID) return true; const i = cz * this.W + cx; if (this.block.has(i) && this.block.get(i).solid) return true;
    return t === FLOOR && y < this.ground(x, z);
  }
  los(ax, ay, az, bx, by, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .5);
    for (let k = 1; k < n; k++) { const f = k / n; if (this.solidAt(ax + (bx - ax) * f, az + (bz - az) * f, ay + (by - ay) * f)) return false; }
    return true;
  }
  /** Camino en celdas por búsqueda en anchura; devuelve el siguiente punto a seguir. */
  path(ax, az, bx, bz, cap = 2600) {
    const s = this.cell(ax, az), g = this.cell(bx, bz); if (s === g) return [{ x: bx, z: bz }];
    const W = this.W, prev = this._prev ||= new Int32Array(W * this.H), mark = this._mark ||= new Int32Array(W * this.H), id = this._mid = (this._mid || 0) + 1, q = [s]; mark[s] = id; prev[s] = -1; let f = 0, ok = false;
    const edge = (i, d) => { const r = this.ramp.get(i); if (!r) return this.h[i]; if (r.dir === 'x') return d === 1 ? r.b : d === -1 ? r.a : (r.a + r.b) / 2; return d === W ? r.b : d === -W ? r.a : (r.a + r.b) / 2; };
    while (f < q.length && f < cap) {
      const c = q[f++]; if (c === g) { ok = true; break; }
      for (const d of [1, -1, W, -W]) { const n = c + d; if (n < 0 || n >= this.type.length || mark[n] === id || this.type[n] !== FLOOR || this.block.has(n)) continue; if (Math.abs(edge(c, d) - edge(n, -d)) > .5) continue; mark[n] = id; prev[n] = c; q.push(n); }
    }
    if (!ok) return null; const P = []; let c = g; while (c !== s && c >= 0) { P.push({ x: (c % W + .5) * CELL, z: ((c / W | 0) + .5) * CELL }); c = prev[c]; } return P.reverse();
  }

  /* ------- decoración ------- */
  torch(x, z, dir, col) { this.torches.push({ x, z, dir, col }); }
  prop(k, x, z, o = {}) { this.props.push({ k, x, z, ...o }); }
  ent(k, x, z, o = {}) { const e = { k, x: (x + .5) * CELL, z: (z + .5) * CELL, cx: x, cz: z, ...o }; this.ents.push(e); this.taken.add(this.i(x, z)); return e; }
  spawn(kind, x, z, o = {}) { this.spawns.push({ kind, x: (x + .5) * CELL, z: (z + .5) * CELL, ...o }); }
  wallCells(r) { const L = []; for (let x = r.x0; x <= r.x1; x++) { L.push([x, r.z0, 0, -1], [x, r.z1, 0, 1]); } for (let z = r.z0; z <= r.z1; z++) { L.push([r.x0, z, -1, 0], [r.x1, z, 1, 0]); } return L.filter(([x, z, a, b]) => this.t(x, z) === FLOOR && this.t(x + a, z + b) === SOLID && !this.ramp.has(this.i(x, z))); }
  /** Antorchas, estandartes y trastos pegados a los muros de cada sala. */
  furnish(r, { every = 5, clutter = .3, set = 'cripta' } = {}) {
    const R = this.rng, L = this.wallCells(r); let k = Math.floor(R() * 2);
    for (const [x, z, a, b] of L) {
      const i = this.i(x, z); k++;
      const wx = (x + .5 + a * .5) * CELL, wz = (z + .5 + b * .5) * CELL, ry = Math.atan2(-a, -b);
      if (k % every === 0 && (b ? x - r.x0 > 0 && x < r.x1 : z > r.z0 && z < r.z1)) { this.torches.push({ x: wx - a * .22, z: wz - b * .22, ry, y: this.h[i] + 2.3 }); continue; }
      if (k % every === Math.floor(every / 2) && set !== 'madera') this.prop(set === 'lab' ? 'nada' : 'estandarte', wx - a * .1, wz - b * .1, { ry });
      if (this.taken.has(i) || this.nearDoor(x, z)) continue;
      if (R() < clutter) {
        const sets = { cripta: ['barril', 'cajas', 'urna', 'escombro', 'huesos', 'sarcofago', 'escombro'], lab: ['estante', 'estante', 'mesa', 'cajas', 'frascos', 'barril', 'escombro'], madera: ['cajas', 'barril', 'lanzas'], santuario: ['cristal', 'urna', 'escombro', 'cristal', 'velas'], celda: ['paja', 'huesos', 'escombro', 'barril'] };
        const s = sets[set], K = s[Math.floor(R() * s.length)]; this.prop(K, wx - a * (K === 'sarcofago' ? .95 : .62), wz - b * (K === 'sarcofago' ? .95 : .62), { ry }); this.taken.add(i);
      }
    }
    for (let n = (r.x1 - r.x0) * (r.z1 - r.z0) / 26; n > 0; n--) { const x = r.x0 + 1 + Math.floor(R() * (r.x1 - r.x0 - 1)), z = r.z0 + 1 + Math.floor(R() * (r.z1 - r.z0 - 1)); if (this.t(x, z) === FLOOR && !this.taken.has(this.i(x, z))) this.prop(['grava', 'huesitos', 'grava'][Math.floor(R() * 3)], (x + R()) * CELL, (z + R()) * CELL, { ry: R() * 6 }); }
  }
  nearDoor(x, z) { const id = this.room[this.i(x, z)]; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (this.t(x + a, z + b) === FLOOR && (this.room[this.i(x + a, z + b)] !== id || this.ramp.has(this.i(x + a, z + b)))) return true; return false; }

  /** Busca sitio para la tienda y tres antorchas sin estorbar el paso. */
  campLayout(e) {
    const y = this.ground(e.x, e.z), free = (x, z, r) => { for (let k = 0; k < 9; k++) { const a = k * PI / 4, d = k === 8 ? 0 : r, i = this.cell(x + Math.cos(a) * d, z + Math.sin(a) * d); if (this.type[i] !== FLOOR || this.ramp.has(i) || Math.abs(this.h[i] - y) > .05 || this.block.has(i)) return false; } return !this.ents.some(q => q !== e && Math.hypot(q.x - x, q.z - z) < r + 1.5) && !this.props.some(p => SOLIDP[p.k] && !p.ghost && Math.hypot(p.x - x, p.z - z) < r + SOLIDP[p.k] + .15) && !this.spawns.some(s => Math.hypot(s.x - x, s.z - z) < r + .5) && !(this.start && Math.hypot(this.start.x - x, this.start.z - z) < r + 1); };
    let best = -1; for (let k = 0; k < 16; k++) { const a = k * PI / 8, x = e.x + Math.sin(a) * 2.6, z = e.z + Math.cos(a) * 2.6; if (!free(x, z, .85)) continue; let n = 0; for (let d = 1; d < 3; d++) for (let q = -1; q < 2; q++) if (this.type[this.cell(e.x + Math.sin(a + q * .5) * (2.6 + d * 1.6), e.z + Math.cos(a + q * .5) * (2.6 + d * 1.6))] !== FLOOR) n++; const door = this.nearDoor(Math.floor(x / CELL), Math.floor(z / CELL)) ? 6 : 0; if (n + 1 - door > best) { best = n + 1 - door; e.tent = [x, z, a + PI]; } }
    e.posts = []; for (const [k, d] of [[1.05, 2.2], [-1.05, 2.2], [2.6, 1.9], [-2.6, 1.9], [PI, 1.8], [0, 1.8]]) { const a = (e.tent ? e.tent[2] - PI : 0) + k, x = e.x + Math.sin(a) * d, z = e.z + Math.cos(a) * d; if (e.posts.length < 3 && free(x, z, .25) && !(e.tent && Math.hypot(x - e.tent[0], z - e.tent[1]) < 1.35)) e.posts.push([x, z]); }
    if (e.tent) { const [x, z] = e.tent; this.circle(x, z, .8); this.taken.add(this.cell(x, z)); }
  }

  /* ------- construcción de mallas ------- */
  build() {
    this.spans = new Set(this.ents.filter(e => e.k === 'puenteLuz').flatMap(e => e.cells.map(([x, z]) => this.i(x, z)))); // sin barandilla donde nace un puente
    for (const e of this.ents) if (e.k === 'hoguera') { this.campLayout(e); const y = this.ground(e.x, e.z); this.torches.push({ x: e.x, z: e.z, y: y + .3, bare: 1, rad: 9, pow: 2.2, fs: 1.5 }); for (const [x, z] of e.posts) this.torches.push({ x, z, y: y + 1.72, bare: 1, rad: 6, pow: 1.1, fs: .8 }); }
    const { W, H } = this, mat = this.mat = makeMat({ cut: true }), R = mulberry(this.seed + 5);
    for (const t of this.torches) { const i = this.cell(t.x, t.z); t.y ??= this.h[i] + 2.3; t.c = new THREE.Color(t.col ?? ZONES[this.zone[i] || 'azul'].torch); t.rad ??= 9; }
    this.tgrid = new Map(); for (const t of this.torches) { const cx = Math.floor(t.x / 10), cz = Math.floor(t.z / 10); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = (cx + a) + ',' + (cz + b); if (!this.tgrid.has(k)) this.tgrid.set(k, []); this.tgrid.get(k).push(t); } }
    for (let cz = 0; cz < H; cz += CH) for (let cx = 0; cx < W; cx += CH) {
      const g = new Geo(R); let any = false;
      for (let z = cz; z < Math.min(H, cz + CH); z++) for (let x = cx; x < Math.min(W, cx + CH); x++) any = this.cellGeo(g, x, z, R) || any;
      for (const p of this.props) { const x = Math.floor(p.x / CELL), z = Math.floor(p.z / CELL); if (x >= cx && x < cx + CH && z >= cz && z < cz + CH && !p.done) { p.done = 1; any = true; const zn = ZONES[this.zone[this.i(x, z)] || this.nearZone(x, z)]; g.at(p.x, p.y ?? this.ground(p.x, p.z), p.z, p.ry || 0, g => PROPS[p.k]?.(g, zn, R, p), p.s || 1); if (SOLIDP[p.k] && !p.ghost) this.circle(p.x, p.z, SOLIDP[p.k] * (p.s || 1)); } }
      for (const t of this.torches) { const x = Math.floor(t.x / CELL), z = Math.floor(t.z / CELL); if (!t.done && !t.bare && x >= cx && x < cx + CH && z >= cz && z < cz + CH) { t.done = 1; any = true; g.at(t.x, t.y, t.z, t.ry || 0, g => { g.box(.08, .5, .08, 0x5a3424, { y: -.5, z: .08, rx: .3 }).lathe([[.05, -.05], [.12, .1]], 6, 0x3b3540, { z: .2 }).box(.2, .3, .06, 0x3b3540, { y: -.5 }); }); } }
      if (!any || g.empty) continue;
      this.bake(g); const m = new THREE.Mesh(g.build(), mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m);
    }
    this.fx(); return this;
  }
  nearZone(x, z) { for (let r = 1; r < 4; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (this.in(x + a, z + b) && this.zone[this.i(x + a, z + b)]) return this.zone[this.i(x + a, z + b)]; return 'azul'; }
  /** Hornea la luz de antorchas en el canal glow, con sombra por línea de visión. */
  bake(g) {
    const P = g.P, C = g.C, G = g.G;
    for (let i = 0; i < P.length; i += 9) {
      const mx = (P[i] + P[i + 3] + P[i + 6]) / 3, my = (P[i + 1] + P[i + 4] + P[i + 7]) / 3, mz = (P[i + 2] + P[i + 5] + P[i + 8]) / 3;
      const L = this.tgrid.get(Math.floor(mx / 10) + ',' + Math.floor(mz / 10)); if (!L) continue;
      const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      for (const t of L) {
        const d2 = (t.x - mx) ** 2 + (t.z - mz) ** 2; if (d2 > t.rad * t.rad) continue;
        if (d2 > 1 && !this.losT(t.x, t.z, mx + nx * .3, mz + nz * .3)) continue;
        for (let k = 0; k < 9; k += 3) {
          const dx = t.x - P[i + k], dy = t.y - P[i + k + 1], dz = t.z - P[i + k + 2], d = Math.hypot(dx, dy, dz); if (d > t.rad) continue;
          const nl = clamp((dx * nx + dy * ny + dz * nz) / (d || 1) * .8 + .2, 0, 1), f = (1 - d / t.rad) ** 2 * nl * (t.pow || 1.9);
          G[i + k] += C[i + k] * t.c.r * f; G[i + k + 1] += C[i + k + 1] * t.c.g * f; G[i + k + 2] += C[i + k + 2] * t.c.b * f;
        }
      }
    }
  }
  losT(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .8); for (let k = 1; k < n; k++) { const f = k / n; if (this.t(Math.floor((ax + (bx - ax) * f) / CELL), Math.floor((az + (bz - az) * f) / CELL)) === SOLID) return false; } return true; }
  /** Luz de antorcha en un punto, para teñir personajes. */
  light(x, y, z, out) { out.setRGB(0, 0, 0); const L = this.tgrid.get(Math.floor(x / 10) + ',' + Math.floor(z / 10)); if (L) for (const t of L) { const d = Math.hypot(t.x - x, t.y - y, t.z - z); if (d < t.rad) { const f = (1 - d / t.rad) ** 2 * 1.1; out.r += t.c.r * f; out.g += t.c.g * f; out.b += t.c.b * f; } } return out; }

  cellGeo(g, x, z, R) {
    const i = this.i(x, z), t = this.type[i], X = x * CELL, Z = z * CELL, Q = Z_(this.zone[i]);
    if (t === SOLID) {
      let lo = Infinity, hi = -Infinity, near = null; const N = [[1, 0], [-1, 0], [0, 1], [0, -1]], face = [];
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (this.t(x + a, z + b)) { const n = this.i(x + a, z + b); hi = Math.max(hi, this.type[n] === FLOOR ? this.h[n] : 0); near ||= this.zone[n]; }
      if (!near) return false; const c = Z_(near), top = hi + WALL_H;
      for (const [a, b] of N) if (this.t(x + a, z + b)) face.push([a, b, this.t(x + a, z + b) === FLOOR ? Math.min(this.h[this.i(x + a, z + b)], this.ramp.get(this.i(x + a, z + b))?.a ?? 99, this.ramp.get(this.i(x + a, z + b))?.b ?? 99) : near === 'madera' ? -9 : -1.2, this.t(x + a, z + b)]);
      for (const [a, b, y0] of face) g.at(X + 1 + a * .86, 0, Z + 1 + b * .86, Math.atan2(a, b), g => {
        let y = y0, row = 0; const rough = near === 'madera';
        if (!rough) { g.box(2, .42, .5, c.trim, { y, b: .07, v: .05 }); y += .42; }
        while (y < top - .45) {
          const h = rough ? 1.5 + R() * .8 : .78 + (row % 2) * .1, hh = Math.min(h, top - .4 - y), n = rough ? 1 : (row + x + z) % 2 ? 2 : 1;
          for (let k = 0; k < n; k++) { const w = 2 / n; g.box(w - .035, hh - .035, .34 + R() * .1, R() < .3 ? c.wall2 : c.wall, { nb: 2, x: (k + .5) * w - 1, y, b: .05, bb: .04, j: rough ? .3 : .03, v: .07 }); }
          y += hh; row++;
        }
        g.box(2, .4, .62, c.trim, { y: top - .42, b: .06, bb: .06, v: .05 });
      });
      g.poly([[X, top - .03, Z], [X, top - .03, Z + 2], [X + 2, top - .03, Z + 2], [X + 2, top - .03, Z]], [[0, 1, 2, 3]], shadeHex(c.wall2, .42), { v: .03 });
      return true;
    }
    if (t === LAVA) return false;
    if (t === VOID) return false;
    const h = this.h[i], ramp = this.ramp.get(i);
    if (ramp) {
      const n = 4; for (let k = 0; k < n; k++) { const y = ramp.a + (ramp.b - ramp.a) * (k + .5) / n, lo = Math.min(ramp.a, ramp.b) - .6; const o = ramp.dir === 'x' ? [X + (k + .5) * .5, Z + 1, .5, 2] : [X + 1, Z + (k + .5) * .5, 2, .5]; g.box(o[2] - .01, y - lo, o[3] - .01, k % 2 ? Q.floor : Q.trim, { x: o[0], z: o[1], y: lo, b: .05, v: .05 }); }
      // barandilla inclinada en los costados libres
      for (const s of [-1, 1]) { const nx = ramp.dir === 'x' ? x : x + s, nz = ramp.dir === 'x' ? z + s : z, ni = this.i(nx, nz); if (this.t(nx, nz) && !this.ramp.has(ni)) { const L = Math.hypot(2, ramp.b - ramp.a), a = Math.atan2(ramp.b - ramp.a, 2), px = ramp.dir === 'x' ? X + 1 : X + 1 + s * .88, pz = ramp.dir === 'x' ? Z + 1 + s * .88 : Z + 1; g.box(ramp.dir === 'x' ? L : .26, .5, ramp.dir === 'x' ? .26 : L, Q.trim, { x: px, z: pz, y: h - .1, rz: ramp.dir === 'x' ? a : 0, rx: ramp.dir === 'x' ? 0 : -a, b: .06 }); const base = Math.min(this.h[ni], h) - .3; g.box(ramp.dir === 'x' ? 2 : .2, h - base + .05, ramp.dir === 'x' ? .2 : 2, Q.wall, { x: px, z: pz, y: base }); } }
      return true;
    }
    if (this.zone[i] === 'madera') {
      // plataforma de tablas irregulares sobre postes
      const dir = (this.t(x + 1, z) === FLOOR || this.t(x - 1, z) === FLOOR) && !(this.t(x, z + 1) === FLOOR && this.t(x, z - 1) === FLOOR);
      for (let k = 0; k < 4; k++) { const o = -.75 + k * .5, L = 2.05 + R() * .7; g.box(dir ? .44 : L, .12, dir ? L : .44, [Q.floor, Q.floor2, 0xb8915f, 0x7a5a3e][Math.floor(R() * 4)], { x: X + 1 + (dir ? o : (R() - .5) * .3), z: Z + 1 + (dir ? (R() - .5) * .3 : o), y: h - .12 - R() * .05, ry: (R() - .5) * .16, rz: (R() - .5) * .03, v: .1, j: .03 }); }
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = this.t(x + a, z + b); if (n === VOID) { const px = X + 1 + a * .95, pz = Z + 1 + b * .95; g.box(.2, 9, .2, 0x4a3228, { x: px + b * .7, z: pz + a * .7, y: h - 8.6, j: .1, rx: (R() - .5) * .06 }); g.box(.13, .85 + R() * .5, .13, 0x7a5236, { x: px - b * .6, z: pz - a * .6, y: h, rx: (R() - .5) * .3, rz: (R() - .5) * .3, tx: .2, tz: .2 }); if (R() < .75) g.box(a ? .08 : 2.1, .1, a ? 2.1 : .08, 0x6b452c, { x: px, z: pz, y: h + .55, rx: a ? (R() - .5) * .16 : 0, rz: b ? (R() - .5) * .16 : 0 }); } }
      g.box(2, .16, .16, 0x4a3228, { x: X + 1, z: Z + .3, y: h - .32 }).box(2, .16, .16, 0x4a3228, { x: X + 1, z: Z + 1.7, y: h - .32 });
      return true;
    }
    // losas
    const rnd = R(), s = (x, z, w, d) => g.box(w - .05, .16, d - .05, R() < .35 ? Q.floor2 : Q.floor, { nb: 1, x: X + x + w / 2, z: Z + z + d / 2, y: h - .16 - R() * .05, b: .045, j: .02, v: .07, rx: (R() - .5) * .018, rz: (R() - .5) * .018 });
    if (rnd < .3) s(0, 0, 2, 2); else if (rnd < .5) { s(0, 0, 1.1, 2); s(1.1, 0, .9, 2); } else if (rnd < .7) { s(0, 0, 2, .9); s(0, .9, 2, 1.1); } else if (rnd < .88) { s(0, 0, 1.2, 1.1); s(1.2, 0, .8, 1.1); s(0, 1.1, .8, .9); s(.8, 1.1, 1.2, .9); } else { s(0, 0, 1.2, 2); s(1.2, 0, .8, 1); s(1.2, 1, .8, 1); }
    g.poly([[X, h - .13, Z], [X, h - .13, Z + 2], [X + 2, h - .13, Z + 2], [X + 2, h - .13, Z]], [[0, 1, 2, 3]], shadeHex(Q.floor2, .4));
    // desniveles: muro de contención y balaustrada
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nt = this.t(x + a, z + b); if (!nt) continue; const ni = this.i(x + a, z + b), low = nt === FLOOR ? this.h[ni] : nt === LAVA ? -1.2 : -8; const rp = this.ramp.get(ni);
      if (rp && rp.dir === (a ? 'x' : 'z')) continue; if (h - low < .5) continue;
      g.at(X + 1 + a * .86, 0, Z + 1 + b * .86, Math.atan2(a, b), g => {
        for (let y = low; y < h - .25; y += .7) g.box(1.98, Math.min(.68, h - .22 - y), .3, R() < .3 ? Q.wall2 : Q.wall, { nb: 2, y, b: .04, j: .02 });
        g.box(2.02, .22, .46, Q.trim, { y: h - .22, b: .04 });
        if (this.zone[i] !== 'piedra' && !(rp) && !this.spans?.has(ni)) { g.box(2, .13, .3, Q.trim, { y: h + .62, b: .03 }).box(2, .1, .26, Q.trim, { y: h }); for (let k = -1; k < 2; k++) g.lathe([[.07, 0], [.12, .14], [.06, .32], [.1, .52]], 6, Q.wall, { x: k * .66, y: h + .1 }); if ((x + z) % 3 === 0) g.box(.36, .92, .36, Q.trim, { x: .82, y: h, b: .06 }).box(.44, .12, .44, Q.wall, { x: .82, y: h + .92, b: .04 }); }
      });
    }
    return true;
  }

  /** Llamas, halos y lava. */
  fx() {
    const n = this.torches.length, g = new Geo(mulberry(3)); g.lathe([[.03, 0], [.13, .13], [.08, .3], [0, .5]], 5, 0xffb04a, { e: 3.2, j: .02 });
    this.flames = new THREE.InstancedMesh(g.build(), makeMat(), Math.max(1, n)); this.flames.frustumCulled = false; this.group.add(this.flames);
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3); this.fp = [];
    this.torches.forEach((t, i) => { const s = Math.sin(t.ry || 0), c = Math.cos(t.ry || 0), x = t.x + (t.bare ? 0 : s * .2), z = t.z + (t.bare ? 0 : c * .2), y = t.y + (t.bare ? 0 : .08); this.fp.push([x, y, z, t.bare && t.noflame ? 0 : t.fs || 1]); pos.set([x, y + .2, z], i * 3); col.set([t.c.r, t.c.g, t.c.b], i * 3); });
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.halos = new THREE.Points(pg, new THREE.PointsMaterial({ size: 3.4, map: haloTexture(), vertexColors: true, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); this.halos.frustumCulled = false; this.group.add(this.halos);
    const lg = new Geo(mulberry(8)); for (let z = 0; z < this.H; z++) for (let x = 0; x < this.W; x++) if (this.type[this.i(x, z)] === LAVA) lg.poly([[x * 2, 0, z * 2], [x * 2, 0, z * 2 + 2], [x * 2 + 2, 0, z * 2 + 2], [x * 2 + 2, 0, z * 2], [x * 2 + 1, .1, z * 2 + 1]], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], [0xff5a1a, 0xff7a22, 0xe8400f][(x * 7 + z * 3) % 3], { y: -.75, e: .7, v: .16 });
    if (!lg.empty) { this.lava = new THREE.Mesh(lg.build(), makeMat()); this.group.add(this.lava); }
  }
  tick(t, px, pz) {
    const m = this._m ||= new THREE.Matrix4(), q = this._q ||= new THREE.Quaternion(), e = this._e ||= new THREE.Euler(), p = this._p ||= new THREE.Vector3(), s = this._s ||= new THREE.Vector3();
    this.fp.forEach(([x, y, z, k], i) => { if (Math.abs(x - px) > 40 || Math.abs(z - pz) > 40) return; const f = Math.sin(t * 11 + i * 2.3) * .12 + Math.sin(t * 17 + i) * .08; m.compose(p.set(x, y, z), q.setFromEuler(e.set(f * .5, t * 3 + i, f)), s.set(k * (1 - f * .5), k * (1 + f * 1.6), k * (1 - f * .5))); this.flames.setMatrixAt(i, m); });
    this.flames.instanceMatrix.needsUpdate = true; this.halos.material.opacity = .46 + Math.sin(t * 9) * .03; if (this.lava) this.lava.position.y = Math.sin(t * 1.3) * .07;
  }
  dispose() { this.group.traverse(o => { o.geometry?.dispose(); }); }
}
const Z_ = z => ZONES[z] || ZONES.azul;
const shadeHex = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();

/* ---------------- utilería ---------------- */
const SOLIDP = { columna: .62, barril: .5, cajas: .7, sarcofago: 1.0, estante: .75, mesa: .85, estatua: .95, urna: .4, cristal: .55, caldero: .7, columnarota: .6, poste: .3 };
export const PROPS = {
  columna(g, z, R) { g.box(1.3, .35, 1.3, z.trim, { b: .08 }).box(1.05, .25, 1.05, z.wall, { y: .35, b: .06 }).lathe([[.46, .6], [.4, 1.2], [.36, 3.1], [.42, 3.4]], 8, z.wall, { v: .05 }).box(.96, .3, .96, z.trim, { y: 3.4, b: .05, bb: .1 }).box(1.25, .4, 1.25, z.wall, { y: 3.7, b: .05, bb: .12 }); },
  columnarota(g, z, R) { g.box(1.3, .35, 1.3, z.trim, { b: .08 }).lathe([[.46, .35], [.4, 1.0], [.38, 1.5 + R() * .5]], 8, z.wall, { j: .1 }).lathe([[.4, 0], [.38, 1.4]], 8, z.wall, { x: 1.2, z: .5, y: .4, rx: PI / 2, ry: R() * 3, j: .05 }).rock(.25, z.wall, { x: -.8, z: .6, y: .1 }); },
  estandarte(g, z) { g.box(1.15, .08, .08, 0x4a3228, { y: 3.25, z: .06 }).slab([[-.45, 3.25], [.45, 3.25], [.45, 1.35], [0, .95], [-.45, 1.35]].reverse(), .05, z.cloth, { z: .08, v: .03 }); g.at(0, 2.35, .12, 0, g => g.lathe([[.27, 0], [.27, .03]], 8, 0xd0a045, { rx: PI / 2 }).box(.22, .2, .05, z.cloth, { y: -.08, z: .02 }).box(.07, .16, .06, z.cloth, { x: -.12, y: .08, z: .02, rz: .4 }).box(.07, .16, .06, z.cloth, { x: .12, y: .08, z: .02, rz: -.4 })); g.box(.9, .06, .06, 0xd0a045, { y: 3.0, z: .085 }); },
  barril(g, z, R) { g.lathe([[.32, 0], [.42, .3], [.42, .62], [.33, .95]], 9, 0x8a5636, { v: .12 }); for (const y of [.17, .7]) g.lathe([[.4, y], [.41, y + .08]], 9, 0x6b7078); if (R() < .4) g.lathe([[.3, 0], [.4, .3], [.4, .55], [.3, .8]], 9, 0x7a4a2e, { x: .75, z: .35, y: .38, rx: PI / 2, ry: .8 }); },
  cajas(g, z, R) { const c = (x, y, zz, s, r) => g.at(x, y, zz, r, g => { g.box(s, s, s, 0x8a5e3a, { v: .05 }); for (const q of [-1, 1]) { g.box(s * 1.05, .09, s * 1.05, 0x6b4526, { y: q < 0 ? 0 : s - .08 }); for (const w of [-1, 1]) g.box(.1, s, .1, 0x6b4526, { x: q * s / 2, z: w * s / 2 }); } }); c(-.1, 0, 0, .85, .15); if (R() < .6) c(.05, .87, .02, .6, .6); if (R() < .5) c(.72, 0, .3, .55, -.3); },
  urna(g, z, R) { const c = [0x6f9a8a, 0x9a6a4a, 0x7a86a8][Math.floor(R() * 3)]; g.lathe([[.15, 0], [.32, .3], [.3, .55], [.13, .72], [.2, .82]], 8, c); if (R() < .6) g.lathe([[.12, 0], [.24, .22], [.22, .4], [.1, .52], [.15, .6]], 8, c, { x: .55, z: .2 }); },
  escombro(g, z, R) { for (let i = 0; i < 6; i++) g.rock(.12 + R() * .3, z.wall, { x: (R() - .5) * 1.3, z: (R() - .5) * 1, y: .08, sy: .8 }); g.box(.7, .3, .4, z.trim, { ry: R() * 3, rx: .2, y: .05, j: .06 }); },
  grava(g, z, R) { for (let i = 0; i < 5; i++) g.rock(.05 + R() * .13, z.wall, { x: (R() - .5) * 1.6, z: (R() - .5) * 1.6, y: .03 }); },
  huesitos(g, z, R) { for (let i = 0; i < 4; i++) g.box(.05, .42, .05, 0xd9cfb6, { x: (R() - .5) * .8, z: (R() - .5) * .8, y: .04, rx: PI / 2, ry: 0, rz: R() * 6 }); },
  huesos(g, z, R) { PROPS.huesitos(g, z, R); g.at(.1, .16, .1, R() * 6, g => { g.lathe([[.12, -.12], [.18, 0], [.17, .12], [.08, .2]], 7, 0xd9cfb6); for (const s of [-1, 1]) g.box(.08, .08, .05, 0x120d14, { x: s * .07, z: .15, y: -.02 }); }); },
  sarcofago(g, z, R) { g.box(2.3, .25, 1.25, z.trim, { b: .05 }).box(2.1, .65, 1.05, z.wall, { y: .25 }); for (let i = -1; i < 2; i++) g.box(.5, .4, 1.1, z.wall2, { x: i * .65, y: .37 }); g.box(2.3, .22, 1.2, z.trim, { y: .9, b: .08, ry: R() < .5 ? .16 : 0 }); },
  estante(g, z, R) { g.box(1.7, 2.6, .12, 0x4a3224, { z: -.25 }); for (const s of [-1, 1]) g.box(.12, 2.7, .55, 0x6b4526, { x: s * .85 }); for (let y = 0; y < 5; y++) { g.box(1.65, .09, .52, 0x7a5030, { y: y * .62 + .05, rz: R() < .15 ? .06 : 0 }); if (y < 4) for (let x = -.7; x < .7; x += .13 + R() * .07) { if (R() < .24) continue; if (R() < .16) g.lathe([[.07, 0], [.09, .12], [.03, .22], [.04, .3]], 6, [0x8fd64a, 0xd6483c, 0x5aa0dc][Math.floor(R() * 3)], { x, y: y * .62 + .14, e: .5 }); else g.box(.1, .3 + R() * .16, .3, [0x8a3a2f, 0x3f5f7a, 0x5a7a3a, 0xa9813e, 0x5a3f6b][Math.floor(R() * 5)], { x, y: y * .62 + .14, rz: R() < .2 ? .18 : 0 }); } } },
  mesa(g, z, R) { g.box(1.9, .12, .95, 0x8a5e3a, { y: .85, j: .02 }); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(.13, .85, .13, 0x6b4526, { x: a * .8, z: b * .35 }); PROPS.frascos(g, z, R, { y0: .97 }); g.box(.4, .06, .3, 0xe9dcb8, { y: .97, x: .5, z: .1, ry: .4 }); g.cyl(.05, .06, .2, 6, 0xe8cf9a, { x: -.75, y: .97, z: .2 }).cyl(0, .035, .13, 5, 0xffc04a, { x: -.75, y: 1.17, z: .2, e: 3 }); },
  frascos(g, z, R, p) { for (let i = 0; i < 4; i++) { const c = [0x8fd64a, 0xd6483c, 0x5aa0dc, 0xe0a83a][i]; g.lathe([[.08, 0], [.12, .12], [.04, .26], [.05, .36]], 6, c, { x: -.45 + i * .27, z: (R() - .5) * .4, y: p?.y0 || 0, e: .45, s: .8 + R() * .6 }); } },
  caldero(g) { g.lathe([[.3, .1], [.6, .3], [.66, .6], [.5, .85], [.58, .92]], 9, 0x3b3540).cyl(.48, .48, .03, 9, 0x9be04a, { y: .8, e: 1.4 }); for (let i = 0; i < 3; i++) g.box(.1, .3, .1, 0x3b3540, { x: Math.cos(i * 2.1) * .4, z: Math.sin(i * 2.1) * .4 }); g.ball(.1, 0xb9f06a, { y: .85, x: .15, e: 1.5 }).ball(.07, 0xb9f06a, { y: .87, x: -.12, z: .1, e: 1.5 }); },
  estatua(g, z) { g.box(1.9, .3, 1.9, z.trim, { b: .06 }).box(1.45, .3, 1.45, z.wall, { y: .3, b: .06 }).box(1.1, .5, 1.1, z.trim, { y: .6, b: .05 }); const c = z.trim; g.at(0, 1.1, 0, 0, g => { for (const s of [-1, 1]) g.box(.22, .85, .26, c, { x: s * .16 }).box(.18, .75, .2, c, { x: s * .42, y: .85, rx: -.5 }); g.lathe([[.28, .75], [.24, .95], [.36, 1.4], [.12, 1.6]], 8, c, { sz: .75 }).lathe([[.14, 1.6], [.2, 1.75], [.16, 1.95], [.03, 2.05]], 7, c).slab([[-.08, 0], [.08, 0], [.07, 1.1], [0, 1.25], [-.07, 1.1]], .06, c, { y: .12, z: .42 }); }); },
  cristal(g, z, R) { for (let i = 0; i < 5; i++) { const h = .6 + R() * 1.2; g.lathe([[.1, 0], [.17, h * .3], [.13, h * .8], [0, h]], 5, [0x9d86ea, 0xb79cff, 0x7a6ad0][i % 3], { x: (R() - .5) * .8, z: (R() - .5) * .6, rx: (R() - .5) * .7, rz: (R() - .5) * .7, e: .55 }); } },
  velas(g, z, R) { for (let i = 0; i < 6; i++) { const h = .12 + R() * .35, x = (R() - .5) * .9, q = (R() - .5) * .6; g.cyl(.05, .06, h, 6, 0xe8cf9a, { x, z: q }).cyl(0, .035, .13, 5, 0xffc04a, { x, z: q, y: h, e: 3 }); } },
  paja(g, z, R) { g.box(1.7, .14, .9, 0xb8954a, { j: .1, v: .1 }); for (let i = 0; i < 12; i++) g.box(.03, .5, .03, 0xcdae5e, { x: (R() - .5) * 1.7, z: (R() - .5) * .9, y: .12, rx: PI / 2 + (R() - .5) * .5, rz: R() * 6 }); },
  lanzas(g, z, R) { for (let i = 0; i < 3; i++) g.at((i - 1) * .3, 0, 0, 0, g => g.box(.07, 1.9 + R() * .6, .07, 0x6b452c, {}).cyl(0, .11, .35, 4, 0xa9a099, { y: 2 }), 1, (R() - .5) * .3, (R() - .5) * .5); },
  alfombra(g, z, R, p) { const w = p.w || 3, d = p.d || 5; g.box(w, .05, d, z.cloth, { v: .03 }).box(w * .86, .06, d * .9, shadeHex(z.cloth, 1.35), { v: .03 }).box(w * .72, .07, d * .8, z.cloth, { v: .03 }); },
  circulo(g, z, R, p) { const r = p.r || 4; for (const [a, b, c, y] of [[r, r - .5, z.trim, .06], [r * .68, r * .68 - .4, z.trim, .06]]) { const n = 16; for (let i = 0; i < n; i++) g.at(0, 0, 0, i / n * PI * 2, g => g.box(2 * a * Math.sin(PI / n) - .06, y + .02, a - b, c, { z: (a + b) / 2, b: .02 })); } for (let i = 0; i < 8; i++) g.at(0, 0, 0, i / 8 * PI * 2, g => g.slab([[-.2, 0], [0, -.35], [.2, 0], [0, .35]], .05, 0xd0a045, { y: .05, z: r * .82, rx: PI / 2 })); g.lathe([[r * .3, 0], [r * .27, .09]], 12, z.trim); },
  monolito(g, z, R) { g.lathe([[.6, .8], [1.1, 1.8], [1.4, 3.6], [1.2, 5.6], [.5, 6.6]], 7, 0x564d74, { j: .25, sz: .6, v: .1 }); g.at(0, 4.4, .95, 0, g => runeGeo(g, 0xc9bcff, 3, .8)); for (let i = 0; i < 8; i++) g.rock(.2 + R() * .25, 0x564d74, { x: Math.cos(i) * 1.8, z: Math.sin(i) * 1.3, y: 1 + R() * 4 }); },
  poste(g, z, R) { g.box(.3, 3.4, .3, 0x5a3a28, { j: .06, tx: .7, tz: .7 }).box(1.8, .2, .2, 0x6b452c, { y: 2.6, rz: .12 }).cyl(0, .16, .5, 4, 0x9a9099, { y: 3.3 }); },
  arco(g, z, R, p) { const w = p.w || 2; for (const s of [-1, 1]) g.box(.6, 3.1, .7, z.trim, { x: s * (w / 2 + .1), b: .06, j: .02 }); for (let i = 0; i < 7; i++) { const a = PI * (i + .5) / 7; g.box(.62, w * .29 + .1, .74, i % 2 ? z.trim : z.wall, { x: Math.cos(a) * (w / 2 + .12), y: 3.0 + Math.sin(a) * w * .36, rz: a, b: .04, j: .02, c: 1 }); } },
  nada() {},
};

/* ---------------- campaña ---------------- */
export function campaign() {
  const w = new World(92, 92, 77), F = { room: false };
  // La Celda (inicio)
  const celda = w.rect(41, 54, 48, 60, 0, 'piedra', { name: 'La Celda' }); w.rect(44, 50, 45, 53, 0, 'piedra', { ...F, of: celda });
  // Salón Hundido (centro)
  const hub = w.rect(36, 34, 53, 49, 0, 'azul', { name: 'Salón Hundido' });
  w.rect(36, 34, 53, 36, 2.4, 'azul', { ...F, of: hub }); w.stairs(38, 37, 39, 40, 'z', 2.4, 0); w.stairs(50, 37, 51, 40, 'z', 2.4, 0);
  // Cripta Carmesí
  const pas = w.rect(28, 42, 35, 43, 0, 'azul', F); const red = w.rect(10, 36, 27, 51, 0, 'rojo', { name: 'Cripta Carmesí' });
  w.rect(10, 36, 27, 38, 1.8, 'rojo', { ...F, of: red }); w.stairs(12, 39, 13, 41, 'z', 1.8, 0); w.stairs(24, 39, 25, 41, 'z', 1.8, 0);
  w.rect(16, 45, 21, 49, 0, 'rojo', { ...F, type: LAVA, of: red }); w.rect(18, 47, 19, 48, 0, 'rojo', { ...F, of: red });
  w.rect(18, 32, 19, 35, 1.8, 'rojo', { ...F, of: red }); const b1 = w.rect(12, 16, 25, 31, 1.8, 'rojo', { name: 'Trono de Huesos', boss: 'reyoseo' });
  w.rect(22, 52, 23, 54, 0, 'rojo', F); w.rect(18, 55, 26, 62, 0, 'rojo', { name: 'Osario de las arañas' });
  w.rect(3, 41, 8, 47, 0, 'rojo', { name: 'Armería sellada', secret: 1 }); w.rect(9, 44, 9, 44, 0, 'rojo', F);
  // atajo jefe 1 -> galería
  w.rect(26, 24, 31, 25, 1.8, 'rojo', F); w.rect(30, 26, 31, 35, 1.8, 'rojo', F); w.rect(32, 34, 35, 35, 1.8, 'azul', F); w.stairs(32, 34, 34, 35, 'x', 1.8, 2.4); w.rect(35, 34, 35, 35, 2.4, 'azul', F);
  // Laboratorio de Morvo
  w.rect(54, 42, 61, 43, 0, 'azul', F); const lab = w.rect(62, 36, 77, 49, 0, 'verde', { name: 'Laboratorio de Morvo' });
  w.rect(69, 31, 70, 35, 0, 'verde', { ...F, of: lab }); const b2 = w.rect(62, 15, 77, 30, 0, 'verde', { name: 'El Gran Alambique', boss: 'granlimo' });
  w.rect(69, 50, 70, 53, 0, 'verde', { ...F, of: lab }); w.rect(63, 54, 75, 63, 0, 'verde', { name: 'Bodega de reactivos' }); w.rect(66, 58, 72, 60, 0, 'verde', { ...F, type: VOID, of: w.rooms.length - 1 });
  w.rect(80, 38, 86, 44, 0, 'verde', { name: 'Vivero secreto', secret: 1 }); w.rect(78, 42, 79, 42, 0, 'verde', F);
  w.rect(56, 24, 61, 25, 0, 'verde', F); w.rect(56, 26, 57, 35, 0, 'verde', F); w.stairs(56, 27, 57, 33, 'z', 0, 2.4); w.rect(56, 34, 57, 35, 2.4, 'azul', F); w.rect(54, 34, 55, 35, 2.4, 'azul', F);
  // Abismo de Tablas
  w.rect(44, 61, 45, 65, 0, 'piedra', F); const ab = w.rect(24, 66, 70, 89, 0, 'madera', { name: 'Abismo de Tablas', type: VOID });
  const P = (a, b, c, d) => w.rect(a, b, c, d, 0, 'madera', { ...F, of: ab });
  P(41, 66, 48, 71); P(34, 68, 40, 68); P(27, 66, 33, 71); P(29, 72, 29, 78); P(26, 79, 33, 85); P(41, 78, 48, 83); P(49, 80, 55, 81); const b3 = w.rect(56, 73, 70, 87, 0, 'madera', { name: 'Taller de Gorrak', boss: 'gorrak' }); P(51, 67, 52, 68); P(37, 73, 38, 74);
  // Santuario del Eco
  w.rect(44, 28, 45, 33, 2.4, 'morado', F); w.rect(39, 20, 50, 27, 2.4, 'morado', { name: 'Antesala del Eco' }); w.rect(44, 18, 45, 19, 2.4, 'morado', F);
  const b4 = w.rect(35, 2, 54, 17, 2.4, 'morado', { name: 'Santuario del Eco', boss: 'eco' });
  // Rincones ocultos tras muros falsos
  w.rect(50, 56, 53, 59, 0, 'piedra', { name: 'Celda olvidada', secret: 1 }); w.rect(49, 57, 49, 57, 0, 'piedra', F);
  w.rect(33, 46, 34, 48, 0, 'azul', { name: 'Nicho del vigía', secret: 1 }); w.rect(35, 47, 35, 47, 0, 'azul', F);
  w.rect(28, 48, 30, 50, 0, 'rojo', { name: 'Cámara de los gemelos', secret: 1 }); 
  w.rect(78, 46, 81, 49, 0, 'verde', { name: 'Desván del aprendiz', secret: 1 }); 
  w.rect(51, 22, 54, 25, 2.4, 'morado', { name: 'Relicario', secret: 1 });

  const E = (k, x, z, o) => w.ent(k, x, z, o);
  // --- La Celda
  E('hoguera', 42, 56, { id: 'h0' }); E('cofre', 47, 59, { id: 'c0', ry: PI, loot: ['tabla'], pot: 1 }); E('cartel', 43, 54, { txt: 'Sal por el norte, viajero,\ncon la antorcha por bandera;\nla telaraña del sur\nse rinde a flecha que quema.' });
  E('falso', 49, 57, { id: 'f0' }); E('cofre', 52, 57, { id: 's1', ry: -PI / 2, hid: 1, loot: ['capucha'], pot: 1 });
  E('telarana', 44, 62, { id: 't0', cells: [[44, 62], [45, 62]], back: 1 });
  // --- Salón Hundido
  w.prop('circulo', 90, 86, { r: 5 }); E('hoguera', 44, 47, { id: 'h1' }); E('cofre', 44, 42, { id: 'c1', loot: ['soldado'], pot: 1, big: 1 });
  E('cristal', 52, 38, { id: 'x1', y: 4.4, col: 0x7fe0ff, on: 'gE' }); E('reja', 54, 42, { id: 'gE', cells: [[54, 42], [54, 43]], ax: 'z', back: 1 }); E('cartel', 52, 44, { txt: 'Reja que al este me cierras,\ntu llave allá arriba brilla:\nno la alcanzará la mano,\nsí la flecha que se afila.' });
  E('puertaRunas', 44, 33, { id: 'gN', cells: [[44, 33], [45, 33]], ax: 'x' });
  E('falso', 35, 47, { id: 'f1' }); E('cofre', 33, 47, { id: 's2', ry: PI / 2, hid: 1, loot: ['colmillo'], pot: 1 });
  // --- Cripta Carmesí
  E('hoguera', 26, 47, { id: 'h2' }); E('cofre', 11, 37, { id: 'c2', ry: PI / 2, loot: ['hierro'] }); E('cofre', 18, 47, { id: 'c3', loot: ['corazon'], pot: 1 });
  E('poste', 19, 48, { id: 'p1' }); E('poste', 23, 48, { id: 'p1b' });
  E('telarana', 22, 52, { id: 't1', cells: [[22, 52], [23, 52]], back: 1 }); E('cofre', 22, 61, { id: 'c4', ry: PI, loot: ['huesos'], pot: 2, big: 1 });
  E('grieta', 9, 44, { id: 'm1', cells: [[9, 44]], ax: 'z', back: 1 }); E('cofre', 5, 44, { id: 's3', ry: PI / 2, hid: 1, loot: ['dragon', 'carmesi'], big: 1 });
  E('cristal', 11, 50, { id: 'k1', y: 2.6, col: 0xffa03a, twin: 'k' }); E('cristal', 26, 37, { id: 'k2', y: 4.6, col: 0xffa03a, twin: 'k' }); E('reja', 28, 49, { id: 'gK', cells: [[28, 48], [28, 49], [28, 50]], ax: 'z', secret: 1 }); E('cofre', 30, 49, { id: 's4', ry: -PI / 2, hid: 1, loot: ['cuernos'], pot: 1 });
  E('cartel', 15, 43, { txt: 'Dos gemelos son de ámbar\nque duermen lejos y juntos:\nsi despiertas a uno solo,\nte da el otro cinco pulsos.' });
  E('rejaJefe', 18, 32, { id: 'j1', cells: [[18, 32], [19, 32]], ax: 'x', boss: 'reyoseo' }); E('reja', 26, 24, { id: 'a1', cells: [[26, 24], [26, 25]], ax: 'z', after: 'reyoseo' });
  w.spawn('reyoseo', 18.5, 20, { boss: 1, room: b1 }); E('cofreJefe', 18, 18, { id: 'b1', boss: 'reyoseo', tool: 'arco', loot: ['caza', 'rey'], rune: 0 });
  // --- Laboratorio
  E('hoguera', 64, 47, { id: 'h3' }); E('cofre', 76, 37, { id: 'c5', ry: -PI / 2, loot: ['malla'] }); E('cofre', 63, 37, { id: 'c6', ry: PI / 2, loot: ['yelmo'], pot: 1 });
  for (const [x, id, c, o] of [[66, 'q1', 0x9d6bff, 2], [69, 'q2', 0x4fb8ff, 1], [73, 'q3', 0xffc53a, 0]]) E('cristal', x, 36, { id, y: 2.8, col: c, seq: o, noback: 1 });
  E('reja', 69, 35, { id: 'gQ', cells: [[69, 34], [70, 34]], ax: 'x' }); E('cartel', 67, 37, { txt: 'Tres cristales, solo un orden,\ny el maestro no perdona;\nsu receta dejó escrita\nbajo el sur, entre redomas.' });
  E('cartel', 66, 55, { txt: 'Primero el SOL se levanta,\nluego el MAR guarda su brillo,\ny la NOCHE llega al cabo\na abrirle paso al camino.' });
  E('poste', 69, 57, { id: 'p2' }); E('poste', 69, 61, { id: 'p2b' }); E('cofre', 64, 62, { id: 'c7', ry: PI, loot: ['luna'], pot: 1 }); w.rect(63, 58, 65, 60, 0, 'verde', { ...F, type: VOID, of: w.room[w.i(66, 58)] }); w.rect(73, 58, 75, 60, 0, 'verde', { ...F, type: VOID, of: w.room[w.i(66, 58)] });
  E('grieta', 78, 42, { id: 'm2', cells: [[78, 42]], ax: 'z', back: 1 }); E('cofre', 84, 42, { id: 's5', ry: -PI / 2, hid: 1, loot: ['alquimista', 'venenosa'], big: 1 });
  w.rect(78, 48, 78, 48, 0, 'verde', F); E('falso', 78, 48, { id: 'f2' }); w.type[w.i(78, 46)] = w.type[w.i(78, 47)] = w.type[w.i(78, 49)] = 0; E('cofre', 80, 47, { id: 's6', ry: -PI / 2, hid: 1, loot: ['brasa'], pot: 1 });
  E('rejaJefe', 69, 31, { id: 'j2', cells: [[69, 31], [70, 31]], ax: 'x', boss: 'granlimo' }); E('reja', 61, 24, { id: 'a2', cells: [[61, 24], [61, 25]], ax: 'z', after: 'granlimo' });
  w.spawn('granlimo', 69.5, 20, { boss: 1, room: b2 }); E('cofreJefe', 69, 17, { id: 'b2', boss: 'granlimo', tool: 'fuego', loot: ['guardian'], rune: 1 });
  // --- Abismo
  E('hoguera', 42, 67, { id: 'h4' }); E('cofre', 29, 83, { id: 'c8', ry: PI, tool: 'gancho', loot: ['hacha'], pot: 1, big: 1 }); E('poste', 44, 71, { id: 'p3' }); E('poste', 44, 78, { id: 'p3b' }); E('cofre', 51, 67, { id: 'c9', ry: -PI / 2, loot: ['largo'] }); E('poste', 52, 68, { id: 'p4' });
  E('poste', 48, 68, { id: 'p4b' }); E('cofre', 37, 74, { id: 's7', ry: PI, hid: 1, loot: ['lanza'], pot: 1 }); E('poste', 38, 73, { id: 'p5' });
  E('brasero', 37, 79, { id: 'r1', pillar: 1 }); E('brasero', 45, 86, { id: 'r2', pillar: 1 }); E('brasero', 51, 76, { id: 'r3', pillar: 1 }); E('reja', 55, 80, { id: 'gB', cells: [[55, 80], [55, 81]], ax: 'z' });
  E('cartel', 47, 82, { txt: 'Tres braseros sin su lumbre\npenden sobre el hondo abismo;\nGorrak solo le abre a quien\ntrae en las flechas fuego vivo.' });
  E('rejaJefe', 56, 80, { id: 'j3', cells: [[56, 80], [56, 81]], ax: 'z', boss: 'gorrak' }); w.spawn('gorrak', 64, 79, { boss: 1, room: b3 }); E('cofreJefe', 68, 80, { id: 'b3', boss: 'gorrak', ry: -PI / 2, tool: 'martillo', loot: ['martillo', 'placas'], rune: 2 });
  // --- Santuario
  E('hoguera', 41, 25, { id: 'h5' }); E('grieta', 44, 19, { id: 'm3', cells: [[44, 19], [45, 19]], ax: 'x' }); E('cofre', 40, 21, { id: 'c10', ry: PI / 2, loot: ['guardian'], pot: 2 });
  E('falso', 51, 24, { id: 'f3' }); w.rect(51, 22, 51, 25, 0, 'morado', { ...F }); w.type[w.i(51, 22)] = w.type[w.i(51, 23)] = w.type[w.i(51, 25)] = 0; w.h[w.i(51, 24)] = 2.4; E('cofre', 53, 24, { id: 's8', ry: -PI / 2, hid: 1, loot: ['lunar', 'aurora'], big: 1 });
  E('rejaJefe', 44, 18, { id: 'j4', cells: [[44, 18], [45, 18]], ax: 'x', boss: 'eco' }); w.spawn('eco', 44.5, 7, { boss: 1, room: b4 }); E('cofreJefe', 44, 5, { id: 'b4', boss: 'eco', loot: ['eco', 'vacio'], final: 1 });
  for (const [x, z, i] of [[37, 4, 0], [52, 4, 1], [44, 15, 2]]) E('cristal', x, z, { id: 'e' + i, y: 4.6, col: 0xff6bd0, eco: 1, pole: 1 });
  // noveno cofre oculto: en el Taller, tras el muro falso
  w.rect(71, 84, 73, 86, 0, 'madera', { name: 'Escondite de Gorrak', secret: 1 }); E('falso', 71, 85, { id: 'f4' }); w.type[w.i(71, 84)] = w.type[w.i(71, 86)] = 0; E('cofre', 73, 85, { id: 's9', ry: -PI / 2, hid: 1, loot: ['malla'], pot: 2 });

  // --- Salas a oscuras: se construyen al final para no alterar la numeración de las anteriores
  const D = (r, o) => Object.assign(w.rooms[r], { dark: 1, ...o });
  // 1. Vestíbulo Ciego, entre el Salón y la Cripta: dos hachones abren la reja
  const ve = w.rect(29, 37, 34, 44, 0, 'azul', { name: 'Vestíbulo Ciego' }); D(ve, { gate: 'gL1' }); for (const x of [28, 35]) for (const z of [42, 43]) w.room[w.i(x, z)] = ve;
  E('hachon', 30, 38, { id: 'l1', set: 'A' }); E('hachon', 33, 44, { id: 'l2', set: 'A' }); E('reja', 28, 42, { id: 'gL1', cells: [[28, 42], [28, 43]], ax: 'z' });
  E('cartel', 37, 41, { txt: 'Donde la sombra es el muro,\nda a dos bocas una llama:\ncuando las dos te respondan,\ncederá la reja al alba.' });
  // 2. Galería de los Nombres, antes del Laboratorio: encender en el orden del verso
  const ga = w.rect(55, 37, 60, 48, 0, 'azul', { name: 'Galería de los Nombres' }); D(ga, { gate: 'gL2' }); for (const z of [42, 43]) { w.room[w.i(61, z)] = ga; }
  [['l3', 56, 38, 'corona', 2, PI / 4], ['l4', 59, 38, 'luna', 0, -PI / 4], ['l5', 56, 47, 'espada', 1, PI * .75], ['l6', 59, 47, 'calavera', -1, -PI * .75]].forEach(([id, x, z, sym, ord, ry]) => E('hachon', x, z, { id, set: 'B', sym, ord, ry })); E('reja', 61, 42, { id: 'gL2', cells: [[61, 42], [61, 43]], ax: 'z' });
  E('cartel', 55, 41, { txt: 'Nace la LUNA primero,\nla ESPADA sigue su rastro,\ny la CORONA, al final,\nabre el portón clausurado.\n\nMas deja a la CALAVERA\ndormida y sola en su sombra:\nsi la alumbras, de un suspiro\nse traga las llamas todas.' });
  // 3. Sima de Yesca, bajo el Osario: el suelo solo existe donde hay luz
  const si = w.rect(3, 66, 21, 82, 0, 'rojo', { name: 'Sima de Yesca', type: VOID }); D(si, { floor: .5 }); w.rect(19, 63, 20, 65, 0, 'rojo', { ...F, of: si }); const Q = (a, b, c, d) => w.rect(a, b, c, d, 0, 'rojo', { ...F, of: si });
  Q(16, 66, 21, 69); Q(14, 73, 19, 76); Q(7, 73, 10, 76); Q(15, 79, 19, 81); Q(6, 66, 11, 69);
  const B = (id, by, ...c) => w.ent('puenteLuz', c[0][0], c[0][1], { id, by, cells: c });
  E('hachon', 16, 69, { id: 'y1', set: 'C' }); B('z1', ['y1'], [17, 70], [18, 70], [17, 71], [18, 71], [17, 72], [18, 72]);
  E('hachon', 14, 73, { id: 'y2', set: 'C' }); B('z2', ['y2'], [11, 74], [12, 74], [13, 74], [11, 75], [12, 75], [13, 75]);
  E('hachon', 19, 76, { id: 'y3', set: 'C' }); B('z3', ['y3'], [16, 77], [17, 77], [16, 78], [17, 78]); E('cofre', 18, 81, { id: 'c11', ry: PI, loot: ['yelmo'], pot: 2 });
  E('hachon', 4, 74, { id: 'y4', set: 'C', pillar: 1, brief: 12 }); E('hachon', 11, 69, { id: 'y5', set: 'C' }); B('z4', ['y4', 'y5'], [8, 70], [9, 70], [8, 71], [9, 71], [8, 72], [9, 72]); E('cofre', 8, 67, { id: 'c12', loot: ['alba'], pot: 1, big: 1, prize: 'yesca' });
  E('cartel', 21, 67, { txt: 'Aquí el suelo es de mentira\nhasta que la luz lo nombra:\ncada fuego tiende un puente,\ncada puente, otra zozobra.\n\nEl último arde en la orilla\ndonde no llega la mano:\nsuelta la antorcha y dispara,\ny cruza, que dura un canto.' });

  // --- pequeños campamentos: puntos de guardado repartidos por el laberinto
  for (const [id, x, z] of [['h6', 20, 67], ['h7', 31, 81], ['h8', 43, 82], ['h9', 73, 62], ['h10', 52, 35], ['h11', 15, 37], ['h12', 57, 35]]) E('hoguera', x, z, { id, small: 1 });
  // --- la familia, cautiva en las salas de los jefes
  for (const [id, x, z, boss] of [['fam0', 14, 18, 'reyoseo'], ['fam1', 73, 17, 'granlimo'], ['fam2', 68, 75, 'gorrak'], ['fam3', 49, 5, 'eco']]) E('jaula', x, z, { id, boss });

  // --- enemigos
  const S = (k, ...L) => L.forEach(([x, z]) => { if (!w.ents.some(e => e.k === 'hoguera' && e.small && Math.hypot(e.cx - x, e.cz - z) < 3)) w.spawn(k, x, z); }); S('murcielago', [16, 75], [9, 75], [17, 80]); S('arana', [10, 67]);
  S('esqueleto', [44, 52], [40, 45], [49, 39], [31, 40], [14, 44], [24, 44], [15, 37], [22, 37], [30, 30]); S('arquero', [42, 35], [21, 36], [12, 49]); S('murcielago', [47, 36], [38, 39], [18, 42], [32, 42]);
  S('arana', [20, 57], [24, 58], [21, 60], [31, 27]); S('limo', [58, 42], [66, 41], [73, 40], [70, 46], [65, 56], [73, 55]); S('acolito', [75, 47], [72, 55]); S('murcielago', [67, 55], [57, 30], [44, 64]); S('arana', [82, 40], [82, 43]);
  S('trasgo', [45, 69], [36, 68], [29, 68], [31, 69], [28, 82], [32, 84], [44, 80], [47, 82], [52, 80]); S('arquero', [32, 67], [27, 80]); S('guardia', [42, 23], [48, 23], [45, 30], [5, 42]); S('acolito', [41, 21], [48, 26]);

  // --- mobiliario
  for (const [x, z] of [[41, 38], [48, 38], [38, 45], [51, 45], [41, 48], [48, 48]]) w.prop('columna', x * 2 + 1, z * 2 + 1);
  for (const [x, z] of [[15, 43], [22, 43], [23, 50], [14, 50]]) w.prop('columnarota', x * 2, z * 2); for (const [x, z] of [[15, 20], [22, 20], [15, 28], [22, 28]]) w.prop('columna', x * 2 + 1, z * 2 + 1, { y: 1.8 });
  w.prop('estatua', 41 * 2 - 1, 35 * 2 + .3, { y: 2.4 }); w.prop('estatua', 49 * 2 + 1, 35 * 2 + .3, { y: 2.4 }); w.prop('alfombra', 90, 48 * 2 - 6, { w: 3.4, d: 7 }); w.prop('alfombra', 38, 25 * 2, { w: 4, d: 16, y: 1.8 });
  w.prop('caldero', 67 * 2, 43 * 2); w.prop('caldero', 73 * 2, 44 * 2); for (const [x, z] of [[65, 18], [74, 18], [65, 27], [74, 27]]) w.prop('caldero', x * 2 + 1, z * 2 + 1, { s: 1.4 }); w.prop('mesa', 70 * 2, 41 * 2); w.prop('mesa', 66 * 2, 46 * 2, { ry: .5 });
  w.prop('monolito', 90, 5.4, { y: 2.4 }); w.prop('circulo', 90, 20, { r: 7 }); for (const [x, z] of [[39, 7], [50, 7], [39, 13], [50, 13]]) w.prop('columnarota', x * 2, z * 2); for (const [x, z] of [[41, 22], [48, 22], [41, 26], [48, 26]]) w.prop('columna', x * 2 + 1, z * 2, { y: 2.4 });
  for (const [x, z] of [[42, 70], [47, 67], [28, 70], [32, 84], [58, 75], [68, 75], [58, 85], [68, 85], [47, 79]]) { w.prop('poste', x * 2 + 1, z * 2 + 1); w.torches.push({ x: x * 2 + 1.75, z: z * 2 + 1.1, y: 2.75, ry: 0, bare: 1, rad: 10, pow: 2.4 }); }
  // braseros sobre pilares y arcos de entrada
  for (const [x, z, ry, W] of [[90, 100, 0, 4], [108, 86, PI / 2, 4], [72, 86, PI / 2, 4], [38, 72, 0, 4], [140, 72, 0, 4], [90, 122, 0, 4], [90, 56, 0, 4]]) w.prop('arco', x, z, { ry, w: W, ghost: 1 }); for (const [x, z] of [[30, 41], [33, 41], [57, 45], [58, 40]]) w.prop('columna', x * 2 + 1, z * 2 + 1); for (const [x, z] of [[15, 74], [20, 66], [7, 76]]) w.prop('huesos', x * 2 + 1, z * 2 + 1);
  w.furnish(w.rooms[celda], { every: 6, set: 'celda', clutter: .35 }); w.furnish(w.rooms[hub], { every: 5, clutter: .32 }); w.furnish(w.rooms[red], { every: 5, clutter: .35 }); w.furnish(w.rooms[b1], { every: 5, clutter: .22 }); w.furnish(w.rooms[lab], { every: 6, set: 'lab', clutter: .62 }); w.furnish(w.rooms[b2], { every: 5, set: 'lab', clutter: .3 }); w.furnish(w.rooms[b4], { every: 5, set: 'santuario', clutter: .4 });
  for (const r of w.rooms) if (/Osario|Armer|olvid|Nicho|gemel/.test(r.name)) w.furnish(r, { every: 5, clutter: .4 }); else if (/Bodega|Vivero|Desv/.test(r.name)) w.furnish(r, { every: 6, set: 'lab', clutter: .6 }); else if (/Antesala|Relic/.test(r.name)) w.furnish(r, { every: 5, set: 'santuario', clutter: .4 });
  for (const [x, z, ry, y] of [[30, 28, PI / 2, 4.1], [56, 28, PI / 2, 2.9], [44, 63, PI / 2, 2.3], [44, 30, PI / 2, 4.7], [27, 24, 0, 4.1], [18, 33, PI / 2, 4.1], [22, 53, PI / 2, 2.3], [69, 51, PI / 2, 2.3], [69, 32, PI / 2, 2.3]]) w.torches.push({ x: ry ? x * 2 + .1 : x * 2 + 1, z: ry ? z * 2 + 1 : z * 2 + .1, ry, y });
  w.start = { x: 45 * 2, z: 57 * 2 }; w.build(); return w;
}

/* ---------------- laberinto Versus ---------------- */
export function versusMaze(seed, n) {
  const G = n > 5 ? 6 : n > 3 ? 5 : 4, S = 11, W = G * S + 3, w = new World(W, W, seed), R = w.rng, Zs = ['azul', 'rojo', 'verde', 'morado'], F = { room: false }, C = [];
  const zoneAt = (i, k) => i === (G >> 1) && k === (G >> 1) ? 'piedra' : Zs[(i < G / 2 ? 0 : 1) + (k < G / 2 ? 0 : 2)];
  for (let k = 0; k < G; k++) for (let i = 0; i < G; i++) { const c = (i === (G >> 1) && k === (G >> 1)), sx = c ? 8 : 5 + Math.floor(R() * 4), sz = c ? 8 : 5 + Math.floor(R() * 4), x0 = 2 + i * S + Math.floor((S - 1 - sx) / 2), z0 = 2 + k * S + Math.floor((S - 1 - sz) / 2); C.push({ i, k, x: 2 + i * S + 5, z: 2 + k * S + 5, x0, z0, x1: x0 + sx - 1, z1: z0 + sz - 1, zone: zoneAt(i, k), c, links: [] }); }
  const link = (a, b) => { a.links.push(b); b.links.push(a); if (a.k === b.k) w.rect(Math.min(a.x, b.x), a.z - 1, Math.max(a.x, b.x), a.z, 0, a.zone, F); else w.rect(a.x - 1, Math.min(a.z, b.z), a.x, Math.max(a.z, b.z), 0, a.zone, F); };
  const seen = new Set([0]), st = [C[0]]; while (st.length) { const c = st[st.length - 1], N = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => c.i + a >= 0 && c.i + a < G && c.k + b >= 0 && c.k + b < G ? C[(c.k + b) * G + c.i + a] : 0).filter(q => q && !seen.has(C.indexOf(q))); if (!N.length) { st.pop(); continue; } const q = N[Math.floor(R() * N.length)]; seen.add(C.indexOf(q)); link(c, q); st.push(q); }
  for (const c of C) for (const [a, b] of [[1, 0], [0, 1]]) { const q = c.i + a < G && c.k + b < G ? C[(c.k + b) * G + c.i + a] : 0; if (q && !c.links.includes(q) && R() < .32) link(c, q); }
  C.forEach(c => c.id = w.rect(c.x0, c.z0, c.x1, c.z1, 0, c.zone, { name: { azul: 'Salas Hundidas', rojo: 'Cripta Carmesí', verde: 'Laboratorio', morado: 'Santuario', piedra: 'Corazón del laberinto' }[c.zone] }));
  // puntos de aparición repartidos: siempre el más lejano a los ya elegidos
  const pts = [C[Math.floor(R() * 4) % 2 ? 0 : G - 1]]; while (pts.length < n) { let best, bd = -1; for (const c of C) if (!c.c && !pts.includes(c)) { const d = Math.min(...pts.map(p => Math.hypot(p.i - c.i, p.k - c.k))) + R() * .1; if (d > bd) { bd = d; best = c; } } pts.push(best); }
  w.starts = pts.map(c => ({ x: c.x * 2, z: c.z * 2 })); let id = 0;
  const foes = { azul: ['esqueleto', 'arquero', 'murcielago'], rojo: ['arana', 'esqueleto', 'arquero'], verde: ['limo', 'limo', 'acolito'], morado: ['trasgo', 'guardia', 'murcielago'], piedra: ['guardia', 'acolito'] };
  for (const c of C) {
    const start = pts.includes(c), far = c.links.length === 1;
    const ch = (x, z, ry) => w.ent('cofre', x, z, { id: 'v' + id++, ry, rnd: c.c ? 3 : far ? 2 : R() < .3 ? 2 : 1, pot: R() < .5 ? 1 : 0, big: c.c });
    if (c.c) { ch(c.x, c.z); } else if (start) ch(c.x0, c.z0, PI / 4); else if (R() < .75 || far) ch(c.x1, R() < .5 ? c.z0 : c.z1, -PI / 2);
    if (c.x1 - c.x0 > 5 && !c.c) for (const [x, z] of [[c.x0 + 1, c.z0 + 1], [c.x1 - 1, c.z1 - 1]]) { w.prop('columna', x * 2 + 1, z * 2 + 1); w.taken.add(w.i(x, z)); }
    if (!start) { const L = foes[c.zone], m = 1 + Math.floor(R() * 2.4) + (c.c ? 1 : 0); for (let q = 0; q < m; q++) w.spawn(L[Math.floor(R() * L.length)], c.x + (q % 2 ? 1.4 : -1.4), c.z + (q > 1 ? 1.4 : -.6)); }
    w.furnish(w.rooms[c.id], { every: 5, set: { azul: 'cripta', rojo: 'cripta', verde: 'lab', morado: 'santuario', piedra: 'cripta' }[c.zone], clutter: .3 });
  }
  w.center = { x: W, z: W }; w.build(); return w;
}
