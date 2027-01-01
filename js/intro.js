// Intro animada: ocho escenas en 3D contadas en verso, con subtítulos y narrador opcional.
import * as THREE from 'three';
import { Geo, makeMat, mulberry, halo, lerp, smooth, clamp, damp } from './geo.js';
import { makeHero, makeEnemy, pose, itemMeshGeo, DEF_AVATAR } from './models.js';
import { runeGeo } from './scenes.js';
import { FAMILY, STORY } from './data.js';
import { gfx } from './gfx.js';
import { store } from './save.js';
import { sfx, setZone, ambient, ducking, narrate, forgetTape } from './audio.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const VOICE = [0xffb45a, 0x8fe07a, 0x7fc4ff, 0xf2a0e0]; // Inés, Mara, Bruno, Teo
const st = (t, o) => ({ t, spd: 0, atk: -1, combo: 0, aim: 0, roll: -1, hurt: 0, dead: 0, ...o });
const mesh = (P, mat, fn, seed = 1, sh = true) => { const g = new Geo(mulberry(seed)); fn(g); const m = new THREE.Mesh(g.build(), mat); m.castShadow = m.receiveShadow = sh; P.add(m); return m; };

/* ---------- narrador ---------- */
// Voz grave ya grabada; si no se puede descodificar, se busca la voz masculina más grave del aparato.
const synth = window.speechSynthesis; let voice, rec;
const MEN = /jorge|diego|carlos|juan|pablo|enrique|alvaro|álvaro|raul|raúl|miguel|andr[eé]s|male|hombre|mascul|eddy|reed|rocko|grandpa|abuelo/i, WOMEN = /female|mujer|m[oó]nica|paulina|helena|laura|sabina|elvira|dalia|marisol|luc[ií]a|flo|sandy|shelley|grandma|abuela/i;
function findVoice() { const L = (synth?.getVoices() || []).filter(v => /^es/i.test(v.lang)), r = v => (WOMEN.test(v.name) ? -20 : MEN.test(v.name) ? 20 : 0) + (v.localService ? 4 : 0) + (/natural|enhanced|premium|mejorada/i.test(v.name) ? 3 : 0); voice = L.sort((a, b) => r(b) - r(a))[0]; }
export const loadNarrator = () => rec ||= import('./narrador.js').catch(() => null);
if (synth) { findVoice(); synth.addEventListener?.('voiceschanged', findVoice); }

/* ---------- decorados bajo la montaña (se construyen una vez) ---------- */
let under;
function build() {
  const S = new THREE.Scene(); S.background = new THREE.Color(0x0d0916); S.fog = new THREE.Fog(0x140e22, 9, 34); const mat = makeMat(), R = mulberry(77), o = { S, mat };
  S.add(new THREE.HemisphereLight(0x8478b8, 0x2a2030, .75)); const k = o.key = new THREE.DirectionalLight(0xb9a8ff, 1.1); k.position.set(-4, 9, 7); S.add(k, k.target);
  o.p = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffa050, 0, 15, 1.6); S.add(l); return l; });
  const cave = (g, x0, x1, z0, z1, n) => { g.box(x1 - x0, .4, z1 - z0, 0x3b3346, { x: (x0 + x1) / 2, z: (z0 + z1) / 2, y: -.42 }); for (let i = 0; i < n; i++) g.lathe([[.5 + R() * .6, 0], [.45 + R() * .5, .06]], 6, [0x564b62, 0x4b4258, 0x62566a][i % 3], { x: lerp(x0, x1, R()), z: lerp(z0, z1, R()), y: -.03, sz: .75, ry: R() * 6, j: .07 }); };
  const spikes = (g, x, z, n, s) => { for (let i = 0; i < n; i++) { const r = .25 + R() * .4, h = 1 + R() * 2.6; g.lathe([[r, 0], [r * .55, h * .5], [0, h]], 6, 0x473d58, { x: x + (R() - .5) * s, z: z + (R() - .5) * s * .5, j: .08, v: .1 }); } };
  // 1) monolito
  const A = o.mono = new THREE.Group(); S.add(A); mesh(A, mat, g => { cave(g, -11, 11, -9, 9, 90); for (const s of [-1, 1]) { spikes(g, s * 6.5, -3, 9, 4); spikes(g, s * 9, 2, 6, 3); } spikes(g, 0, -8, 12, 14); for (let i = 0; i < 5; i++) g.lathe([[3.4 - i * .5, i * .18], [3.3 - i * .5, i * .18 + .18]], 9, [0x5b5070, 0x675b7c][i % 2], { z: -4, j: .05 }); });
  const B = o.stone = new THREE.Group(); B.position.set(0, 4.1, -4); A.add(B); mesh(B, mat, g => { g.lathe([[.3, -2.7], [1.1, -2], [1.55, -.6], [1.5, .9], [1.25, 2], [.6, 2.7], [.2, 2.8]], 8, 0x5d5673, { j: .18, sz: .7, v: .1 }); g.lathe([[.1, -1.4], [.6, -.9], [.6, .6], [.2, 1.1]], 6, 0x6d6684, { x: 1, z: .1, j: .1 }); }, 5);
  const rm = o.runeM = makeMat(); mesh(B, rm, g => runeGeo(g, 0xc9bcff, 2.4, 1, 0), 2, false).position.set(0, .25, 1.18); o.glow = halo(0x9a78ff, 8, .5); o.glow.position.set(0, .2, 1.3); B.add(o.glow);
  // 2) galería de jaulas
  const C = o.hall = new THREE.Group(); C.position.set(0, 0, 60); S.add(C); mesh(C, mat, g => { cave(g, -17, 17, -5, 6, 130); for (let i = 0; i < 9; i++) { const x = -16 + i * 4; g.box(.9, 7, .9, 0x4f455f, { x, z: -3.6, j: .06, b: .08 }).box(1.3, .5, 1.3, 0x6a5e7e, { x, z: -3.6, b: .08 }); for (let y = 0; y < 7; y++) for (let q = 0; q < 2; q++) g.box(1.96, .96, .6, 0x3f374e, { x: x + 1 + q * 2 - (y % 2), y, z: -4.6, j: .05, b: .05, v: .12 }); } for (const x of [-7, 0, 7]) { for (let z = 0; z < 4; z++) for (let y = 0; y < 7; y++) g.box(.7, .96, 1.96, y % 2 ? 0x463d57 : 0x4f455f, { x, y, z: -3.4 + z * 2 - (y % 2) * .4, j: .05, b: .06, v: .12 }); g.box(1, 7.2, 1, 0x6a5e7e, { x, z: 3.7, j: .05, b: .1 }); } });
  o.cages = [-10.5, -3.5, 3.5, 10.5].map((x, i) => { const Q = new THREE.Group(); Q.position.set(x - 1.1, 0, -1); C.add(Q); mesh(Q, mat, g => { g.lathe([[1.35, 0], [1.4, .12], [1.2, .24]], 10, 0x6a5e7e); for (let b = 0; b < 12; b++) { const a = b / 12 * PI * 2; g.cyl(.035, .045, 2.5, 5, 0x6a7080, { x: Math.cos(a) * 1.05, z: Math.sin(a) * 1.05, y: .2 }); g.at(0, 2.7, 0, -a, g => g.box(1.05, .06, .06, 0x6a7080, { x: .52, y: .1, rz: -.42 })); } for (const y of [.35, .75, 2.65]) g.lathe([[1.08, y], [1.12, y + .05], [1.08, y + .1]], 12, 0x4a505e); g.cyl(.03, .03, 5, 5, 0x3a3f4a, { y: 3.1 }); }, i + 3); const h = halo(VOICE[i], 3.8, 0); h.position.set(0, 1.5, -.6); Q.add(h); return { g: Q, h }; });
  // 3) celda
  const D = o.cell = new THREE.Group(); D.position.set(60, 0, 0); S.add(D); mesh(D, mat, g => {
    for (let x = -4; x < 4; x++) for (let z = -3; z < 5; z++) g.box(.97, .3, .97, [0x6b5f74, 0x60566a, 0x766a7e][Math.abs(x * 3 + z) % 3], { x: x + .5, z: z + .5, y: -.3, j: .03, b: .03, v: .1 });
    const wall = (x, z, ry, n, hole) => g.at(x, 0, z, ry, g => { for (let y = 0; y < 9; y++) for (let i = 0; i < n; i++) { const X = i - n / 2 + .5 + (y % 2) * .5; if (hole && Math.abs(X) < 1.25 && y < 6) continue; g.box(.97, .47, .6, [0x5d5268, 0x685c74, 0x53495e][(i + y) % 3], { x: X, y: y * .5, j: .04, b: .04, v: .12 }); } });
    wall(0, -3.3, 0, 9, 1); wall(-4.3, 1, PI / 2, 9); wall(4.3, 1, PI / 2, 9); g.box(3, .45, .9, 0x7c7088, { y: 3, z: -3.3, b: .06 }); for (const s of [-1, 1]) g.box(.5, 3, .9, 0x7c7088, { x: s * 1.45, z: -3.3, b: .06, j: .03 });
    for (let i = 0; i < 40; i++) g.box(.05, .03, .5 + R() * .4, 0xb9964e, { x: -2.6 + (R() - .5) * 1.5, z: -1.4 + (R() - .5) * 1.1, y: R() * .1, ry: R() * 3 }); for (let i = 0; i < 9; i++) { g.rock(.1 + R() * .22, 0x6b6074, { x: (R() - .5) * 7, z: (R() - .3) * 5, y: .04 }); }
    for (let z = -4; z > -12; z--) { g.box(2.6, .3, .97, 0x4b4258, { z, y: -.3, b: .03 }); for (const s of [-1, 1]) g.box(.5, 3, .97, 0x443b52, { x: s * 1.5, z, j: .04 }); } for (const s of [-1, 1]) g.tube([[s * 3.9, 2.5, -2.4, .03], [s * 3.9, 1.8, -2.35, .03], [s * 3.85, 1.2, -2.3, .05]], 4, 0x6a7080);
  }, 6);
  o.gate = mesh(D, mat, g => { for (let i = -3; i < 4; i++) g.cyl(.045, .045, 3, 5, 0x767d8c, { x: i * .36 }); for (const y of [.5, 1.6, 2.6]) g.box(2.5, .1, .1, 0x5a606e, { y }); }, 7); o.gate.position.z = -3.15;
  o.sword = new THREE.Mesh(itemMeshGeo('oxidada'), mat); o.sword.position.set(1.15, .95, -.4); o.sword.rotation.set(0, .5, PI - .12); D.add(o.sword);
  o.torch = new THREE.Group(); o.torch.position.set(-1.25, 0, -.7); D.add(o.torch); mesh(o.torch, mat, g => g.cyl(.045, .06, 1, 6, 0x5a3a26).cyl(.1, .07, .16, 8, 0x4b4550, { y: .95 }), 3); o.flame = mesh(o.torch, mat, g => g.lathe([[.05, 0], [.13, .12], [.08, .34], [0, .6]], 6, 0xff8a2a, { e: 2.6, j: .02 }), 4, false); o.flame.position.y = 1.08; const h = halo(0xff9a3a, 2.4, .6); h.position.y = 1.3; o.torch.add(h);
  return under = o;
}

export class Intro {
  constructor(av, home, el, done) {
    Object.assign(this, { av, home, el, done, t: 0, i: -1, over: false }); const H = home, u = this.u = under || build();
    this.cam = new THREE.PerspectiveCamera(40, 1, .1, 120); this.pos = V(0, 3, 9); this.look = V(0, 1, 0);
    // decorado de la aldea: se guarda la luz del menú para devolverla al salir
    this.old = { bg: H.scene.background.clone(), fog: H.scene.fog, sc: H.sun.color.clone(), si: H.sun.intensity, hc: H.hemi.color.clone(), hi: H.hemi.intensity, hide: [H.ax, H.card, H.hero?.group, ...(H.fam || []).map(m => m.group)].filter(Boolean).map(o => [o, o.visible]) };
    H.scene.fog = H.scene.fog.clone(); const G = this.g = new THREE.Group(); H.scene.add(G); const mat = this.mat = makeMat();
    const fam = (i, gear = {}) => makeHero({ ...DEF_AVATAR, skin: av.skin, ...FAMILY[i].av, helm: false }, gear);
    this.ines = fam(0, { arco: 'caza' }); this.mara = fam(1); this.bruno = fam(2, { arma: 'hacha' }); this.teo = fam(3, { arma: 'oxidada' }); this.F = [this.ines, this.mara, this.bruno, this.teo];
    this.hero = makeHero({ ...av, helm: false }); this.armed = makeHero({ ...av, helm: false }, { arma: 'oxidada' }, { torch: true, hand: 'arma' }); this.eco = makeEnemy('eco'); this.foes = ['reyoseo', 'granlimo', 'gorrak'].map(makeEnemy);
    // caldero, diana y flecha
    this.pot = mesh(G, mat, g => { for (let i = 0; i < 7; i++) g.rock(.16, 0x8d8790, { x: Math.cos(i * .9) * .6, z: Math.sin(i * .9) * .6, y: .06 }); for (let i = 0; i < 4; i++) g.box(.1, .8, .1, 0x5a3424, { ry: i * .8, rx: 1.3, y: .05 }); g.lathe([[.1, .22], [.42, .3], [.56, .62], [.46, .92], [.52, .98]], 11, 0x3a3944).lathe([[0, .86], [.45, .87]], 11, 0x8fd64a, { e: .5 }); g.lathe([[.08, 0], [.26, .14], [.12, .34], [0, .5]], 6, 0xff8a2a, { e: 2 }); }, 3); this.pot.position.set(-1.9, 0, 2);
    this.butt = mesh(G, mat, g => { g.at(0, 1.1, 0, 0, g => { for (const [r, c, z] of [[.55, 0xd9b36a, 0], [.4, 0xb8322f, .03], [.24, 0xf1e3c0, .05], [.1, 0xb8322f, .07]]) g.lathe([[0, .05], [r, .05], [r, -.05]], 14, c, { rx: PI / 2, z }); }); for (const s of [-1, 1]) g.box(.08, 1.5, .08, 0x6b3f22, { x: s * .35, z: -.14, rz: s * .14 }); }, 4); this.butt.position.set(-6.6, 0, .9); this.butt.rotation.y = PI / 2 - .05;
    this.arrow = new THREE.Mesh(itemMeshGeo('flecha'), mat); this.arrow.visible = false; G.add(this.arrow);
    this.bub = this.F.map((m, i) => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ color: 0xa884ff, transparent: true, opacity: .2, depthWrite: false })); const h = halo(VOICE[i], 3.2, .45); b.add(h); G.add(b); b.visible = false; return b; });
    this.orbs = VOICE.map(c => { const h = halo(c, 1.5, 1), o = new THREE.Group(), m = new THREE.Mesh(new THREE.IcosahedronGeometry(.16, 1), new THREE.MeshBasicMaterial({ color: c })); o.add(h, m); return o; });
    this.aura = halo(0x8a5cff, 11, .5); this.stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 260 }, () => { const a = Math.random() * 6.3, e = .12 + Math.random() * 1.1; return [Math.cos(a) * Math.cos(e) * 60, Math.sin(e) * 60, Math.sin(a) * Math.cos(e) * 60]; }).flat(), 3)), new THREE.PointsMaterial({ color: 0xcfc4ff, size: .22, fog: false })); G.add(this.stars);
    this.pl = new THREE.PointLight(0x9a6bff, 0, 26, 1.3); G.add(this.pl);
    el.innerHTML = `<div class="veil on"></div><button class="skip2">Saltar</button><button class="talk"></button><div class="verse" aria-live="polite"></div><div class="dots" aria-hidden="true">${STORY.map(() => '<i></i>').join('')}</div>`;
    this.veil = el.querySelector('.veil'); el.onclick = () => this.next(); el.querySelector('.skip2').onclick = e => { e.stopPropagation(); this.end(); };
    const tk = el.querySelector('.talk'), lab = () => { tk.textContent = store.opt.voz ? 'Narrador: sí' : 'Narrador: no'; tk.setAttribute('aria-pressed', !!store.opt.voz); }; if (tk) { lab(); tk.onclick = e => { e.stopPropagation(); store.opt.voz = !store.opt.voz; store.saveOpt(); lab(); if (!store.opt.voz) this.hush(); tk.blur(); }; }
    this.key = e => { if (e.code === 'Escape') this.end(); else if (['Space', 'Enter', 'ArrowRight'].includes(e.code) && !e.repeat && e.target.tagName !== 'BUTTON') this.next(); else return; e.preventDefault(); e.stopImmediatePropagation(); }; addEventListener('keydown', this.key, true);
    this.shot(0);
  }
  /* ---------- guion ---------- */
  hush() { this.utt = null; this.src?.stop(); this.src = null; ducking(false); synth?.cancel(); }
  say(text) {
    this.lt = 0; this.spoken = true; if (!store.opt.voz) return; const id = this.utt = {}, key = `${this.i}${this.ln}${this.i === 6 && this.ln === 0 && this.av.sex === 'm' ? 'm' : ''}`; this.spoken = false; this.heard = false;
    const done = () => { if (this.utt === id) { this.spoken = true; this.utt = null; this.src = null; } };
    loadNarrator().then(R => R && narrate(R, key, done)).then(src => {
      if (this.utt !== id) { src?.stop(); return; } if (src) { this.src = src; this.heard = true; ducking(true); return; }
      if (!voice || !synth) { done(); return; } const q = new SpeechSynthesisUtterance(text.replace(/[:;,]$/, '.')); q.voice = voice; q.lang = voice.lang; q.rate = .88; q.pitch = .8; q.volume = clamp(store.opt.vol * 1.25, .3, 1); this.q = q; q.onstart = () => { this.heard = true; }; q.onend = q.onerror = done; ducking(true); synth.speak(q);
    });
  }
  line(n) { this.ln = n; const V = this.el.querySelector('.verse'), p = document.createElement('p'); const text = this.av.sex === 'm' ? STORY[this.i][n].replace('solo a', 'sola a') : STORY[this.i][n]; p.innerHTML = text.split(' ').map((w, i) => `<span style="animation-delay:${(i * .13).toFixed(2)}s">${w}</span>`).join(' '); V.append(p); this.say(text); this.on?.(n); }
  shot(i) {
    if (i >= STORY.length) return this.end(); this.hush(); this.i = i; this.ln = -1; this.st = 0; this.out = 0; this.lt = 0; this.spoken = true; this.el.querySelector('.verse').innerHTML = ''; this.el.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k <= i)); this.fired = new Set(); this.on = null; this.fresh = true;
    this.pot.visible = i === 0; this.butt.visible = i === 1; this.home.mat.userData.u.uEm.value = i < 3 ? 1 : 2.2; this.arrow.visible = false; this.bub.forEach(b => b.visible = false); this.orbs.forEach(o => { o.removeFromParent(); o.visible = true; o.scale.setScalar(1); }); [...this.F, this.hero, this.armed, this.eco, ...this.foes].forEach(m => { m.group.removeFromParent(); m.group.rotation.set(0, 0, 0); m.group.visible = true; }); this.aura.removeFromParent(); this.stars.visible = i === 2 || i === 3; this.pl.intensity = 0; this.u.p.forEach(p => p.intensity = 0); this.old.hide.forEach(([o]) => o.visible = false); this.flash = 0; this.shake = 0;
    const night = i === 2 || i === 3, H = this.home; if (i < 4) { H.scene.background.set(night ? 0x120c26 : 0xf0d6b4); H.scene.fog.color.set(night ? 0x1a1236 : 0xe8cfae); H.scene.fog.near = night ? 9 : 22; H.scene.fog.far = night ? 44 : 70; H.sun.color.set(night ? 0x7a78d8 : 0xffcf94); H.sun.intensity = night ? 1 : 3.2; H.hemi.color.set(night ? 0x5a50a0 : 0xffe9cf); H.hemi.intensity = night ? .62 : 1.5; }
    this.scene = i < 4 ? H.scene : this.u.S; setZone(i < 2 ? 'cuento' : i === 7 ? 'piedra' : i === 6 ? 'azul' : 'noche'); ambient({ fire: i === 0 ? .5 : i > 5 ? .6 : 0, heart: 0 }); this['s' + i](); this.step(0);
    setTimeout(() => this.veil.classList.remove('on'), 60);
  }
  put(m, P, x, y, z, ry = 0, s) { P.add(m.group); m.group.position.set(x, y, z); m.group.rotation.y = ry; if (s) { m.s0 ??= m.group.scale.x; m.group.scale.setScalar(m.s0 * s); } return m; }
  /** Ejecuta algo una sola vez al llegar a un momento de la escena. */
  at(t, k, f) { if (this.st >= t && !this.fired.has(k)) { this.fired.add(k); f(); } }
  every(d, k, f, off = 0) { const n = Math.floor((this.st - off) / d); if (n >= 0 && this.fired[k] !== n) { this.fired[k] = n; f(); } }

  s0() { this.put(this.bruno, this.g, 1.95, 0, 1.25, -PI / 2); this.put(this.mara, this.g, -1.9, 0, 1.05, 0); this.put(this.hero, this.g, .3, 0, 3.9, -2.5); this.put(this.teo, this.g, -.9, 0, 3.3, .5); this.cams = [[4.4, 5.6, 13.5, -.2, 1.2, 0], [2.6, 3.2, 9.6, .2, 1, 1.2], [3.9, 1.9, 5.2, 1.2, 1, 1.2], [-3.6, 1.9, 5.4, -1.7, .95, 1.4]]; }
  a0(t, dt) { const c = (t % 1.5) / 1.5; pose(this.bruno, st(t, { atk: c, combo: 2, heavy: 1 }), dt); this.every(1.5, 'chop', () => this.st > .6 && sfx('chop', { v: this.ln === 2 ? .9 : .4, pan: .4 }), .62); pose(this.mara, st(t, { cast: false }), dt); this.mara.rig.aR.rotation.set(-1.1 + Math.sin(t * 2) * .12, 0, Math.cos(t * 2) * .25); this.mara.rig.aRe.rotation.x = -.5; this.every(1.9, 'bub', () => sfx('bubble', { v: this.ln === 3 ? .8 : .3, pan: -.5 })); pose(this.hero, st(t), dt); pose(this.teo, st(t, { spd: 0, cast: Math.sin(t * 1.6) > .5 }), dt); }

  s1() { this.put(this.ines, this.g, -1.9, 0, .9, -PI / 2); this.put(this.hero, this.g, 1.9, 0, 3.3, -.3); this.put(this.teo, this.g, 1.9, 0, 4.4); this.cams = [[-.3, 1.9, 4.6, -2.7, 1.2, .6], [3.6, 2.1, 8.2, 1.5, .9, 3.2], [2.6, 1.25, 6.9, 1.9, .8, 3.6], [1.2, 1.5, 6.6, 1.9, 1, 3.3]]; }
  a1(t, dt) {
    const c = this.st % 2.6, A = clamp(c / 1.3, 0, 1) * (c < 1.45 ? 1 : 0); pose(this.ines, st(t, { aim: A }), dt); this.every(2.6, 'dr', () => sfx('draw', { v: this.ln < 1 ? .6 : .2, pan: -.5 }), .3); this.every(2.6, 'bow', () => sfx('bow', { v: this.ln < 1 ? .8 : .3, pan: -.5 }), 1.45); this.every(2.6, 'stk', () => sfx('stick', { v: this.ln < 1 ? .7 : .2, pan: -.8 }), 1.62);
    const f = c - 1.45; this.arrow.visible = f > 0 && f < 1.1; this.arrow.position.set(lerp(-2.6, -6.45, clamp(f / .17, 0, 1)), lerp(1.4, 1.12, clamp(f / .17, 0, 1)), .9); this.arrow.rotation.y = -PI / 2;
    const run = this.ln < 2, a = t * 1.9; if (run) { this.teo.group.position.set(1.9 + Math.sin(a) * 1.25, 0, 3.3 + Math.cos(a) * 1.15); this.teo.group.rotation.y = a + PI / 2; pose(this.teo, st(t, { spd: 3.4 }), dt); this.every(.3, 'foot', () => sfx('step', { a: 'aldea', v: .5, p: 1.3, pan: Math.sin(a) * .4 })); }
    else { const p = this.teo.group; p.position.x = damp(p.position.x, 1.35, 4, dt); p.position.z = damp(p.position.z, 4.35, 4, dt); p.rotation.y = damp(p.rotation.y % (PI * 2), .25, 5, dt); const q = (t * 1.1) % 1.4; pose(this.teo, st(t, { atk: this.ln === 2 && q < 1 ? q : -1, combo: 0, cast: this.ln === 3 }), dt); if (this.ln === 2) this.every(1.27, 'sw', () => sfx('swing', { a: 'daga', v: .4, p: 1.3 })); }
    pose(this.hero, st(t), dt); this.hero.group.rotation.y = damp(this.hero.group.rotation.y, run ? -.3 : -.35, 3, dt);
  }

  s2() { this.put(this.hero, this.g, 1.2, 0, 4.6, PI); this.put(this.eco, this.g, 1, -7, -11, 0, 2.5); this.g.add(this.aura); this.aura.scale.setScalar(16); this.cams = [[3.5, 2.6, 11, .5, 2.4, -2], [2.6, 1.5, 8.2, .8, 3.4, -6], [1.9, 1.15, 8.6, 1, 6.2, -10], [3.7, 1.1, 8.4, .9, 5.6, -9]]; this.on = n => { if (n === 1) { sfx('roar', { a: 'eco', p: .6, v: .7 }); this.shake = .5; } if (n === 2) { this.flash = 1; sfx('thunder'); this.shake = .8; } if (n === 3) sfx('whisper'); }; sfx('gust'); }
  a2(t, dt) { pose(this.hero, st(t), dt); const up = this.ln < 1 ? -8 : this.ln < 2 ? -3.5 : .2, p = this.eco.group.position; p.y = damp(p.y, up, this.ln < 2 ? .8 : 2.2, dt); pose(this.eco, st(t, { cast: this.ln > 1 }), dt); this.aura.position.set(1, p.y + 5, -12); this.aura.material.opacity = (this.ln > 0 ? .5 : .15) + Math.sin(t * 3) * .07; this.pl.position.set(1, p.y + 6, -7); this.pl.intensity = damp(this.pl.intensity, this.ln > 0 ? 62 : 10, 1.6, dt); this.every(3.1, 'wh', () => this.ln > 0 && sfx('whisper', { v: .6, pan: Math.random() * 2 - 1 })); }

  s3() {
    this.put(this.hero, this.g, .2, 0, 7, PI - .3); this.put(this.eco, this.g, 1, .2, -11, 0, 2.5); this.g.add(this.aura); this.aura.scale.setScalar(16); this.aura.position.set(1, 5.2, -12); this.F.forEach(m => m.setGear({})); this.F.forEach((m, i) => { this.put(m, this.g, 4.2, 0, -2); this.bub[i].visible = true; });
    this.cams = [[2.8, 1.8, 9.6, 3.4, 1.8, -2], [.4, 1.3, 8.9, 3, 2.6, -2.5], [1, 1.1, 9.2, 1.2, 3.1, -2], [3.4, 1.5, 8.6, 1, .75, 4.3]]; this.on = n => { if (n === 1) sfx('vanish', { p: .7 }); if (n === 2) sfx('hurt', { a: this.av.sex, v: .9, p: .9 }); if (n === 3) { sfx('vanish'); this.flash = .5; } }; sfx('voices'); sfx('vanish', { v: .5, p: .6 });
  }
  a3(t, dt) {
    const gone = this.ln === 3; if (gone) this.pl.position.set(3.5, 3.2, 7.5); else this.pl.position.set(3, 5.5, 1); this.home.mat.userData.u.uEm.value = 2.2 * Math.max(0, 1 - Math.max(0, this.st - .9) * 1.3); this.pl.intensity = damp(this.pl.intensity, gone ? 16 : 44, 2, dt); pose(this.eco, st(t, { cast: !gone }), dt); const E = this.eco.group; if (gone) E.position.y = damp(E.position.y, -9, 1.1, dt); this.aura.material.opacity = damp(this.aura.material.opacity, gone ? 0 : .5, 1.5, dt);
    this.F.forEach((m, i) => { const k = smooth((this.st - .2 - i * .35) / 7.5), a = t * .7 + i * 1.7, x = lerp(4.6 - i * .5, 1 + Math.sin(a) * 1.6, k), y = lerp(.2, 4.4 + i * .5, k), z = lerp(-1.6, -9, k), s = gone ? Math.max(0, 1 - this.lt * 1.4) : 1; m.group.position.set(x, y + Math.sin(a) * .15, z); m.group.rotation.set(Math.sin(a) * .25, a * .8, Math.cos(a) * .22); m.s0 ??= m.group.scale.x; m.group.visible = s > .02; if (s > .02) m.group.scale.setScalar(m.s0 * s); pose(m, st(t, { cast: i % 2 === 0, aim: 0 }), dt); const b = this.bub[i]; b.visible = s > .02; b.position.set(x, y + (i === 3 ? .7 : 1) + Math.sin(a) * .15, z); b.scale.setScalar((i === 3 ? 1.05 : 1.4) * Math.max(.01, s)); b.rotation.y = a; });
    const h = this.hero, run = this.ln === 1 && h.group.position.z > 4.4; if (run) { h.group.position.z -= dt * 3; h.group.position.x += dt * .9; this.every(.28, 'ft', () => sfx('step', { a: 'aldea', v: .9 })); } pose(h, st(t, { spd: run ? 4.6 : 0, cast: this.ln === 2 || this.ln === 1 && !run }), dt); if (gone) this.kneel(h, smooth(this.lt / .9));
  }
  kneel(m, k) { const r = m.rig; r.body.position.y -= .44 * k; r.lL.rotation.x = lerp(r.lL.rotation.x, -1.45, k); r.lLk.rotation.x = lerp(r.lLk.rotation.x, 1.5, k); r.lR.rotation.x = lerp(r.lR.rotation.x, .05, k); r.lRk.rotation.x = lerp(r.lRk.rotation.x, 1.55, k); r.head.rotation.x = .55 * k; r.torso.rotation.x = .28 * k; }

  s4() { const u = this.u; this.put(this.eco, u.mono, 0, .9, -1.2); this.orbs.forEach(o => u.mono.add(o)); u.key.position.set(-4, 9, 7); u.key.target.position.set(0, 0, 0); this.cams = [[0, 2.6, 10.5, 0, 3, -3], [1.6, 2.2, 8.4, 0, 4, -4], [-3, 3, 8.6, 0, 2.8, -2], [1.2, 2.3, 6.2, .1, 2.75, -1.4]]; this.on = n => { if (n === 0) sfx('voices'); if (n === 1) { sfx('crystal', { p: .6 }); this.shake = .35; } if (n === 2) [0, .35, .7].forEach(w => setTimeout(() => this.i === 4 && !this.over && sfx('orb', { p: 1 + w * .4, pan: w * 2 - .7 }), w * 1000)); if (n === 3) sfx('cast', { p: .7 }); }; }
  a4(t, dt) {
    const u = this.u; pose(this.eco, st(t, { cast: this.ln < 2 }), dt); if (this.ln === 3) { const r = this.eco.rig || this.eco; r.aL.rotation.set(-1.5, 0, .1); r.aLe.rotation.x = -.5; } u.stone.position.y = 4.1 + Math.sin(t * .8) * .12; u.glow.material.opacity = (this.ln > 0 ? .7 : .4) + Math.sin(t * 3) * .12; u.runeM.userData.u.uGlow.value.setScalar(this.ln > 0 ? .5 + Math.sin(t * 4) * .4 : 0);
    this.orbs.forEach((o, i) => { const a = t * .9 + i * PI / 2, q = V(Math.cos(a) * 2.5, 3.6 + Math.sin(a * 2) * .35, -3.4 + Math.sin(a) * 1.7); if (this.ln >= 2 && i < 3) { const k = smooth((this.ln > 2 ? 9 : this.lt - i * .35) / 1.5); q.lerp(V([-10, 0, 10][i], 2 + k, [1, 9.5, 1][i]), k); o.visible = k < .98; } if (this.ln === 3 && i === 3) q.lerp(V(.62, 2.75, -.35), smooth(this.lt / 1.2)); o.position.copy(q); });
    u.p[0].color.set(0xa07cff); u.p[0].position.set(0, 4.3, -1.6); u.p[0].intensity = this.ln > 0 ? 42 : 24; u.p[1].color.set(VOICE[3]); u.p[1].position.copy(this.orbs[3].position); u.p[1].intensity = 9; u.p[2].color.set(0xffa868); u.p[2].position.set(-3, 3, 4); u.p[2].intensity = 12;
  }

  s5() { const u = this.u, P = u.hall; this.F.forEach((m, i) => { m.s0 ??= m.group.scale.x; m.group.scale.setScalar(m.s0); u.cages[i].g.add(m.group); m.group.position.set(0, .24, 0); u.cages[i].h.material.opacity = 0; }); const E = [...this.foes, this.eco]; E.forEach((m, i) => this.put(m, P, [-10.5, -3.5, 3.5, 10.5][i] + 1.35, i === 3 ? .1 : 0, -.3, -.35, [.8, .62, .78, .82][i])); this.E = E; u.key.position.set(-4, 9, 67); u.key.target.position.set(0, 0, 60); this.cams = [-10.5, -3.5, 3.5, 10.5].map(x => [x - .5, 2, 66.6, x + .15, 1.45, 59.4]); this.on = n => { sfx('cage', { p: 1 + n * .06 }); setTimeout(() => this.i === 5 && !this.over && sfx('roar', { a: ['reyoseo', 'granlimo', 'gorrak', 'eco'][n], v: .5 }), 620); }; }
  a5(t, dt) { const u = this.u, n = Math.max(0, this.ln), x = [-10.5, -3.5, 3.5, 10.5][n]; this.F.forEach((m, i) => { pose(m, st(t + i, { cast: false }), dt); m.rig.aL.rotation.set(-1.35, 0, .12); m.rig.aR.rotation.set(-1.35, 0, -.12); m.rig.aLe.rotation.x = m.rig.aRe.rotation.x = -.5; u.cages[i].h.material.opacity = damp(u.cages[i].h.material.opacity, i <= this.ln ? .55 : 0, 4, dt); }); this.E.forEach((m, i) => pose(m, st(t + i * 2, { wind: i === this.ln && this.lt > .5 && this.lt < 1.9 ? 1 : 0 }), dt)); const on = this.ln < 0 ? 0 : 1; u.p[0].color.set(0xffb060); u.p[0].position.set(x + .6, 3.4, 62.6); u.p[0].intensity = damp(u.p[0].intensity, on * 46, 6, dt); u.p[1].color.set(VOICE[n]); u.p[1].position.set(x - 1.1, 1.8, 60.9); u.p[1].intensity = damp(u.p[1].intensity, on * 12, 6, dt); }

  cell(ry) { const u = this.u; u.key.position.set(57, 9, 6); u.key.target.position.set(60, 0, 0); u.gate.position.y = 0; u.torch.visible = u.sword.visible = true; this.hx = ry; }
  s6() { this.cell(); this.put(this.hero, this.u.cell, .1, 9, 1.1, .5); this.cams = [[60, 2.9, 7.4, 60, 2.2, 0], [58.2, 1.7, 5.2, 60.1, .4, .9], [61.9, 1.1, 2.5, 61.1, .75, -.4], [57.5, 1.5, 2.6, 58.8, 1, -.7]]; this.on = n => { if (n === 1) { sfx('snuff', { v: .3 }); } if (n === 2) sfx('swing', { a: 'espada', v: .6, p: .7 }); if (n === 3) sfx('ignite'); }; sfx('gust'); }
  a6(t, dt) {
    const u = this.u, h = this.hero, g = h.group, k = clamp((this.st - .9) / .75, 0, 1); g.position.y = lerp(8, 0, k * k); g.rotation.y = .5 + (1 - k) * 2; pose(h, st(t, { dead: k < 1 ? .55 : 1 }), dt); if (k < 1) { h.rig.aL.rotation.z = 1.6 + Math.sin(t * 13) * .3; h.rig.aR.rotation.z = -1.6 - Math.cos(t * 12) * .3; } this.at(1.65, 'slam', () => { sfx('slam'); sfx('hurt', { a: this.av.sex, v: .7 }); this.shake = .9; });
    this.fire(t); const lit = this.ln === 3; u.p[0].intensity *= lit ? 1.5 : .8; u.p[1].color.set(0xbcd0ff); u.p[1].position.set(61.3, 2.3, .8); u.p[1].intensity = this.ln === 2 ? 11 : 4;
  }
  fire(t) { const u = this.u, f = Math.sin(t * 13) * .1 + Math.sin(t * 21) * .06; u.flame.scale.set(1 - f * .5, 1 + f * 1.5, 1 - f * .5); u.p[0].color.set(0xff9a48); u.p[0].position.set(58.9, 1.7, -.4); u.p[0].intensity = 17 + f * 24; }

  s7() { this.cell(); this.put(this.hero, this.u.cell, .1, 0, 1.1, .5); this.put(this.armed, this.u.cell, .1, 0, 1.1, PI); this.armed.group.visible = false; this.orbs.forEach((o, i) => { this.u.cell.add(o); o.scale.setScalar(.01); }); this.cams = [[58.4, 1.5, 5, 60.1, .8, .8], [60.9, 1.9, 4.9, 60, 1.5, -3.5], [60.5, 1.25, 4.3, 60, 1.5, -1], [60, 1.9, 5.6, 60, 1.35, -5]]; this.on = n => { if (n === 0) sfx('voices', { v: .6 }); if (n === 1) { sfx('ignite'); sfx('equip', { a: 'arma', v: .8 }); } if (n === 2) { sfx('gate'); this.shake = .3; } if (n === 3) sfx('level', { v: .5 }); }; }
  a7(t, dt) {
    const u = this.u, rise = smooth((this.st - .7) / 1.6), h = this.hero, A = this.armed, on = this.ln >= 1; if (!on) { pose(h, st(t, { dead: 1 - rise }), dt); h.group.rotation.y = .5; if (rise >= 1) this.kneel(h, 0); } h.group.visible = !on; A.group.visible = on; u.torch.visible = u.sword.visible = !on;
    const go = this.ln === 3; if (go) { A.group.position.z -= dt * 2.1; this.every(.36, 'ft', () => sfx('step', { v: clamp(1 - this.lt / 5, .2, 1), a: 'azul' })); } pose(A, st(t, { spd: go ? 2.4 : 0, atk: -1 }), dt); u.gate.position.y = damp(u.gate.position.y, this.ln >= 2 ? 3.1 : 0, 2.1, dt);
    this.orbs.forEach((o, i) => { const k = smooth((this.st - .5 - i * .4) / 1.2) * (go ? 1 : .9); o.scale.setScalar(Math.max(.01, k * .8)); const a = t * .8 + i * 1.57; o.position.set(Math.cos(a) * .75, 1.55 + Math.sin(a * 1.3) * .35, -5 - i * .5 - (go ? this.lt * 1.9 : 0)); });
    this.fire(t); if (on) { u.p[0].position.set(60 + .6, 2, A.group.position.z + .3); u.p[0].intensity *= 1.5; } u.p[1].color.set(0xffc98a); u.p[1].position.set(60, 1.8, -5.4 - (go ? this.lt * 1.9 : 0)); u.p[1].intensity = 15 * rise; u.p[2].color.set(0x8fa0ff); u.p[2].position.set(57.5, 3, 3); u.p[2].intensity = 5;
  }

  /* ---------- tiempo ---------- */
  next() { if (this.over || this.out) return; const V = this.el.querySelector('.verse'); sfx('tick'); if (this.ln < 3) { V.querySelectorAll('span').forEach(s => s.style.animation = 'none'); this.hush(); this.line(this.ln + 1); } else this.leave(); }
  leave() { if (this.out) return; this.out = .001; this.veil.classList.add('on'); }
  step(dt) {
    if (this.over) return; this.t += dt; this.st += dt; this.lt += dt; const L = this.ln < 0 ? 0 : STORY[this.i][this.ln].length, wait = this.ln < 0 ? 1.1 : this.ln === 3 ? 3.4 : 1.35 + L * .062;
    // Si la voz no arranca o se queda colgada, el relato sigue por tiempo.
    if (!this.spoken && (!this.heard && this.lt > 2.2 || this.lt > 9)) { this.hush(); this.spoken = true; }
    if (!this.out && this.spoken && this.lt > wait) { if (this.ln < 3) this.line(this.ln + 1); else this.leave(); }
    if (this.out) { this.out += dt; if (this.out > .6) return this.shot(this.i + 1); }
    this['a' + this.i](this.t, dt);
    const tall = gfx.h > gfx.w, c = this.cams[clamp(this.ln, 0, 3)], P = V(...c), Lk = V(...c.slice(3)), far = tall ? (this.i === 5 ? 1.6 : 1.32) : 1; P.sub(Lk).multiplyScalar(far).add(Lk); P.y = Math.max(.6, P.y); P.x += Math.sin(this.t * .35) * .25; P.y += Math.sin(this.t * .5) * .08;
    if (this.fresh) { this.fresh = false; this.pos.copy(P).sub(Lk).multiplyScalar(1.12).add(Lk); this.look.copy(Lk); } const k = calm ? 9 : this.i === 5 ? 3 : 1.15; this.pos.lerp(P, 1 - Math.exp(-k * dt)); this.look.lerp(Lk, 1 - Math.exp(-k * dt)); this.cam.position.copy(this.pos);
    if (this.shake > .01 && store.opt.shake && !calm) { this.cam.position.x += Math.sin(this.t * 61) * this.shake * .07; this.cam.position.y += Math.cos(this.t * 53) * this.shake * .07; this.shake *= Math.exp(-3 * dt); } this.cam.lookAt(this.look);
    if (this.i < 4 && this.i > 1) { if (this.flash > .01) { this.flash *= Math.exp(-3.4 * dt); } const f = calm ? 0 : this.flash; this.home.hemi.intensity = .62 + f * 2.2; this.home.scene.background.set(0x120c26).lerp(new THREE.Color(0x8f84d8), f * .6); }
    this.home.smoke.forEach(h => h.visible = this.i < 2); this.home.t += dt; if (this.i < 2) this.home.smoke.forEach((h, i) => { const k = (this.home.t * .12 + i / 10) % 1; h.position.set(3.9 + k * 2.2, 5.6 + k * 4.5, -4 - k); h.scale.setScalar(.5 + k * 2.4); h.material.opacity = .28 * (1 - k) * smooth(k * 6); });
  }
  end() {
    if (this.over) return; this.over = true; this.hush(); removeEventListener('keydown', this.key, true); this.veil.classList.add('on'); ambient({ fire: 0 }); setTimeout(() => this.done(), 380);
  }
  dispose() {
    forgetTape();    const H = this.home, o = this.old; H.scene.background.copy(o.bg); H.scene.fog = o.fog; H.sun.color.copy(o.sc); H.sun.intensity = o.si; H.hemi.color.copy(o.hc); H.hemi.intensity = o.hi; o.hide.forEach(([m, v]) => m.visible = v); H.smoke.forEach(h => h.visible = true); H.first = true; H.mat.userData.u.uEm.value = 1;
    for (const m of [...this.F, this.hero, this.armed, this.eco, ...this.foes]) { m.group.removeFromParent(); m.group.traverse(q => { if (q.isMesh && !q.userData.shared && [...this.F, this.hero, this.armed].includes(m)) q.geometry.dispose(); }); } this.orbs.forEach(o => o.removeFromParent()); H.scene.remove(this.g); [this.pot, this.butt, this.stars, ...this.bub].forEach(m => m.geometry.dispose());
  }
}
