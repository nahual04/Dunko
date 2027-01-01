// Motor de juego: héroes, enemigos, jefes, combate, objetos interactivos, campaña y Versus.
import * as THREE from 'three';
import { mulberry, clamp, lerp, damp, angDiff, smooth, halo, haloTexture, makeMat, Geo } from './geo.js';
import { ZONES, ENEMIES, ITEMS, CLASSES, LOOT, TOOLS, FAMILY, canForge, forgeInto } from './data.js';
import { makeHero, makeEnemy, pose, itemMeshGeo, DEF_AVATAR } from './models.js';
import { campaign, versusMaze, CELL, DUNGEONS, regionOf } from './world.js';
import { entMesh } from './ents.js';
import { RUNES } from './scenes.js';
import { gfx } from './gfx.js';
import { inp, take } from './input.js';
import { sfx, setZone, ambient } from './audio.js';
import { store, award, count } from './save.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = Math.random, tmpC = new THREE.Color(), WHITE = new THREE.Color(1, 1, 1);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const pick = L => L[Math.floor(rnd() * L.length)];

export const gearScore = id => { const i = ITEMS[id]; return i ? (i.atk || 0) * (i.spd || 1) * (i.slot === 'arma' || i.slot === 'arco' ? 1 : 2) + (i.def || 0) * 1.5 + (i.hp || 0) * .4 + (i.crit || 0) * 60 + (i.regen || 0) * 12 + i.t : 0; };
export function heroStats(av, gear, lvl) {
  const c = CLASSES[av.cls], s = { hp: 100 + c.hp + (lvl - 1) * 9, atk: c.atk + (lvl - 1) * 1.7, def: c.def + (lvl - 1) * .6, crit: .05 + c.crit, spd: 5.3 + c.spd, regen: 0, blk: 0, wspd: 1, reach: 0, bow: 0, bspd: 1 };
  for (const k in gear) { const i = ITEMS[gear[k]]; if (!i) continue; s.def += i.def || 0; s.hp += i.hp || 0; s.crit += i.crit || 0; s.regen += i.regen || 0; if (k === 'arma') { s.atk += i.atk; s.wspd = i.spd; s.reach = i.reach || 0; } else if (k === 'arco') { s.bow = i.atk; s.bspd = i.spd; } else s.atk += i.atk || 0; if (i.blk) s.blk = i.blk; }
  s.bow = s.bow ? (s.bow + (lvl - 1) * 1.5) * (av.cls === 'montaraz' ? 1.3 : 1) : 0; return s;
}

export class Game {
  /** ui: interfaz con los métodos que dibujan el HUD. */
  constructor(mode, ui, o) {
    Object.assign(this, { mode, ui, t: 0, paused: false, over: false, actors: [], shots: [], fxs: [], pickups: [], shake: 0, stop: 0, camYaw: PI, camPitch: store.opt.cam === 'hombro' ? .5 : .98, camDist: store.opt.cam === 'hombro' ? 7.4 : 13.5, nid: 1 });
    this.vs = mode === 'vs'; this.net = o.net || null; this.host = !this.net || this.net.host; this.save = o.save || null; this.o = o;
    const S = this.scene = new THREE.Scene(); S.background = new THREE.Color(0); S.fog = new THREE.Fog(0, 20, 58); this.cam = new THREE.PerspectiveCamera(50, 1, .1, 90);
    this.w = this.vs ? versusMaze(o.seed, o.players.length) : campaign(); S.add(this.w.group);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); this.sun = new THREE.DirectionalLight(0xffffff, 1); this.sun.castShadow = true; const hi = gfx.quality === 'alta';
    this.sun.shadow.mapSize.setScalar(hi ? 2048 : 1024); Object.assign(this.sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 60 }); this.sun.shadow.normalBias = .05; this.sun.shadow.bias = -.0006;
    this.lamp = new THREE.PointLight(0xffa552, 26, 13, 1.7); if (hi) { this.lamp.castShadow = true; this.lamp.shadow.mapSize.setScalar(512); this.lamp.shadow.bias = -.004; this.lamp.shadow.normalBias = .06; }
    this.pool = Array.from({ length: this.vs ? 0 : { baja: 1, media: 2, alta: 3 }[gfx.quality] }, () => new THREE.PointLight(0xffa552, 0, 17, 1.5)); this.dk = 0; if (this.pool.length) S.add(...this.pool);
    this.flash = new THREE.PointLight(0xffffff, 0, 12); S.add(this.hemi, this.sun, this.sun.target, this.lamp, this.flash);
    this.initParticles(); this.flags = this.save ? this.save.flags : {};
    for (const e of this.w.ents) { S.add(entMesh(e, this.w)); this.initEnt(e); }
    this.arcG = arcGeo(); this.ringG = new THREE.RingGeometry(.86, 1, 40).rotateX(-PI / 2); this.discG = new THREE.CircleGeometry(1, 36).rotateX(-PI / 2);
    this.lockRing = new THREE.Mesh(new THREE.RingGeometry(.5, .62, 4), new THREE.MeshBasicMaterial({ color: 0xffd35a, transparent: true, opacity: .95, depthTest: false })); this.lockRing.renderOrder = 9; this.lockRing.visible = false; S.add(this.lockRing);
    if (this.vs) this.setupVs(o); else this.setupRpg();
    const p = this.me; this.camPos = V(p.pos.x, p.pos.y + 8, p.pos.z + 8); this.camYaw = p.yaw + PI; this.zoneNow = null; this.applyZone(1); this.roomName = '';
    this.updateCam(1, true);
  }

  /* ================= creación ================= */
  hero(av, gear, lvl, x, z, o = {}) {
    const m = makeHero(av, gear), a = { id: this.nid++, k: 'hero', av, gear: { ...gear }, lvl, m, pos: V(x, this.w.ground(x, z), z), yaw: PI, r: .36, name: av.name, team: 'h', st: 100, skill: 0, alive: true, ...this.timers(), ...o };
    a.s = heroStats(av, a.gear, lvl); a.max = a.s.hp; a.hp = a.max; this.scene.add(m.group); this.actors.push(a); return a;
  }
  /* ---- manos: la antorcha ocupa la izquierda; en la otra cabe un arma de una mano o el escudo ---- */
  dress(a) { a.m.setGear(a.gear, { torch: a.torch, hand: a.hand }); }
  handOf(a) { return !a.torch ? 'ambas' : a.hand === 'escudo' && a.gear.escudo ? 'escudo' : ITEMS[a.gear.arma]?.h2 ? '' : 'arma'; }
  noHit(a) { const h = this.handOf(a); return h === 'escudo' ? 'Tu mano lleva el escudo:\ncambia al arma, filo agudo' + this.key('X') : h ? '' : 'Pide dos manos tu acero:\nguarda la antorcha primero' + this.key('G'); }
  key(k) { return inp.touch ? '' : ` (${k})`; }
  setTorch(a, on, hand = a.hand) {
    if (a.torch === on && a.hand === hand) return; const was = a.torch; a.torch = on; a.hand = hand; if (a.local) { this.save.torch = on; this.save.hand = hand; } if (on) { a.aim = 0; a.block = false; }
    this.dress(a); if (on !== !!was) this.snd(on ? 'ignite' : 'snuff', a.pos); if (on && !was) this.spark(a.pos.x, a.pos.y + 1.8, a.pos.z, 0xff9a3a, 14, 2, -.3); if (!a.local) return; this.refreshTools(); if (on && !was && !this.handOf(a)) this.ui.toast(this.noHit(a));
  }
  timers() { return { ps: { t: rnd() * 9, spd: 0, atk: -1, combo: 0, block: false, aim: 0, roll: -1, hurt: 0, dead: 0, wind: false, air: 0 }, atkT: -1, atkD: .4, hitOk: false, combo: 0, comboT: 0, rollT: -1, inv: 0, stun: 0, cd: rnd(), wind: -1, kx: 0, kz: 0, spdNow: 0, flash: 0, dead: 0, aim: 0, block: false }; }
  enemy(sp) {
    const d = ENEMIES[sp.kind], m = makeEnemy(sp.kind), a = { id: this.nid++, k: d.boss ? 'boss' : 'foe', kind: sp.kind, d, m, pos: V(sp.x, this.w.ground(sp.x, sp.z), sp.z), home: { x: sp.x, z: sp.z }, yaw: rnd() * 6, r: d.r, team: 'e', alive: true, sp, ...this.timers() };
    const hard = this.vs ? 1.1 : 1; a.max = a.hp = Math.round(d.hp * hard); a.s = { atk: d.atk, def: 0, crit: 0, spd: d.spd }; a.mv = 0; this.scene.add(m.group); this.actors.push(a); return a;
  }
  campAt() { return this.w.ents.find(e => e.id === this.save.at) || this.w.ents.find(e => e.id === 'h0'); }
  setupRpg() {
    const s = this.save;
    if ((s.v || 1) < 4) { // campamentos retirados: se pasa al más cercano que sigue en pie
      const M = { h1: 'h0', h4: 'h0', h6: 'h2', h8: 'h7', h9: 'h3', h10: 'h5', h11: 'h2', h12: 'h3' }; if (s.camps) s.camps = [...new Set(s.camps.map(c => M[c] || c))]; s.at = M[s.at] || s.at; for (const D of DUNGEONS) if (s.flags['boss_' + D.boss]) s.flags[D.gate] = 1;
    }
    const h = this.campAt();
    const start = !s.time ? this.w.start : { x: h.x, z: h.z + 1.6 }; this.me = this.hero(s.av, s.gear, s.lvl, start.x, start.z, { local: true });
    const old = n => this.w.rooms.some(r => r.name === n && s.seen.includes(r.id)), F = this.flags; if (!s.tools.includes('antorcha')) s.tools.unshift('antorcha'); this.me.hand = s.hand ||= 'arma'; if (s.torch) { this.me.torch = true; this.dress(this.me); }
    // partidas anteriores a las salas a oscuras: lo que ya se había cruzado queda encendido
    if ((s.v || 1) < 2) { s.v = 2; if (old('Cripta Carmesí') || F.boss_reyoseo) F.l1 = F.l2 = F.gL1 = 1; if (old('Laboratorio de Morvo') || F.boss_granlimo) F.l3 = F.l4 = F.l5 = F.gL2 = 1; }
    s.v = 4; s.camps ||= [...new Set(['h0', s.at])]; s.inv = s.inv.filter(id => ITEMS[id]);
    for (const e of this.w.ents) if (e.k === 'jaula') { const f = e.who = FAMILY.find(f => f.id === e.id); e.npc = makeHero({ ...DEF_AVATAR, skin: s.av.skin, helm: false, ...f.av }); e.npc.group.position.y = .26; e.g.add(e.npc.group); e.faceY = Math.PI; }
    if (!this.w.fits(this.me.pos.x, this.me.pos.z, this.me.pos.y, .4)) this.near(this.me.pos, h);
    this.w.rooms.forEach(r => r.seen = s.seen.includes(r.id)); this.spawnFoes(); this.refreshTools(); this.applyFlags(true);
  }
  near(p, h) { for (let k = 0; k < 16; k++) { const a = k * PI / 8, x = h.x + Math.sin(a) * 1.7, z = h.z + Math.cos(a) * 1.7, y = this.w.ground(x, z); if (this.w.fits(x, z, y, .4)) { p.set(x, y, z); return; } } }
  spawnFoes() {
    for (const a of [...this.actors]) if (a.team === 'e') this.remove(a);
    for (const sp of this.w.spawns) if (!(sp.boss && this.flags['boss_' + sp.kind])) this.enemy(sp);
  }
  remove(a) { this.scene.remove(a.m.group); a.gone = true; this.actors.splice(this.actors.indexOf(a), 1); if (a.tele) this.scene.remove(a.tele); }
  setupVs(o) {
    this.left = o.players.length; this.shadowR = 999; const base = { arma: 'oxidada', arco: 'caza', escudo: 'tabla' };
    o.players.forEach((p, i) => { const s = this.w.starts[i], a = this.hero(p.av, base, 1, s.x, s.z, { pid: p.id, bot: !!p.bot, local: p.id === o.me, team: 'p' + i, kills: 0, pots: 2, inv: ['oxidada', 'caza', 'tabla'], fire: false }); a.remote = !a.local && !(p.bot && this.host); a.yaw = Math.atan2(this.w.center.x - s.x, this.w.center.z - s.z); a.net = { x: s.x, z: s.z, yaw: a.yaw }; if (a.local) this.me = a; if (!a.local) this.tag(a); });
    for (const sp of this.w.spawns) this.enemy(sp); this.save = { lvl: 1, xp: 0, inv: this.me.inv, gear: this.me.gear, tools: ['antorcha', 'arco'], torch: false, hand: 'arma', pots: 2, maxPots: 5, runes: 0, flags: {}, kills: 0, av: this.me.av };
    const g = new THREE.CylinderGeometry(1, 1, 14, 64, 1, true); this.wall = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x9a5cff, transparent: true, opacity: .22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); this.wall.position.set(this.w.center.x, 5, this.w.center.z); this.wall.visible = false; this.scene.add(this.wall); this.refreshTools();
    if (this.net) { this.net.on = (m, from) => this.onNet(m, from); this.net.onleave = id => this.onLeave(id); }
  }
  tag(a) { a.tagEl = this.ui.nameTag(a.name); }

  /* ================= bucle ================= */
  update(dt) {
    if (this.stop > 0) { this.stop -= dt; dt *= .12; }
    this.t += dt; const me = this.me; this.w.tick(this.t, me.pos.x, me.pos.z);
    if (!this.paused) {
      if (me.alive && !this.over) this.control(dt); else this.look(dt);
      for (const a of this.actors) if (a.alive) { if (a.remote) this.remote(a, dt); else if (a.k === 'hero') { if (a.bot) this.bot(a, dt); this.heroStep(a, dt); } else if (this.host) this.foe(a, dt); else this.foeRemote(a, dt); } else a.dead = Math.min(1, a.dead + dt * 1.8);
      this.separate(); this.stepShots(dt); this.stepEnts(dt); this.stepPickups(dt); if (this.vs) this.vsStep(dt); else if (this.save) this.save.time += dt;
      if (this.net) this.netStep(dt);
    }
    for (const a of [...this.actors]) this.present(a, dt);
    this.stepFx(dt); this.stepParticles(dt); this.updateCam(dt); this.applyZone(dt); this.hud(dt);
  }

  /* ================= control del jugador ================= */
  look(dt) { this.camYaw -= inp.lx; this.camPitch = clamp(this.camPitch + inp.ly, .16, 1.3); inp.lx = inp.ly = 0; if (inp.zoom) { this.camDist = clamp(this.camDist + inp.zoom * .9, 4.5, 17); inp.zoom = 0; } }
  control(dt) {
    const a = this.me, s = this.save; this.look(dt);
    const f = this.camYaw + PI, mag = Math.hypot(inp.mx, inp.mz), wa = mag > .12 ? f + Math.atan2(-inp.mx, -inp.mz) : a.yaw; a.want = mag > .12 ? Math.min(1, mag) : 0; a.wantYaw = wa;
    // la cámara acompaña el giro al caminar de lado
    if (a.want && !a.aim && inp.touch && Math.abs(inp.mx) > .25) this.camYaw -= inp.mx * dt * .85;
    if (take('torch')) this.setTorch(a, !a.torch); if (take('hand')) { if (!a.torch) this.ui.toast('Sin antorcha van tus manos\nlas dos juntas, como hermanos.'); else if (!a.gear.escudo) this.ui.toast('No hay escudo en tu morral:\nbusca en cofres, no está mal.'); else this.setTorch(a, true, a.hand === 'escudo' ? 'arma' : 'escudo'); }
    const hand = this.handOf(a); if (take('block') && a.gear.escudo && hand !== 'ambas' && hand !== 'escudo') this.ui.toast('Una mano es para el fuego:\narma o escudo van luego' + this.key('X'));
    a.block = !!inp.hold.block && !!a.gear.escudo && (hand === 'ambas' || hand === 'escudo'); if (a.torch && inp.hold.bow && inp.edge.bow && a.s.bow) this.ui.toast('Arco y antorcha no casan:\nguarda el fuego y flechas pasan' + this.key('G')); const wasAim = a.aim > 0;
    if (inp.hold.bow && a.s.bow && !a.torch && a.rollT < 0 && a.atkT < 0 && a.stun <= 0) { if (!wasAim) sfx('draw', .8); a.aim = Math.min(1, a.aim + dt * 2.3 * a.s.bspd); a.aimYaw = f; this.lock = this.findAim(a, f); if (this.lock) a.aimYaw = Math.atan2(this.lock.x - a.pos.x, this.lock.z - a.pos.z); }
    else { if (wasAim) { if (a.aim > .35 && a.stun <= 0 && a.rollT < 0) this.shoot(a, a.aimYaw, this.lock); a.aim = 0; } this.lock = null; }
    if (inp.hold.bow && !a.s.bow && take('bow')) this.ui.toast('Manos tienes, arco no:\nel Rey muerto lo guardó.'); inp.edge.bow = false;
    this.use = this.bossOn ? null : this.findUse(a); const act = this.use && !this.threat(a) ? this.use : null; this.canUse = !!act;
    const hitKey = take('attack'); if (take('use') && act) { act.fn(); if (act.swing && !this.noHit(a)) this.attack(a); }
    else if (hitKey && act) { a.aim = 0; a.comboT = 0; if (act.e) a.yaw = Math.atan2(act.e.x - a.pos.x, act.e.z - a.pos.z); act.fn(); if (act.swing && !this.noHit(a)) this.attack(a); }
    else if (hitKey) { a.aim = 0; const no = this.noHit(a); if (no) this.ui.toast(no); else if (!this.strikeWall(a)) this.attack(a); } else if (inp.hold.attack && !this.noHit(a) && a.atkT < 0 && a.comboT > 0) this.attack(a);
    if (take('roll')) this.roll(a); if (take('potion')) this.potion(a); if (take('skill')) this.skill(a);
    if (take('arrow')) { if (s.tools.includes('fuego')) { s.fire = !s.fire; sfx('ui'); this.refreshTools(); } else if (a.s.bow) this.ui.toast('Son de palo tus saetas:\naún no hay fuego en tus recetas.'); }
    if (take('cam')) { const h = store.opt.cam === 'hombro'; store.opt.cam = h ? 'tactica' : 'hombro'; this.camDist = h ? 13.5 : 7.4; this.camPitch = h ? .98 : .5; store.saveOpt(); this.ui.toast(h ? 'Cámara alta, vuelo de ave:\nmira el plano quien lo sabe.' : 'Cámara cerca, a tu espalda:\ncomo capa de esmeralda.'); }
  }
  /** ¿Hay un enemigo despierto a distancia de golpe? Entonces el botón ataca. */
  threat(a) { return this.actors.some(t => t.alive && !t.hidden && this.hostile(a, t) && (t.awake || t.k === 'hero' || this.vs) && dist(a.pos, t.pos) < 3.4 + t.r + a.s.reach && Math.abs(t.pos.y - a.pos.y) < 2); }
  findAim(a, yaw) {
    let best = null, bs = 1; const C = (x, y, z, w, ref) => { const d = Math.hypot(x - a.pos.x, z - a.pos.z); if (d > 27 || d < .5) return; const da = Math.abs(angDiff(yaw, Math.atan2(x - a.pos.x, z - a.pos.z))), k = da / w + d * .006; if (k < bs && this.w.los(a.pos.x, a.pos.y + 1.3, a.pos.z, x, y, z)) { bs = k; best = { x, y, z, ref }; } };
    for (const t of this.actors) if (t.alive && this.hostile(a, t) && !t.hidden) C(t.pos.x, t.pos.y + this.mid(t), t.pos.z, inp.touch ? .5 : .3, t);
    for (const e of this.w.ents) if (!e.done && (e.k === 'cristal' && !e.lit || (this.save.fire && (e.k === 'telarana' || e.k === 'brasero' || e.k === 'hachon')))) C(e.x, e.k === 'telarana' ? e.y0 + 1.6 : e.ty, e.z, inp.touch ? .42 : .26, e);
    return best;
  }
  mid(t) { return t.k === 'hero' ? 1.05 : t.kind === 'limo' ? .4 : t.kind === 'granlimo' ? 1 : t.kind === 'murcielago' ? 1.3 : t.kind === 'arana' ? .5 : t.k === 'boss' ? 1.7 : 1; }
  hostile(a, b) { return a.team !== b.team; }

  /* ================= héroes ================= */
  attack(a) {
    if (a.atkT >= 0 || a.rollT >= 0 || a.stun > 0 || a.st < 6) return; a.combo = a.comboT > 0 ? (a.combo + 1) % 3 : 0; a.heavy = a.combo === 2; a.atkD = (a.heavy ? .56 : .42) / a.s.wspd; a.atkT = 0; a.hitOk = false; a.st -= a.heavy ? 12 : 7; a.stD = .6; a.nAtk = (a.nAtk || 0) + 1;
    let b = null, bd = 4.2 + a.s.reach; for (const t of this.actors) if (t.alive && this.hostile(a, t) && !t.hidden) { const d = dist(a.pos, t.pos) - t.r, off = Math.abs(angDiff(a.want ? a.wantYaw : a.yaw, Math.atan2(t.pos.x - a.pos.x, t.pos.z - a.pos.z))); if (d < bd && off < 1.7) { bd = d; b = t; } }
    a.yaw = a.atkYaw = b ? Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z) : a.want ? a.wantYaw : a.yaw; a.lunge = b ? clamp(bd - .7, 0, 1.6) : .5; this.snd('swing', a.pos, { a: ITEMS[a.gear?.arma]?.k, v: a.local ? .9 : .7, p: 1 + (a.combo || 0) * .07 });
  }
  close(a) { return dist(a.pos, this.me.pos) < 20; }
  /** Sonido situado: se atenúa con la distancia y llega por el lado que toca. */
  snd(n, p, o = {}) { const q = this.me.pos, dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d > 24) return; const f = this.camYaw + PI, side = d > .3 ? (-dx * Math.cos(f) + dz * Math.sin(f)) / d : 0; sfx(n, { ...o, v: (o.v ?? 1) * (1 - d / 24) ** 1.4, pan: side * Math.min(1, d / 7) * .75 }); }
  roll(a) { if (a.rollT >= 0 || a.stun > 0 || a.st < 18) return; a.rollT = 0; a.rollYaw = a.want ? a.wantYaw : a.yaw; a.inv = .34; a.atkT = -1; a.aim = 0; a.st -= 20; a.stD = .7; a.nRoll = (a.nRoll || 0) + 1; this.snd('roll', a.pos); this.puff(a.pos, 6, 0x9a9099); }
  potion(a) {
    const o = a.local ? this.save : a; if (!o.pots || a.hp >= a.max) { if (a.local) this.ui.toast(o.pots ? 'Tu vida está toda entera:\nla poción, que espere fuera.' : 'Ni una gota en el morral:\nbusca en cofres el caudal.'); return; }
    o.pots--; a.hp = Math.min(a.max, a.hp + (a.av.cls === 'runico' ? 75 : 50)); if (a.local) { sfx('potion'); this.refreshTools(); } this.spark(a.pos.x, a.pos.y + 1, a.pos.z, 0xff6a7a, 16, 2);
  }
  shoot(a, yaw, lock) {
    const y = a.pos.y + 1.3, sp = 27, fire = a.local ? this.save.fire && !this.vs : false; let vy = 0; if (lock) { const d = Math.hypot(lock.x - a.pos.x, lock.z - a.pos.z); vy = (lock.y - y) / (d / sp); }
    this.shot({ x: a.pos.x + Math.sin(yaw) * .6, y, z: a.pos.z + Math.cos(yaw) * .6, vx: Math.sin(yaw) * sp, vy, vz: Math.cos(yaw) * sp, own: a, dmg: a.s.bow * (.55 + .45 * a.aim), k: fire ? 'fuego' : 'flecha', life: 1.3, crit: a.s.crit }); a.shootT = .22; a.yaw = yaw; this.snd('bow', a.pos); if (fire) this.snd('ignite', a.pos, { v: .5 });
  }
  skill(a) {
    if (a.skill > 0 || a.stun > 0 || a.rollT >= 0) { if (a.local && a.skill > 0) this.ui.toast('Aún descansa tu poder:\ndeja el tiempo recorrer.'); return; }
    if (a.torch && a.av.cls === 'montaraz') { this.ui.toast('Arco y antorcha no casan:\nguarda el fuego y flechas pasan' + this.key('G')); return; }
    const p = a.pos, c = a.av.cls; a.skill = 14; a.castT = .4; a.nCast = (a.nCast || 0) + 1; const near = (r, f) => { for (const t of [...this.actors]) if (t.alive && this.hostile(a, t) && dist(p, t.pos) < r + t.r) f(t); };
    if (c === 'enano') { this.snd('slam', p); this.ring(p, 5, 0xffa040); this.shakeIt(.5); near(5, t => this.damage(t, a.s.atk * 1.6, a, { stun: 1.6, kb: 5 })); }
    if (c === 'caballero') { this.snd('guard', p); a.inv = 3; a.guard = 3; a.hp = Math.min(a.max, a.hp + 35); this.ring(p, 2.2, 0xffe08a); near(3, t => this.damage(t, a.s.atk * .7, a, { kb: 7 })); }
    if (c === 'runico') { this.snd('cast', p); for (let i = 0; i < 5; i++) { const y = a.yaw + (i - 2) * .5; this.shot({ x: p.x, y: p.y + 1.6, z: p.z, vx: Math.sin(y) * 9, vy: 1, vz: Math.cos(y) * 9, own: a, dmg: a.s.atk * .85, k: 'runa', life: 3, home: 1 }); } }
    if (c === 'montaraz') { this.snd('bow', p); this.snd('swing', p, { a: 'lanza' }); const y = a.aim ? a.aimYaw : a.yaw; for (let i = -3; i < 4; i++) { const q = y + i * .13; this.shot({ x: p.x, y: p.y + 1.2, z: p.z, vx: Math.sin(q) * 25, vy: 0, vz: Math.cos(q) * 25, own: a, dmg: Math.max(a.s.bow, a.s.atk) * .8, k: 'flecha', life: .8 }); } }
    if (c === 'sombra') { this.snd('vanish', p, { v: .5, p: 1.8 }); this.snd('swing', p, { a: 'daga' }); const y = a.want ? a.wantYaw : a.yaw, x0 = p.x, z0 = p.z; this.puff(p, 14, 0x5a4a8a); this.w.move(p, Math.sin(y) * 6.5, Math.cos(y) * 6.5, a.r); a.inv = .5; for (const t of [...this.actors]) if (t.alive && this.hostile(a, t)) { const k = clamp(((t.pos.x - x0) * (p.x - x0) + (t.pos.z - z0) * (p.z - z0)) / ((p.x - x0) ** 2 + (p.z - z0) ** 2 || 1), 0, 1); if (Math.hypot(t.pos.x - lerp(x0, p.x, k), t.pos.z - lerp(z0, p.z, k)) < 1.5 + t.r) this.damage(t, a.s.atk * 1.9, a, { crit: 1 }); } this.puff(p, 14, 0x5a4a8a); }
  }
  heroStep(a, dt) {
    a.inv -= dt; a.guard = (a.guard || 0) - dt; a.stun -= dt; a.comboT -= dt; a.skill -= dt; a.castT = (a.castT || 0) - dt; a.shootT = (a.shootT || 0) - dt; a.stD = (a.stD || 0) - dt; if (a.stD <= 0 && !a.block) a.st = Math.min(100, a.st + dt * 34); if (a.s.regen) a.hp = Math.min(a.max, a.hp + a.s.regen * dt);
    let sp = 0, dir = a.yaw;
    if (a.rollT >= 0) { a.rollT += dt / .44; sp = 11.5 * (1 - a.rollT * .55); dir = a.yaw = a.rollYaw; if (a.rollT >= 1) a.rollT = -1; }
    else if (a.stun > 0) sp = 0;
    else if (a.atkT >= 0) {
      a.atkT += dt / a.atkD; dir = a.atkYaw; sp = a.atkT > .2 && a.atkT < .5 ? a.lunge * 3.4 / a.atkD * .35 : 0;
      if (a.atkT > .36 && !a.hitOk) { a.hitOk = true; this.slash(a); this.melee(a, a.s.atk * (a.heavy ? 1.6 : 1), 1.75 + a.s.reach, a.heavy ? 1.35 : 1.15, { kb: a.heavy ? 6 : 2.5, stun: a.heavy ? .35 : .18 }); }
      if (a.atkT >= 1) { a.atkT = -1; a.comboT = .4; }
    } else {
      const slow = a.aim > 0 ? .42 : a.block ? .5 : 1; sp = (a.want || 0) * a.s.spd * slow; dir = a.wantYaw ?? a.yaw; const face = a.aim > 0 ? a.aimYaw : a.block && a.blockYaw != null ? a.blockYaw : a.want ? a.wantYaw : a.yaw; a.yaw += angDiff(a.yaw, face) * (1 - Math.exp(-14 * dt));
    }
    a.kx *= Math.exp(-7 * dt); a.kz *= Math.exp(-7 * dt); const x0 = a.pos.x, z0 = a.pos.z; this.w.move(a.pos, (Math.sin(dir) * sp + a.kx) * dt, (Math.cos(dir) * sp + a.kz) * dt, a.r);
    a.pos.y = damp(a.pos.y, this.w.ground(a.pos.x, a.pos.z), 18, dt); a.spdNow = damp(a.spdNow, a.atkT >= 0 || a.rollT >= 0 ? 0 : Math.hypot(a.pos.x - x0, a.pos.z - z0) / dt, 14, dt);
    if (a.local && a.spdNow > 2) { this.stepA = (this.stepA || 0) + a.spdNow * dt; if (this.stepA > 2.1) { this.stepA = 0; this.foot = !this.foot; sfx('step', { a: this.zoneNow, v: .8, p: this.foot ? 1.08 : .94, pan: this.foot ? .12 : -.12 }); if (a.gear.armadura && !a.gear.armadura.startsWith('cuero')) sfx('mail', .8); } }
  }
  melee(a, dmg, reach, arc, fx) { let n = 0; for (const t of [...this.actors]) if (t.alive && t !== a && this.hostile(a, t) && !t.hidden) { const d = dist(a.pos, t.pos); if (d < reach + t.r && Math.abs(t.pos.y - a.pos.y) < 2 && (d < t.r + .5 || Math.abs(angDiff(a.yaw, Math.atan2(t.pos.x - a.pos.x, t.pos.z - a.pos.z))) < arc)) { this.damage(t, dmg, a, fx); n++; } } return n; }

  /* ================= daño ================= */
  damage(t, amt, src, fx = {}) {
    if (!t.alive || this.over) return; const crit = fx.crit || (src?.s && rnd() < src.s.crit); if (crit) amt *= 1.8; amt *= .9 + rnd() * .2; if (t.k === 'hero' && src?.k === 'hero') amt *= .62;
    const m = { d: Math.round(amt * 10) / 10, x: src?.pos ? src.pos.x : t.pos.x, z: src?.pos ? src.pos.z : t.pos.z, c: crit ? 1 : 0, kb: fx.kb || 0, st: fx.stun || 0, by: src?.pid || 0, u: fx.pure ? 1 : 0 };
    const mine = t.k === 'hero' ? !t.remote : this.host; if (mine) this.applyDmg(t, m, src); else { this.net.send({ k: 'hit', id: t.k === 'hero' ? t.pid : t.id, h: t.k === 'hero' ? 1 : 0, ...m }, t.k === 'hero' && !t.bot ? t.pid : undefined); this.hitFx(t, m); }
  }
  hitFx(t, m) { const y = t.pos.y + this.mid(t); t.flash = 1; this.spark(t.pos.x, y, t.pos.z, t.kind?.includes('limo') ? 0x9be04a : t.k === 'hero' ? 0xff5a4a : 0xffe2a0, m.c ? 14 : 7, 4); if (dist(t.pos, this.me.pos) < 22) { this.ui.dmg(V(t.pos.x, y + .8, t.pos.z), Math.max(1, Math.round(m.d)), m.c, t === this.me); this.snd(m.c ? 'crit' : 'hit', t.pos, { a: t.kind }); } }
  applyDmg(t, m, src) {
    if (!t.alive) return; const by = src || this.actors.find(a => a.pid === m.by), toSrc = Math.atan2(m.x - t.pos.x, m.z - t.pos.z);
    if (t.k === 'hero') {
      if (t.inv > 0 && !m.u) { if (t.guard > 0) this.snd('block', t.pos); return; }
      if (t.block && t.st > 0 && !m.u && Math.abs(angDiff(t.yaw, toSrc)) < 1.25) { m.d *= 1 - t.s.blk; t.st -= 14 + m.d; t.stD = .8; this.spark(t.pos.x + Math.sin(t.yaw) * .5, t.pos.y + 1.1, t.pos.z + Math.cos(t.yaw) * .5, 0xffe6b0, 9, 4); this.snd('block', t.pos); if (t.st <= 0) { this.snd('guard', t.pos); t.st = 0; t.stun = .9; if (t.local) this.ui.toast('¡Se quebró tu guardia entera!\nRueda, salta, sal afuera.'); } m.kb *= .4; m.st = 0; }
      if (!m.u) m.d *= 32 / (32 + t.s.def); t.hp -= m.d; this.hurtAny = true; if (t.local) { this.ui.hurt(); if (m.d > 2) this.shakeIt(.22); if (!m.u) sfx('hurt', { a: t.av.sex, p: t.av.cls === 'enano' ? .85 : 1 }); }
      if (m.d > 5 && t.atkT < 0) t.stun = Math.max(t.stun, .14);
    } else {
      if (t.hidden) return; if (t.shield > 0) { m.d *= .08; m.st = 0; if (!this.shTip) { this.shTip = true; this.ui.toast('Tres cristales son su escudo:\nrómpelos, queda desnudo.'); } this.snd('crystal', t.pos, { v: .5, p: 1.3 }); }
      if (t.stagger > 0) m.d *= 1.5; t.hp -= m.d; t.awake = true; if (t.k !== 'boss' && m.st) { t.stun = Math.max(t.stun, m.st); t.wind = -1; t.mvT = null; } if (t.k === 'boss') m.kb = 0; if (src?.local) { this.stop = m.c ? .09 : .045; }
    }
    t.kx += -Math.sin(toSrc) * m.kb; t.kz += -Math.cos(toSrc) * m.kb; if (!m.u || t.local) { if (!m.u) this.hitFx(t, m); }
    if (t.hp <= 0) this.kill(t, by, m);
  }
  kill(t, by, m) {
    t.alive = false; t.hp = 0; t.dead = 0; if (t.tele) { this.scene.remove(t.tele); t.tele = null; }
    if (t.k === 'hero') { this.heroDown(t, by, m); return; }
    this.foeDown(t, by); if (this.net) this.net.send({ k: 'md', id: t.id, by: by?.pid || 0 });
  }
  foeDown(t, by) {
    t.alive = false; t.hp = 0; if (t.k === 'boss') sfx('bossdie'); else this.snd('foe', t.pos, { a: t.kind }); this.puff(t.pos, 12, 0x6a6070); setTimeout(() => { if (!t.gone && this.actors.includes(t)) { this.puff(t.pos, 10, 0x6a6070); this.remove(t); } }, t.k === 'boss' ? 2600 : 1500);
    if (by === this.me) { award('sangre'); count('cazador'); this.save.kills++; this.xp(t.d.xp * (this.vs ? 2 : 1)); this.drop(t); } else if (by?.bot) { this.botXp(by, t); }
    if (t.k === 'boss' && !this.vs) this.bossDown(t);
  }
  drop(t) { const r = rnd(), P = { x: t.pos.x, z: t.pos.z }; if (this.vs ? r < .38 : r < .14) this.pickup(pick(LOOT[this.vs ? (rnd() < .25 ? 2 : rnd() < .5 ? 1 : 0) : clamp(this.save.runes, 0, 2)]), P); else if (r < (this.vs ? .62 : .3)) this.pickup('pocion', P); }
  xp(n) {
    const s = this.save, a = this.me; s.xp += n; let up = false; while (s.xp >= this.need()) { s.xp -= this.need(); s.lvl++; up = true; }
    if (up) { const f = a.hp / a.max; a.lvl = s.lvl; this.restat(a); a.hp = Math.max(a.hp, a.max * Math.min(1, f + .35)); sfx('level'); this.ring(a.pos, 3, 0xffd35a); this.ui.toast(`¡Nivel ${s.lvl}! Con más braveza\ncreces de pies a cabeza.`, 1); }
  }
  need() { return 34 + this.save.lvl * 26; }
  restat(a) { a.s = heroStats(a.av, a.gear, a.lvl); a.max = a.s.hp; a.hp = Math.min(a.hp, a.max); }
  heroDown(t, by, m) {
    this.puff(t.pos, 16, 0x8a2a3a); t.aim = 0; t.block = false; sfx('die');
    if (this.vs) { this.left = this.actors.filter(a => a.k === 'hero' && a.alive).length; t.place = this.left + 1; if (by && by !== t) { by.kills = (by.kills || 0) + 1; if (by === this.me) { count('duelista'); store.vs.kills++; store.saveVs(); this.pickup(pick(LOOT[2]), t.pos); this.pickup('pocion', t.pos); } } if (t.tagEl) t.tagEl.remove(); this.ui.feed(by && by !== t ? `${by.name} derrotó a ${t.name}` : m?.u ? `La Sombra devoró a ${t.name}` : `${t.name} cayó ante un monstruo`); if (!t.remote && this.net) this.net.send({ k: 'pd', id: t.pid, by: by?.pid || 0, u: m?.u || 0 }); this.vsCheck(); return; }
    this.ui.death(() => this.respawn());
  }
  respawn() { const s = this.save, a = this.me, h = this.campAt(); this.closeBoss(false); a.alive = true; a.dead = 0; a.ps.dead = 0; a.stun = a.kx = a.kz = 0; this.restat(a); a.hp = a.max; a.st = 100; s.pots = Math.max(s.pots, 2); this.near(a.pos, h); this.spawnFoes(); this.camYaw = a.yaw + PI; this.refreshTools(); this.updateCam(1, true); }

  /* ================= enemigos ================= */
  target(a) { let b = null, bd = 1e9; for (const h of this.actors) if (h.k === 'hero' && h.alive) { const d = dist(a.pos, h.pos); if (d < bd) { bd = d; b = h; } } return [b, bd]; }
  face(a, x, z, k, dt) { a.yaw += angDiff(a.yaw, Math.atan2(x - a.pos.x, z - a.pos.z)) * (1 - Math.exp(-k * dt)); }
  walk(a, tx, tz, sp, dt) {
    let gx = tx, gz = tz; a.pT = (a.pT || 0) - dt; const y = a.pos.y + .7;
    if (!(Math.abs(this.w.ground(tx, tz) - a.pos.y) < .4 && this.w.los(a.pos.x, y, a.pos.z, tx, y, tz) && !this.gap(a.pos.x, a.pos.z, tx, tz))) { if (a.pT <= 0 || !a.path) { a.path = this.w.path(a.pos.x, a.pos.z, tx, tz); a.pT = .6 + rnd() * .4; } if (!a.path) return false; while (a.path.length > 1 && Math.hypot(a.path[0].x - a.pos.x, a.path[0].z - a.pos.z) < .75) a.path.shift(); if (a.path[0]) { gx = a.path[0].x; gz = a.path[0].z; } } else a.path = null;
    const an = Math.atan2(gx - a.pos.x, gz - a.pos.z); if (a.k === 'hero') { a.want = 1; a.wantYaw = an; return true; }
    const x0 = a.pos.x, z0 = a.pos.z; this.w.move(a.pos, Math.sin(an) * sp * dt, Math.cos(an) * sp * dt, a.r * .8); a.yaw += angDiff(a.yaw, an) * (1 - Math.exp(-9 * dt)); a.spdNow = damp(a.spdNow, Math.hypot(a.pos.x - x0, a.pos.z - z0) / dt, 10, dt); return true;
  }
  gap(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d); for (let k = 1; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; if (this.w.t(Math.floor(x / 2), Math.floor(z / 2)) !== 1 || this.w.block.has(this.w.cell(x, z))) return true; } return false; }
  foe(a, dt) {
    const [h, d] = this.target(a), D = a.d; a.stun -= dt; a.cd -= dt; a.stagger = (a.stagger || 0) - dt; a.castT = (a.castT || 0) - dt; a.kx *= Math.exp(-6 * dt); a.kz *= Math.exp(-6 * dt); if (Math.abs(a.kx) + Math.abs(a.kz) > .1) this.w.move(a.pos, a.kx * dt, a.kz * dt, a.r * .8);
    if (!a.air) a.pos.y = damp(a.pos.y, this.w.ground(a.pos.x, a.pos.z), 14, dt); if (!h || d > 34 && a.k !== 'boss') { a.spdNow = 0; return; } if (a.k === 'boss') { this.boss(a, h, d, dt); return; }
    if (a.stun > 0) { a.spdNow = damp(a.spdNow, 0, 10, dt); return; }
    if (a.atkT >= 0) { a.atkT += dt / .45; if (a.atkT > .35 && !a.hitOk) { a.hitOk = true; if (D.shot) this.foeShot(a, h); else { this.slash(a, 0xffb08a); this.melee(a, D.atk, D.range + .15, 1.0, { kb: 3 }); } } if (D.fly || D.rig === 'arana' || D.rig === 'limo') this.w.move(a.pos, Math.sin(a.yaw) * 3.4 * dt, Math.cos(a.yaw) * 3.4 * dt, a.r * .8); if (a.atkT >= 1) { a.atkT = -1; a.cd = D.cd * (.8 + rnd() * .5); } return; }
    if (a.wind >= 0) { a.wind += dt; this.face(a, h.pos.x, h.pos.z, a.wind < D.wind * .7 ? 8 : 1, dt); a.spdNow = 0; if (a.wind > D.wind) { a.wind = -1; a.atkT = 0; a.hitOk = false; a.nAtk = (a.nAtk || 0) + 1; } return; }
    a.lT = (a.lT || 0) - dt; if (a.lT <= 0) { a.lT = .25; a.see = d < D.sight && Math.abs(h.pos.y - a.pos.y) < 3.5 && this.w.los(a.pos.x, a.pos.y + 1, a.pos.z, h.pos.x, h.pos.y + 1, h.pos.z); if (a.see) { if (!a.awake) { this.ui.alert?.(a); this.snd('alert', a.pos, { a: a.kind, v: .9 }); } a.awake = true; a.lost = 0; } else if (a.awake) { a.lost = (a.lost || 0) + .25; if (a.lost > 7) a.awake = false; } }
    if (!a.awake) { a.wT = (a.wT || rnd() * 3) - dt; if (a.wT <= 0) { a.wT = 2 + rnd() * 4; const q = rnd() * 6.3; a.wp = { x: a.home.x + Math.sin(q) * 2.6, z: a.home.z + Math.cos(q) * 2.6 }; } if (a.wp && Math.hypot(a.wp.x - a.pos.x, a.wp.z - a.pos.z) > .5) { if (!this.walk(a, a.wp.x, a.wp.z, D.spd * .35, dt)) a.wp = null; } else a.spdNow = damp(a.spdNow, 0, 8, dt); return; }
    if (d < D.range + h.r && a.see && a.cd <= 0) { a.wind = 0; return; }
    if (D.keep) { if (a.see && d < D.keep) { const q = Math.atan2(a.pos.x - h.pos.x, a.pos.z - h.pos.z), x0 = a.pos.x, z0 = a.pos.z; this.w.move(a.pos, Math.sin(q) * D.spd * .8 * dt, Math.cos(q) * D.spd * .8 * dt, a.r); a.spdNow = Math.hypot(a.pos.x - x0, a.pos.z - z0) / dt; this.face(a, h.pos.x, h.pos.z, 8, dt); return; } if (a.see && d < D.range) { a.spdNow = damp(a.spdNow, 0, 8, dt); this.face(a, h.pos.x, h.pos.z, 6, dt); return; } }
    else if (d < D.range * .85 + h.r) { a.spdNow = damp(a.spdNow, 0, 8, dt); this.face(a, h.pos.x, h.pos.z, 8, dt); return; }
    this.walk(a, h.pos.x, h.pos.z, D.spd, dt);
  }
  foeShot(a, h, off = 0, sp0) { const k = a.d.shot, sp = sp0 || (k === 'flecha' ? 16 : k === 'orbe' ? 8 : 11), y = a.pos.y + (a.k === 'boss' ? 1.6 : 1.3), q = Math.atan2(h.pos.x - a.pos.x, h.pos.z - a.pos.z) + off, d = dist(a.pos, h.pos); this.shot({ x: a.pos.x + Math.sin(q) * a.r * 1.4, y, z: a.pos.z + Math.cos(q) * a.r * 1.4, vx: Math.sin(q) * sp, vy: (h.pos.y + 1 - y) / Math.max(.3, d / sp), vz: Math.cos(q) * sp, own: a, dmg: a.d.atk * (a.k === 'boss' ? .7 : 1), k, life: 2.6 }); this.snd(k === 'flecha' ? 'bow' : k === 'limo' ? 'spit' : 'orb', a.pos); }

  /* ================= jefes ================= */
  boss(a, h, d, dt) {
    const D = a.d, W = this.w, ph = a.hp < a.max * .5 ? 1.35 : 1; if (this.bossOn !== a) { a.spdNow = 0; if (D.rig === 'eco') a.yaw = 0; return; } // solo pelea el jefe de esta sala
    if (a.intro > 0) { a.intro -= dt; this.face(a, h.pos.x, h.pos.z, 4, dt); return; }
    if (D.shield) { a.shT = (a.shT || 0) - dt; if (a.shield === undefined) a.shield = 1; if (!a.shield && a.shT <= 0) { a.shield = 1; for (const e of W.ents) if (e.eco) this.setLit(e, false); sfx('cast'); this.ring(a.pos, 3, 0xff6bd0); } if (!a.shM) { a.shM = new THREE.Mesh(new THREE.IcosahedronGeometry(1.9, 1), new THREE.MeshBasicMaterial({ color: 0xff8ade, wireframe: true, transparent: true, opacity: .4 })); this.scene.add(a.shM); } a.shM.visible = !!a.shield && !a.hidden; a.shM.position.set(a.pos.x, a.pos.y + 1.7, a.pos.z); a.shM.rotation.y += dt; }
    if (a.stagger > 0) { a.spdNow = 0; a.mvT = null; a.wind = -1; a.atkT = -1; return; }
    if (!a.mvT) {
      if (a.cd > 0) { if (D.keep && d < D.keep + 2) a.spdNow = damp(a.spdNow, 0, 6, dt); else if (d > D.range * .8) this.walk(a, h.pos.x, h.pos.z, D.spd * ph, dt); else a.spdNow = damp(a.spdNow, 0, 6, dt); this.face(a, h.pos.x, h.pos.z, 5, dt); return; }
      let m = D.moves[a.mv++ % D.moves.length]; const adds = this.actors.filter(x => x.team === 'e' && x.alive && x.add).length; if (m === 'invoca' && adds > 2) m = D.shot ? 'rafaga' : 'salto'; if (m === 'tajo' && d > D.range + 1) { a.mv--; if (d > 7) m = D.moves.includes('carga') ? 'carga' : 'salto'; else { this.walk(a, h.pos.x, h.pos.z, D.spd * 1.35 * ph, dt); return; } }
      a.mvT = { m, t: 0, n: 0 }; a.wind = 0; if (m === 'salto') { const q = Math.atan2(h.pos.x - a.pos.x, h.pos.z - a.pos.z), L = Math.min(d, 11); let tx = a.pos.x + Math.sin(q) * L, tz = a.pos.z + Math.cos(q) * L; if (!W.fits(tx, tz, a.pos.y, .5)) { tx = h.pos.x; tz = h.pos.z; } Object.assign(a.mvT, { tx, tz, sx: a.pos.x, sz: a.pos.z }); this.tele(a, tx, tz, 3.6); } if (m === 'carga') { a.mvT.yaw = Math.atan2(h.pos.x - a.pos.x, h.pos.z - a.pos.z); this.snd('roar', a.pos, { a: a.kind }); } if (m === 'invoca' || m === 'anillo') this.snd('cast', a.pos, { p: .6 }); return;
    }
    const v = a.mvT; v.t += dt * ph; const end = c => { a.mvT = null; a.wind = -1; a.atkT = -1; a.castT = 0; a.cd = (c ?? D.cd) / ph; if (a.tele) { this.scene.remove(a.tele); a.tele = null; } }; a.spdNow = 0;
    switch (v.m) {
      case 'tajo': if (v.t < D.wind) { a.wind = 1; this.face(a, h.pos.x, h.pos.z, 6, dt); } else { a.wind = -1; if (a.atkT < 0) { a.atkT = 0; a.combo = v.n; a.hitOk = false; a.nAtk = (a.nAtk || 0) + 1; } a.atkT += dt * ph / .5; this.w.move(a.pos, Math.sin(a.yaw) * 3 * dt, Math.cos(a.yaw) * 3 * dt, a.r * .7); if (a.atkT > .36 && !a.hitOk) { a.hitOk = true; this.slash(a, 0xffa07a); this.snd('swing', a.pos, { a: 'martillo', p: .8 }); this.melee(a, D.atk, D.range + .5, 1.25, { kb: 6 }); } if (a.atkT >= 1) { a.atkT = -1; if (++v.n < 2 && d < D.range + 2) { v.t = D.wind * .55; a.wind = 1; } else end(); } } break;
      case 'salto': { const W0 = .62; if (v.t < W0) { a.wind = 1; this.face(a, v.tx, v.tz, 8, dt); } else { a.wind = -1; const k = Math.min(1, (v.t - W0) / .62); a.pos.x = lerp(v.sx, v.tx, k); a.pos.z = lerp(v.sz, v.tz, k); a.air = Math.sin(k * PI) * 3.4; if (k >= 1) { a.air = 0; this.land(a, 3.6, D.atk * 1.1); if (D.rig === 'granlimo' && ph > 1) for (let i = 0; i < 8; i++) this.foeShot(a, h, i * PI / 4, 8); end(D.cd * 1.2); } } break; }
      case 'invoca': a.castT = .2; if (v.t > .9) { const n = ph > 1 ? 3 : 2; for (let i = 0; i < n; i++) { const q = rnd() * 6.3, x = a.pos.x + Math.sin(q) * 3.2, z = a.pos.z + Math.cos(q) * 3.2; if (W.fits(x, z, W.ground(x, z), .4)) { const e = this.enemy({ kind: D.add, x, z }); e.add = true; e.awake = true; e.max = e.hp = Math.round(e.max * .65); this.puff(e.pos, 14, 0x9a86d0); } } end(); } break;
      case 'rafaga': a.castT = .2; this.face(a, h.pos.x, h.pos.z, 7, dt); if (v.t > .65 + v.n * .42) { for (let i = -2; i < 3; i++) this.foeShot(a, h, i * .23 + (v.n % 2) * .11); if (++v.n >= (ph > 1 ? 3 : 2)) end(); } break;
      case 'anillo': a.castT = .2; if (v.t > .8 + v.n * .55) { for (let i = 0; i < 16; i++) this.foeShot(a, h, (i + v.n * .5) * PI / 8, 7); this.ring(a.pos, 2.5, 0xb79cff); if (++v.n >= (ph > 1 ? 3 : 2)) end(); } break;
      case 'telep': if (v.t > .25 && !v.n) { v.n = 1; a.hidden = true; this.puff(a.pos, 22, 0x9a7aff); this.snd('vanish', a.pos, { p: 1.5, v: .8 }); } if (v.t > .85) { const r = W.rooms[a.sp.room]; for (let i = 0; i < 20; i++) { const x = (r.x0 + 2 + rnd() * (r.x1 - r.x0 - 3)) * 2, z = (r.z0 + 2 + rnd() * (r.z1 - r.z0 - 3)) * 2; if (W.fits(x, z, W.ground(x, z), 1) && Math.hypot(x - h.pos.x, z - h.pos.z) > 7) { a.pos.x = x; a.pos.z = z; break; } } a.hidden = false; this.puff(a.pos, 22, 0x9a7aff); end(.3); } break;
      case 'carga': if (v.t < .85) { a.wind = 1; v.yaw += angDiff(v.yaw, Math.atan2(h.pos.x - a.pos.x, h.pos.z - a.pos.z)) * (1 - Math.exp(-3 * dt)); a.yaw = v.yaw; } else { a.wind = -1; a.spdNow = 9; const wall = W.move(a.pos, Math.sin(v.yaw) * 14 * dt, Math.cos(v.yaw) * 14 * dt, a.r); if (rnd() < .5) this.puff(a.pos, 2, 0x8a7a6a); if (!v.hit && d < a.r + h.r + .7) { v.hit = 1; this.damage(h, D.atk * 1.25, a, { kb: 13 }); } if (wall) { this.shakeIt(.5); this.snd('blast', a.pos); this.puff(a.pos, 16, 0x8a7a6a); end(); a.stagger = 2; this.ui.toast('¡Dio en el muro con la frente!\nPega ahora, que no siente.'); } else if (v.t > 2.1) end(); } break;
    }
  }
  tele(a, x, z, r) { const m = a.tele = new THREE.Mesh(this.discG, new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: .32, depthWrite: false })); m.position.set(x, this.w.ground(x, z) + .07, z); m.scale.setScalar(r); this.scene.add(m); }
  land(a, r, dmg) { this.ring(a.pos, r, 0xffb060); this.shakeIt(.55); this.snd('slam', a.pos); this.puff(a.pos, 20, 0x8a7a6a); for (const h of this.actors) if (h.k === 'hero' && h.alive && dist(h.pos, a.pos) < r + .2) this.damage(h, dmg, a, { kb: 8 }); }
  startBoss(a) { this.bossOn = a; a.awake = true; a.intro = 1.4; a.cd = .4; this.hurtAny = false; for (const e of this.w.ents) if (e.k === 'rejaJefe' && e.boss === a.kind) this.gate(e, false); sfx('roar', { a: a.kind }); this.shakeIt(.4); this.ui.boss(a.d); if (a.d.q) this.ui.toast(a.d.q, 1); setZone('jefe'); }
  closeBoss(won) { const a = this.bossOn; if (!a) return; this.bossOn = null; if (a.shM) this.scene.remove(a.shM); for (const e of this.w.ents) { if (e.k === 'rejaJefe' && e.boss === a.kind) this.gate(e, true); if (e.eco) this.setLit(e, false); } this.ui.boss(null); setZone(this.zoneNow); if (won) for (const x of [...this.actors]) if (x.add && x.alive) this.applyDmg(x, { d: 9999, x: x.pos.x, z: x.pos.z, kb: 0, st: 0 }, null); }
  bossDown(t) { this.flags['boss_' + t.kind] = 1; const clean = !this.hurtAny; this.closeBoss(true); this.shakeIt(.8); this.stop = .35; this.ring(t.pos, 6, 0xffd35a); award({ reyoseo: 'rey', granlimo: 'limo', gorrak: 'gorrak', eco: 'eco' }[t.kind]); if (clean) award('intacto'); this.applyFlags(); this.ui.banner(t.d.n + ' ha caído', 'Brota un cofre de la losa,\ny una jaula ya reposa.'); this.persist(); }

  /* ================= interactivos ================= */
  initEnt(e) {
    const B = (solid, on = true) => { for (const [x, z] of e.cells || [[e.cx, e.cz]]) { const i = this.w.i(x, z); if (on) this.w.block.set(i, { solid, e }); else this.w.block.delete(i); } }; e.B = B;
    if (e.k === 'reja') B(false); if (e.k === 'puertaRunas' || e.k === 'telarana' || e.k === 'grieta' || e.k === 'falso') B(true); if (e.k === 'rejaJefe') { e.open = true; e.move.position.y = -3.9; } if (e.k === 'cofreJefe') { e.g.visible = false; this.w.uncircle(e.circ); }
  }
  applyFlags(fast) {
    const F = this.flags; for (const e of this.w.ents) {
      if (e.k === 'jaula' && F[e.id] && fast) { e.done = true; e.move.position.y = -3.3; e.npc.group.visible = e.halo.visible = false; } if (e.k.startsWith('cofre') && F[e.id]) { e.done = true; e.lid.rotation.x = -1.9; } if (e.k === 'cofreJefe' && F['boss_' + e.boss] && !e.g.visible) { e.g.visible = true; this.w.circle(e.x, e.z, .85); if (!fast) this.puff(V(e.x, e.y0, e.z), 26, 0xffd35a); }
      if (e.k === 'reja' && (F[e.id] || e.after && F['boss_' + e.after])) this.gate(e, true, fast); if (['telarana', 'grieta', 'falso', 'puertaRunas'].includes(e.k) && F[e.id]) { e.done = true; e.B(true, false); if (e.k === 'puertaRunas') { e.open = true; e.move.position.y = -4.2; } else e.g.visible = false; }
      if (e.k === 'cristal' && F[e.id]) this.setLit(e, true); if (e.k === 'campana' && F[this.gateOf(e.set)]) e.lit = true; if ((e.k === 'brasero' || e.k === 'hachon') && F[e.id]) this.setLit(e, true); if (e.runes) e.runes.forEach((m, i) => m.material.userData.u.uGlow.value.setHex(RUNES[i].c).multiplyScalar(F['rune' + i] ? 2 : 0));
    } this.bridges(fast);
  }
  /* ---- hachones, salas a oscuras y puentes de luz ---- */
  ignite(e) {
    if (e.lit) return; this.setLit(e, true); sfx('burn'); this.spark(e.x, e.ty + .3, e.z, 0xffa040, 26, 3, -.3); const S = this.w.ents.filter(q => q.k === 'hachon' && q.set === e.set), win = (gate, t) => { S.forEach(q => { if (q.lit) this.flags[q.id] = 1; }); this.flag(gate); this.applyFlags(); sfx('ach'); award('luz'); this.unlocked(t); };
    if (e.set === 'A') { if (S.every(q => q.lit)) win('gL1', 'Cede la reja, rechina:\nla Cripta ya se avecina.'); else this.ui.toast('Una boca ya responde;\nfalta otra: mira dónde.'); }
    if (e.set === 'B') { this.nseq ||= 0; if (e.ord === this.nseq) { if (++this.nseq === 3) { win('gL2', 'Leíste bien cada nombre:\npasa, y que Morvo se asombre.'); if (!this.skull) award('nombres'); } } else { if (e.ord < 0) this.skull = 1; this.nseq = 0; setTimeout(() => { sfx('wrong'); S.forEach(q => { if (!this.flags[q.id]) { if (q.lit) this.puff(V(q.x, q.ty, q.z), 10, 0x6a6070); this.setLit(q, false); } }); }, 650); this.ui.toast(e.ord < 0 ? 'La calavera bosteza:\nsopla la luz, y a otra pieza.' : 'No era ese nombre el siguiente:\nrelee el verso, paciente.'); } }
    if (e.set === 'D1') { this.flag(e.id); award('luz'); this.ui.toast('Un hachón, y se adivina\nquién descansa en cada esquina.'); }
    if (e.set === 'C') { award('luz'); if (e.brief) { e.off = this.t + e.brief; this.ui.toast('Breve llama, breve puente:\n¡corre, salta, sé valiente!', 1); } else this.flag(e.id); this.bridges(); }
  }
  bridges(fast) {
    for (const e of this.w.ents) if (e.k === 'puenteLuz') {
      const on = this.w.ents.some(q => q.lit && e.by.includes(q.id)); if (!!e.on === on) continue; e.on = on; e.base ??= this.w.type[this.w.i(...e.cells[0])]; e.fade = fast ? 1 : e.fade || 0; this.w.ver = (this.w.ver || 0) + 1; for (const [x, z] of e.cells) this.w.type[this.w.i(x, z)] = on ? 1 : e.base; if (on) { e.g.visible = true; if (!fast) { sfx('crystal'); for (const [x, z] of e.cells) this.spark(x * 2 + 1, .2, z * 2 + 1, 0xffc060, 6, 2, -.2); } continue; }
      sfx('wrong'); for (const a of [...this.actors]) if (a.alive && e.cells.some(([x, z]) => Math.abs(a.pos.x - x * 2 - 1) < 1.4 && Math.abs(a.pos.z - z * 2 - 1) < 1.4) && !this.w.fits(a.pos.x, a.pos.z, 0, a.r)) this.fall(a);
    }
  }
  /** Quien se queda sin suelo vuelve a la orilla más cercana, con un golpe. */
  fall(a) { let b = null, bd = 1e9; const cx = Math.floor(a.pos.x / CELL), cz = Math.floor(a.pos.z / CELL); for (let x = cx - 6; x < cx + 7; x++) for (let z = cz - 6; z < cz + 7; z++) { const X = x * 2 + 1, Z = z * 2 + 1, d = Math.hypot(X - a.pos.x, Z - a.pos.z); if (d < bd && this.w.fits(X, Z, 0, .4)) { bd = d; b = [X, Z]; } } this.puff(a.pos, 14, 0x6a6070); if (b) a.pos.set(b[0], 0, b[1]); if (a.k === 'hero') { a.rollT = -1; a.hook = null; this.applyDmg(a, { d: 14, x: a.pos.x, z: a.pos.z, kb: 0, st: 0, u: 1 }, null); if (a.alive) this.ui.toast('Puente que pierde su brillo\nte suelta como un ladrillo.'); } }
  /** 0 = iluminada, 1 = a oscuras. */
  darkOf(r) { if (!r?.dark || r.gate && this.flags[r.gate]) return 0; const L = this.w.ents.filter(e => e.k === 'hachon' && this.w.room[this.w.i(e.cx, e.cz)] === r.id && !e.brief); return 1 - (r.floor || .4) * L.filter(e => e.lit).length / (L.length || 1); }
  gate(e, open, fast) { if (e.open === open) return; e.open = open; e.B(false, !open); if (fast) e.move.position.y = open ? -3.9 : 0; else this.snd('gate', e, { v: 1.2 }); }
  setLit(e, on) { e.lit = on; if (e.k === 'brasero' || e.k === 'hachon') { e.fire.visible = e.halo.visible = on; e.done = on; } else { e.mt.userData.u.uGlow.value.setScalar(on ? 2.2 : 0); e.halo.material.opacity = on ? .95 : .35; e.halo.scale.setScalar(on ? 3.8 : 2.4); } }
  flag(id) { this.flags[id] = 1; this.persist(); }
  hitCrystal(e) {
    if (e.lit) return; this.setLit(e, true); sfx('crystal'); this.spark(e.x, e.ty, e.z, e.col, 26, 5); award('arco'); const E = f => this.w.ents.filter(f), all = L => L.every(q => q.lit);
    if (e.on) { this.flag(e.id); this.flag(e.on); this.applyFlags(); this.unlocked('Cantó el cristal en su altura:\nse abrió al este la clausura.'); award('regreso'); }
    if (e.twin) { const L = E(q => q.twin); e.off = this.t + 5; if (all(L)) { L.forEach(q => { q.off = 0; this.flag(q.id); }); this.flag('gK'); this.applyFlags(); award('reloj'); this.unlocked('Dos gemelos, una llave:\nse abre al este, y nadie sabe.'); } else this.ui.toast('Un gemelo ha despertado:\n¡cinco pulsos, y ha acabado!'); }
    if (e.seq !== undefined) { this.seq = this.seq || 0; if (e.seq === this.seq) { this.seq++; if (this.seq === 3) { E(q => q.seq !== undefined).forEach(q => this.flag(q.id)); this.flag('gQ'); this.applyFlags(); award('acertijo'); this.unlocked('Sol y mar y noche en fila:\nya el Alambique destila.'); } } else { this.seq = 0; sfx('wrong'); this.ui.toast('Ese no era su momento:\nla bodega guarda el cuento.'); setTimeout(() => E(q => q.seq !== undefined).forEach(q => this.setLit(q, false)), 500); } }
    if (e.br) { if (e.brief) { e.off = this.t + e.brief; this.ui.toast('Ojo de oro, paso breve:\ncruza ya, que el puente es leve.', 1); } else { this.flag(e.id); this.ui.toast(this.zoneNow === 'vacio' ? 'Canta el cristal, y la nada\nse vuelve piedra pisada.' : 'Abre el ojo, sube seta:\nhay un puente en la caleta.'); } this.bridges(); }
    if (e.pair) { this.flag(e.id); if (all(E(q => q.pair === e.pair))) { this.flag(e.gate); this.applyFlags(); this.unlocked('Dos miradas color rosa:\nse abre la charca golosa.'); } else this.ui.toast('Uno de rosa ya vela:\nsu pareja aún se congela.'); }
    if (e.eco) { const L = E(q => q.eco), b = this.bossOn; if (!b) { setTimeout(() => this.setLit(e, false), 900); return; } if (all(L)) { b.shield = 0; b.shT = 15; b.stagger = 3.5; this.shakeIt(.4); this.ui.toast('¡El escudo se hizo astillas!\nPega, y ponlo de rodillas.', 1); sfx('glass'); } }
  }
  unlocked(t) { this.ui.banner('Camino abierto', t); }
  burn(e) { if (e.done) return; if (e.k === 'hachon') { this.ignite(e); return; } if (e.k === 'telarana') { e.done = true; e.B(true, false); sfx('burn'); e.burnT = 1; this.flag(e.id); this.unlocked('Arde la seda en un vuelo:\npasa, que ya cae al suelo.'); award('regreso'); } if (e.k === 'brasero') { this.setLit(e, true); sfx('burn'); this.flag(e.id); const L = this.w.ents.filter(q => q.k === 'brasero' && q.set === e.set), n = L.filter(q => q.lit).length; if (n === L.length) { this.flag(e.gate || 'gB'); this.applyFlags(); award('fuego'); this.unlocked(e.gate ? 'Ruge el horno, cae la reja:\nGorrak afila la oreja.' : 'Tres braseros, una hoguera:\ncae la reja carpintera.'); } else this.ui.toast(n === 1 ? 'Uno arde ya; quedan dos:\nsigue la flecha veloz.' : 'Arden dos y falta uno:\nno se libra ya ninguno.'); } }
  breakWall(e) { e.done = true; e.B(true, false); e.g.visible = false; this.flag(e.id); sfx('breakw'); this.shakeIt(.4); for (let i = 0; i < 26; i++) this.spark(e.x + (rnd() - .5) * 1.6, e.y0 + rnd() * 3.4, e.z + (rnd() - .5) * 1.6, 0x9a9099, 1, 3, .5); if (e.k === 'grieta') { this.unlocked('El muro se vino abajo:\nbuen martillo, buen trabajo.'); award('regreso'); } else this.ui.toast('Era muro de mentira:\nquien lo toca ve que gira.'); }
  strikeWall(a) { for (const e of this.w.ents) if ((e.k === 'grieta' || e.k === 'falso') && !e.done && Math.hypot(e.x - a.pos.x, e.z - a.pos.z) < 2.6) { if (e.k === 'grieta' && !this.save.tools.includes('martillo')) { this.ui.toast('Tiene grieta, mas aguanta:\nsolo un mazo la quebranta.'); return false; } if (e.k === 'grieta' && a.torch) { this.ui.toast('Pide dos manos tu mazo:\nguarda el fuego y da el mazazo' + this.key('G')); return true; } if (!this.noHit(a)) this.attack(a); setTimeout(() => e.done || this.breakWall(e), 160); return true; } return false; }
  findUse(a) {
    let b = null, bd = 9; const near = (e, r, label, fn) => { const d = Math.hypot(e.x - a.pos.x, e.z - a.pos.z); if (d < r && d < bd) { bd = d; b = { label, fn, e }; } };
    for (const e of this.w.ents) {
      if (Math.abs(e.x - a.pos.x) > 20 || Math.abs(e.z - a.pos.z) > 20) continue;
      if (e.k.startsWith('cofre') && !e.done && e.g.visible) near(e, 2.2, 'Abrir cofre', () => this.openChest(e));
      if (e.k === 'hoguera' && !this.vs) near(e, 2.6, 'Acampar', () => this.rest(e));
      if (e.k === 'jaula' && !e.done && this.flags['boss_' + e.boss]) near(e, 2.9, 'Liberar a ' + e.who.n, () => this.free(e)); if (e.k === 'cartel') near(e, 2.2, 'Leer verso', () => this.ui.read(e.txt));
      if (e.k === 'falso' && !e.done) near(e, 2.5, 'Muro sospechoso', () => this.strikeWall(a) || this.attack(a)); if (e.k === 'grieta' && !e.done) near(e, 2.6, this.save.tools.includes('martillo') ? 'Romper muro' : 'Muro agrietado', () => this.strikeWall(a) || this.attack(a));
      if (e.k === 'portal') near(e, 2.7, e.label, () => this.travel(e)); if (e.k === 'campana' && !this.flags[this.gateOf(e.set)]) { near(e, 2.9, 'Tocar campana', () => this.ring3(e)); if (b?.e === e) b.swing = 1; }
      if (e.k === 'hachon' && !e.lit && !e.pillar) near(e, 2.4, a.torch ? 'Encender hachón' : 'Encender (pide la antorcha)', () => a.torch ? this.ignite(e) : this.ui.toast('Fuego pide el hierro frío:\nsaca tu antorcha con brío' + this.key('G') + '.'));
      if (e.k === 'puertaRunas' && !e.done) near(e, 3, `Puerta de runas (${this.save.runes}/3)`, () => { if (this.save.runes >= 3) { e.done = e.open = true; e.B(true, false); this.flag(e.id); sfx('gate'); this.unlocked('Tres runas cantan en coro:\nse abre el Santuario sonoro.'); } else this.ui.toast('Tres runas pide la puerta:\nhasta entonces no está abierta.'); });
    }
    if (!b && this.save.tools.includes('gancho')) { let bs = 1.25, P = null; for (const e of this.w.ents) if (e.k === 'poste') { const d = Math.hypot(e.x - a.pos.x, e.z - a.pos.z); if (d < 3.4 || d > 17) continue; const o = Math.abs(angDiff(this.camYaw + PI, Math.atan2(e.x - a.pos.x, e.z - a.pos.z))) + d * .01; if (o < bs && this.gap(a.pos.x, a.pos.z, e.x, e.z) && this.w.los(a.pos.x, a.pos.y + 1.4, a.pos.z, e.x, e.y0 + 2.2, e.z)) { bs = o; P = e; } } this.hookT = P; if (P) b = { label: 'Lanzar gancho', fn: () => this.hook(a, P), e: P }; } else this.hookT = null;
    return b;
  }
  gateOf(set) { return 'g' + set; }
  /** Cruza un portón: funde a negro y aparece al otro lado, de espaldas a él. */
  travel(e) {
    if (this.trip) return; const o = this.w.ents.find(q => q.id === e.to), a = this.me; if (!o) return; this.trip = 1; this.paused = true; a.inv = 2; sfx('portal');
    this.ui.act.swap(() => {
      this.trip = 0; if (this.ui.game !== this) return; this.paused = false; const x = o.x + Math.sin(o.face) * 3.6, z = o.z + Math.cos(o.face) * 3.6; a.pos.set(x, this.w.ground(x, z), z); a.yaw = o.face; a.kx = a.kz = a.stun = 0; this.camYaw = a.yaw + PI; for (const q of [...this.shots]) this.scene.remove(q.m); this.shots = []; this.zoneNow = null; this.updateCam(1, true); this.applyZone(1);
      const D = DUNGEONS.find(d => d.id === e.dungeon); if (D) setTimeout(() => this.ui.game === this && !this.flags['boss_' + D.boss] && this.ui.toast(D.verse, 1), 2300);
    });
  }
  /** Campanas: hay que tocarlas en el orden que dice (o calla) el verso. */
  ring3(e) {
    const S = this.w.ents.filter(q => q.k === 'campana' && q.set === e.set); e.hit = this.t; sfx('bell', { p: { .7: 1.5, 1: 1, 1.35: .66 }[e.size] }); this.ring({ x: e.x, y: e.y0, z: e.z }, 2.6, 0xffd98a); const Q = this.bells ||= {}; Q[e.set] ||= 0; if (this.flags[this.gateOf(e.set)] || e.lit) return;
    if (e.ord === Q[e.set]) { e.lit = true; if (++Q[e.set] === 3) { this.flag(this.gateOf(e.set)); this.applyFlags(); sfx('ach'); this.unlocked(e.set === 'D1' ? 'Tres campanas, un difunto:\nse abre el trono en este punto.' : 'Al revés lo dijo el bronce:\nde su eco se abre el gonce.'); } else this.ui.toast('Bien sonó; queda temblando:\nva la siguiente esperando.'); }
    else { Q[e.set] = 0; S.forEach(q => q.lit = false); setTimeout(() => sfx('wrong'), 450); this.ui.toast('Desafina la campana:\nlee el verso con más gana.'); }
  }
  hook(a, e) { let L = null, bd = 9; for (let k = 0; k < 8; k++) { const q = k * PI / 4, x = e.x + Math.sin(q) * .9, z = e.z + Math.cos(q) * .9; if (this.w.fits(x, z, e.y0, .36)) { const d = Math.hypot(x - a.pos.x, z - a.pos.z); if (!L || d < bd) { bd = d; L = { x, z }; } } } L ||= { x: e.x, z: e.z }; sfx('hook'); a.hook = { t: 0, x0: a.pos.x, y0: a.pos.y, z0: a.pos.z, ...L, y1: e.y0, e }; a.inv = 1; a.stun = .8; a.yaw = Math.atan2(e.x - a.pos.x, e.z - a.pos.z); if (!this.rope) { this.rope = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1, 5).translate(0, .5, 0).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: 0xd8c08a })); this.scene.add(this.rope); } }
  openChest(e) {
    e.done = true; e.opening = 1; sfx('chest'); this.spark(e.x, e.y0 + .9, e.z, 0xffd35a, 22, 3); if (this.net) this.net.send({ k: 'ch', id: e.id }); this.takeChest(this.me, e);
  }
  takeChest(a, e) {
    const s = this.save, items = e.rnd !== undefined ? [pick(LOOT[clamp(e.rnd - (rnd() < .5 ? 1 : 0), 0, 2)]), ...(e.rnd === 3 ? [pick(['eco', 'lunar', 'aurora', 'vacio'])] : [])] : e.loot || [];
    if (a.bot) { for (const id of items) this.botEquip(a, id); a.pots = Math.min(4, a.pots + (e.pot || 0)); return; }
    if (this.vs) { if (e.pot) s.pots = Math.min(s.maxPots, s.pots + e.pot); items.forEach(id => this.gain(id)); if (e.pot) this.ui.toast('+1 poción'); this.refreshTools(); return; }
    award('cofre'); if (e.hid) { award('oculto'); count('ocultos', this.w.ents.filter(q => q.hid && (this.flags[q.id] || q === e)).length, true); }
    // Lo imprescindible (herramientas y runas) se entrega siempre; del resto se elige una carta.
    const keys = []; if (e.tool && !s.tools.includes(e.tool)) { s.tools.push(e.tool); keys.push({ tool: e.tool, ...TOOLS[e.tool] }); if (e.tool === 'arco' && !s.gear.arco) { this.add('caza'); this.equip('caza'); } } if (e.rune !== undefined) { this.flags['rune' + e.rune] = 1; s.runes = [0, 1, 2].filter(i => this.flags['rune' + i]).length; keys.push({ rune: 1, i: e.rune, n: RUNES[e.rune].n, d: `Runa ganada en porfía:\nal norte del gran Salón\nhay una puerta vacía\nque la espera con razón.\n(${s.runes} de 3)` }); }
    this.refreshTools(); const opts = this.offer(items, e);
    const show = () => { if (this.ui.game !== this) return; if (this.ui.isOpen || !this.me.alive) return void setTimeout(show, 300); this.ui.loot(keys, opts, (c, eq) => { this.take(c, eq); if (e.prize) award(e.prize); this.flag(e.id); this.applyFlags(); this.refreshTools(); }); }; setTimeout(show, 550);
  }
  /** Completa hasta tres cartas: lo que trae el cofre, pociones y piezas que puedas forjar. */
  offer(items, e) {
    const s = this.save, L = items.filter(id => this.wants(id)).map(id => ({ id })), has = id => L.some(c => c.id === id), T = clamp(s.runes, 0, 2);
    if (e.pot && L.length < 3) L.push({ pot: e.pot });
    const twins = [...new Set(s.inv)].filter(id => canForge(id) && !ITEMS[id].fg && !has(id) && ITEMS[id].t <= T + 1); if (L.length < 3 && twins.length && rnd() < .7) L.push({ id: pick(twins) });
    const pool = [...LOOT[T], ...LOOT[Math.max(0, T - 1)]].filter(id => this.wants(id)); while (L.length < 3 && pool.length) { const id = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; if (!has(id)) L.push({ id }); } if (L.length < 3 && !L.some(c => c.pot)) L.push({ pot: 2 }); return L;
  }
  wants(id) { return !this.save.inv.includes(id) || canForge(id); }
  add(id) { const s = this.save; if (this.wants(id)) s.inv.push(id); if (ITEMS[id].t === 4) award('legendario'); }
  take(c, eq) { const s = this.save; if (c.pot) { s.pots = Math.min(s.maxPots, s.pots + c.pot); this.ui.toast(`+${c.pot} ${c.pot > 1 ? 'pociones' : 'poción'}`); } else if (c.id) { this.add(c.id); if (eq) this.equip(c.id); this.ui.toast(ITEMS[c.id].n + (eq ? ' equipado' : ' guardado'), 0, c.id); if (this.pairs().includes(c.id)) this.ui.toast('Dos piezas tienes gemelas:\nla Forja enciende sus velas.', 1); } sfx('item'); this.refreshTools(); }
  /** Piezas de protección repetidas que se pueden fundir. */
  pairs() { const I = this.save.inv; return [...new Set(I)].filter(id => canForge(id) && I.filter(q => q === id).length > 1); }
  forge(id) {
    const s = this.save; if (!this.pairs().includes(id)) return null; const to = forgeInto(id), sl = ITEMS[id].slot; for (let k = 0; k < 2; k++) s.inv.splice(s.inv.indexOf(id), 1);
    s.inv.push(to); if (s.gear[sl] === id && !s.inv.includes(id)) this.equip(to); award('forja'); if (ITEMS[to].t === 4) award('legendario'); this.persist(); return to;
  }
  free(e) {
    e.done = true; e.rise = 1; sfx('cage'); sfx('chain'); this.flag(e.id); this.spark(e.x, e.y0 + 1.4, e.z, 0xffd98a, 34, 3, -.2); const all = FAMILY.every(f => this.flags[f.id]);
    setTimeout(() => { sfx('ach'); this.ui.rescue(e.who, this.save.av, () => { this.puff(V(e.x, e.y0 + .8, e.z), 24, 0xffe0a0); e.npc.group.visible = false; e.halo.visible = false; if (all) { award('familia'); this.ui.ending(); } else this.ui.banner(e.who.n + ' está a salvo', 'Vuelve libre hacia la aldea,\ndonde ya la lumbre humea.'); }); }, 900);
  }
  gain(id) { const s = this.save, slot = ITEMS[id].slot; if (!s.inv.includes(id)) s.inv.push(id); if (ITEMS[id].t === 4) award('legendario'); const up = gearScore(id) > gearScore(s.gear[slot]); if (up) this.equip(id); this.ui.toast(ITEMS[id].n + (up ? ' equipado' : ' guardado'), 0, id); sfx('item'); }
  equip(id) { sfx('equip', { a: ITEMS[id].slot, v: .8 }); const s = this.save, a = this.me, sl = ITEMS[id].slot; s.gear[sl] = id; a.gear = { ...s.gear }; if (sl === 'arco' && !s.tools.includes('arco')) s.tools.push('arco'); this.restat(a); this.dress(a); if (Object.keys(s.gear).filter(k => s.gear[k]).length >= 6) award('equipo'); this.refreshTools(); }
  unequip(sl) { if (sl === 'arma') return; const a = this.me; delete this.save.gear[sl]; a.gear = { ...this.save.gear }; this.restat(a); this.dress(a); this.refreshTools(); }
  rest(e) { const s = this.save, a = this.me; if (this.bossOn) return; this.camp(e, true); a.hp = a.max; s.pots = Math.max(s.pots, 3); sfx('rest'); this.spawnFoes(); this.ring(a.pos, 4, 0xff9a4a); this.persist(); this.refreshTools(); this.ui.camp(e); }
  /** Guarda en este campamento; al descubrirlo se guarda sin tener que descansar. */
  camp(e, quiet) { const s = this.save, first = !s.camps.includes(e.id); if (first) { s.camps.push(e.id); count('campo', s.camps.length, true); } s.at = e.id; this.persist(); if (first && !quiet) { this.ui.toast('Nuevo fuego, nuevo abrigo:\nqueda tu historia contigo.\n(Partida guardada)', 1); sfx('rest'); } }
  persist() { if (this.vs) return; this.save.seen = this.w.rooms.filter(r => r.seen).map(r => r.id); store.saveGame(this.save); }
  pickup(id, p) {
    const g = new THREE.Group(); let c = 0xff6a7a; if (id === 'pocion') { this.potG ||= potionGeo(); g.add(new THREE.Mesh(this.potG, makeMat())); } else { const m = new THREE.Mesh(itemMeshGeo(id), makeMat()); m.scale.setScalar(.7); g.add(m); c = [0xcfc6bb, 0x7fdc69, 0x5ab8ff, 0xd08aff, 0xffb03a][ITEMS[id].t]; } const h = halo(c, 1.8, .55); h.position.y = .2; g.add(h);
    const x = p.x + (rnd() - .5), z = p.z + (rnd() - .5); g.position.set(x, this.w.ground(p.x, p.z) + .8, z); this.scene.add(g); this.pickups.push({ id, g, x, z, y: g.position.y, t: 0 });
  }
  stepPickups(dt) { for (const p of [...this.pickups]) { p.t += dt; p.g.rotation.y += dt * 2; p.g.position.y = p.y + Math.sin(p.t * 3) * .12; const a = this.me; if (a.alive && p.t > .4 && Math.hypot(a.pos.x - p.x, a.pos.z - p.z) < 1.3 && !this.ui.isOpen && !this.trip) { this.scene.remove(p.g); this.pickups.splice(this.pickups.indexOf(p), 1); if (p.id === 'pocion') { this.save.pots = Math.min(this.save.maxPots, this.save.pots + 1); this.ui.toast('+1 poción'); sfx('coin'); } else if (!this.vs && this.wants(p.id)) this.ui.loot([], [{ id: p.id }], (c, eq) => { this.take(c, eq); this.persist(); }, 1); else if (this.save.inv.includes(p.id)) { this.xp(20); this.ui.toast(ITEMS[p.id].n + ' repetido: +20 de experiencia', 0, p.id); sfx('item'); } else this.gain(p.id); this.refreshTools(); } } }
  stepEnts(dt) {
    if (!this.vs) for (const e of this.w.ents) if ((e.k === 'hoguera' || e.k === 'jaula') && Math.abs(e.x - this.me.pos.x) < 26 && Math.abs(e.z - this.me.pos.z) < 26) {
      const d = Math.hypot(e.x - this.me.pos.x, e.z - this.me.pos.z); if (e.k === 'hoguera') { if (d < 5 && !this.save.camps.includes(e.id) && !this.bossOn) this.camp(e); continue; }
      if (e.rise && e.move.position.y > -3.2) e.move.position.y -= dt * 2.6; if (!e.npc?.group.visible) continue; if (d < 9) e.faceY = Math.atan2(this.me.pos.x - e.x, this.me.pos.z - e.z); const g = e.npc.group; g.rotation.y += angDiff(g.rotation.y, e.faceY) * Math.min(1, dt * 4); pose(e.npc, { t: this.t + e.x, spd: 0, atk: -1, combo: 0, aim: 0, roll: -1, hurt: 0, dead: 0, cast: e.done && this.t % 1 < .5 }, dt);
    }
    const a = this.me, t = this.t;
    if (a.hook) { const h = a.hook; h.t += dt / .55; const k = smooth(h.t); a.pos.set(lerp(h.x0, h.x, k), lerp(h.y0, h.y1, k) + Math.sin(k * PI) * 1.1, lerp(h.z0, h.z, k)); this.rope.visible = true; this.rope.position.set(a.pos.x, a.pos.y + 1.3, a.pos.z); this.rope.lookAt(h.e.x, h.e.y0 + 2.6, h.e.z); this.rope.scale.z = Math.hypot(h.e.x - a.pos.x, h.e.y0 + 1.3 - a.pos.y, h.e.z - a.pos.z); if (h.t >= 1) { a.hook = null; a.stun = 0; this.rope.visible = false; } }
    for (const e of this.w.ents) {
      if (e.opening || e.done && e.lid) e.lid.rotation.x = damp(e.lid.rotation.x, -1.9, 7, dt); if (e.open !== undefined && e.move) e.move.position.y = damp(e.move.position.y, e.open ? -4.2 : 0, e.open ? 2.2 : 9, dt); if (e.k === 'cristal') { e.move.rotation.y += dt * (e.lit ? 2.4 : .7); if (e.off && t > e.off) { e.off = 0; if (!this.flags[e.id]) { this.setLit(e, false); sfx('wrong'); if (e.br) this.bridges(); } } }
      if (e.k === 'portal' && Math.abs(e.x - a.pos.x) < 40 && Math.abs(e.z - a.pos.z) < 40) { const c = this.cam.position, vx = a.pos.x - c.x, vz = a.pos.z - c.z, L = Math.hypot(vx, vz) || 1, q = ((e.x - c.x) * vx + (e.z - c.z) * vz) / L; e.g.visible = !(q > -2 && q < L - .6 && Math.abs((e.x - c.x) * vz - (e.z - c.z) * vx) / L < 3); e.swirl.rotation.z -= dt * .9; e.halo.material.opacity = .26 + Math.sin(t * 2.2) * .07; }
      if (e.k === 'campana') { const q = t - (e.hit ?? -99); e.swing.rotation.z = q < 4 ? Math.sin(q * 6.5) * .42 * Math.exp(-q * 1.1) : 0; e.mt.userData.u.uGlow.value.setScalar(e.lit ? .7 : 0); e.halo.material.opacity = damp(e.halo.material.opacity, e.lit ? .7 : .12, 5, dt); }
      if (e.k === 'hachon' && e.off && t > e.off) { e.off = 0; if (!this.flags[e.id]) { this.setLit(e, false); this.bridges(); } }
      if (e.k === 'puenteLuz' && (e.on || e.fade > 0)) { e.fade = clamp((e.fade || 0) + (e.on ? dt * 1.6 : -dt * 3), 0, 1); const q = e.on && !this.w.ents.some(h => h.lit && !h.off && e.by.includes(h.id)) && this.w.ents.find(h => h.off && e.by.includes(h.id)), left = q ? q.off - t : 9; e.mt.userData.u.uFade.value = left < 4 ? .55 + .4 * Math.sin(t * (22 - left * 4)) : e.fade; e.mt.userData.u.uGlow.value.setScalar(.25 + Math.sin(t * 3) * .08); e.g.visible = e.fade > 0; }
      if (e.burnT > 0) { e.burnT -= dt * .9; e.move.scale.y = Math.max(.02, e.burnT); e.move.material = this.burnM ||= (() => { const m = makeMat(); m.userData.u.uFlash.value.setRGB(1.6, .5, .08); return m; })(); for (let i = 0; i < 3; i++) this.spark(e.x + (rnd() - .5) * 4, e.y0 + rnd() * 3 * e.burnT, e.z, 0xff8a2a, 1, 1.4, -1); if (e.burnT <= 0) e.g.visible = false; } if (e.fire?.visible) { e.fire.rotation.y += dt * 3; e.fire.scale.y = 1 + Math.sin(t * 13) * .12; }
      if (e.ring) e.ring.rotation.y += dt * (this.hookT === e ? 6 : 1);
    }
    if (!this.vs) { const id = this.w.room[this.w.cell(a.pos.x, a.pos.z)], r = this.w.rooms[id]; if (r && !r.seen) { r.seen = true; if (!r.boss) this.persist(); } if (r && r.name !== this.roomName) { this.roomName = r.name; if (!r.boss) this.ui.zone(r.name); if (!a.torch && this.darkOf(r) > .3) setTimeout(() => { if (this.roomName === r.name && this.darkOf(r) > .3 && !a.torch && this.ui.game === this) this.ui.toast('Ni tus manos ves aquí:\nsaca la antorcha de ahí' + this.key('G') + '.', 1); }, 2600); } if (r?.boss && !this.bossOn && a.alive && !this.flags['boss_' + r.boss]) { const e = this.w.ents.find(q => q.k === 'rejaJefe' && q.boss === r.boss), b = this.actors.find(q => q.kind === r.boss && q.alive); if (b && dist(a.pos, e) > 3.2) this.startBoss(b); } }
    else { const r = this.w.rooms[this.w.room[this.w.cell(a.pos.x, a.pos.z)]]; if (r) { r.seen = true; if (r.name !== this.roomName) { this.roomName = r.name; this.ui.zone(r.name); } } }
  }

  /* ================= proyectiles ================= */
  shot(p) {
    const arrow = p.k === 'flecha' || p.k === 'fuego'; p.m = arrow ? new THREE.Mesh(itemMeshGeo(p.k), this.arrM ||= makeMat()) : new THREE.Mesh(p.k === 'roca' ? this.rockG ||= new Geo(mulberry(3)).rock(.38, 0x8a7a70).build() : this['g' + p.k] ||= new Geo(mulberry(3)).ball(p.k === 'limo' ? .28 : .22, { orbe: 0xb79cff, limo: 0x9be04a, runa: 0x7fc4ff }[p.k], { d: 1, e: p.k === 'limo' ? .6 : 2 }).build(), this.arrM ||= makeMat());
    p.arrow = arrow; if (p.k === 'orbe' || p.k === 'runa' || p.k === 'fuego') { const h = halo({ orbe: 0x9a6aff, runa: 0x5ab8ff, fuego: 0xff7a2a }[p.k], 1.5, .8); p.m.add(h); } this.scene.add(p.m); this.shots.push(p); if (!p.ghost && this.net) { const o = p.own; if (o.local || o.bot || o.team === 'e') this.net.send({ k: 'sh', id: o.pid || o.id, h: o.k === 'hero' ? 1 : 0, p: [p.x, p.y, p.z, p.vx, p.vy, p.vz].map(v => Math.round(v * 100) / 100), s: p.k, l: p.life }); } p.m.position.set(p.x, p.y, p.z); if (arrow) p.m.quaternion.setFromUnitVectors(V(0, 1, 0), V(p.vx, p.vy, p.vz).normalize());
  }
  stepShots(dt) {
    for (const p of [...this.shots]) {
      p.life -= dt; let end = p.life <= 0;
      if (p.home) { let b = null, bd = 14; for (const t of this.actors) if (t.alive && this.hostile(p.own, t) && !t.hidden) { const d = Math.hypot(t.pos.x - p.x, t.pos.z - p.z); if (d < bd) { bd = d; b = t; } } if (b) { const s = 13, k = 1 - Math.exp(-5 * dt), L = Math.hypot(b.pos.x - p.x, b.pos.y + 1 - p.y, b.pos.z - p.z) || 1; p.vx = lerp(p.vx, (b.pos.x - p.x) / L * s, k); p.vy = lerp(p.vy, (b.pos.y + 1 - p.y) / L * s, k); p.vz = lerp(p.vz, (b.pos.z - p.z) / L * s, k); } }
      const n = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vz) * dt / .35));
      for (let i = 0; i < n && !end; i++) {
        p.x += p.vx * dt / n; p.y += p.vy * dt / n; p.z += p.vz * dt / n;
        for (const t of this.actors) if (t.alive && t !== p.own && this.hostile(p.own, t) && !t.hidden && Math.hypot(t.pos.x - p.x, t.pos.z - p.z) < t.r + .28 && p.y > t.pos.y - .2 && p.y < t.pos.y + this.mid(t) * 2.1) { if (!p.ghost) { this.damage(t, p.dmg * (p.k === 'fuego' ? 1.2 : 1), p.own, { kb: 2, stun: .15 }); } end = true; break; }
        if (!end && p.own.local && p.arrow) for (const e of this.w.ents) { if (e.k === 'cristal' && !e.lit && Math.hypot(e.x - p.x, e.ty - p.y, e.z - p.z) < e.r) { this.hitCrystal(e); end = true; break; } if ((e.k === 'brasero' || e.k === 'hachon' && Math.abs(e.ty - p.y) < 1.5) && !e.lit && p.k === 'fuego' && Math.hypot(e.x - p.x, e.z - p.z) < e.r) { this.burn(e); end = true; break; } }
        if (!end && this.w.solidAt(p.x, p.z, p.y)) { const b = this.w.block.get(this.w.cell(p.x, p.z)); if (b?.e.k === 'telarana' && p.own.local) { if (p.k === 'fuego') this.burn(b.e); else this.ui.toast('Flecha fría aquí se enreda:\nsolo el fuego quema seda.'); } this.spark(p.x, p.y, p.z, p.k === 'orbe' ? 0xb79cff : 0xcfc2ae, 5, 2); this.snd(p.arrow ? 'stick' : 'fizz', p, { v: .7 }); end = true; }
      }
      p.m.position.set(p.x, p.y, p.z); if (!p.arrow) p.m.rotation.x += dt * 6; if (p.k === 'fuego' && rnd() < .7) this.spark(p.x, p.y, p.z, 0xff8a2a, 1, .6, -.6); if (end) { if (!p.arrow) this.spark(p.x, p.y, p.z, { orbe: 0xb79cff, limo: 0x9be04a, runa: 0x7fc4ff, roca: 0x9a8a80 }[p.k], 8, 3); this.scene.remove(p.m); this.shots.splice(this.shots.indexOf(p), 1); }
    }
  }
  separate() { const L = this.actors; for (let i = 0; i < L.length; i++) { const a = L[i]; if (!a.alive || dist(a.pos, this.me.pos) > 30) continue; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (!b.alive) continue; const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, m = (a.r + b.r) * .92, d = Math.hypot(dx, dz); if (d < m && d > 1e-3 && Math.abs(a.pos.y - b.pos.y) < 1.5 && a.rollT < 0 && b.rollT < 0) { const q = (m - d) / d, ka = a.k === 'boss' || a.remote ? 0 : b.k === 'boss' ? 1 : .5, kb = b.k === 'boss' || b.remote ? 0 : a.k === 'boss' ? 1 : .5; if (ka) this.w.move(a.pos, -dx * q * ka, -dz * q * ka, a.r * .8); if (kb) this.w.move(b.pos, dx * q * kb, dz * q * kb, b.r * .8); } } } }

  /* ================= bots del Versus ================= */
  botEquip(a, id) { const s = ITEMS[id].slot; if (gearScore(id) > gearScore(a.gear[s])) { a.gear[s] = id; this.restat(a); this.dress(a); } }
  botXp(a, t) { a.bxp = (a.bxp || 0) + t.d.xp * 2; if (a.bxp > 34 + a.lvl * 26) { a.bxp = 0; a.lvl++; this.restat(a); a.hp = Math.min(a.max, a.hp + 35); } if (rnd() < .35) this.botEquip(a, pick(LOOT[rnd() < .3 ? 1 : 0])); }
  bot(a, dt) {
    a.want = 0; a.block = false; a.blockYaw = null; a.think = (a.think || 0) - dt; a.bcd = (a.bcd ?? 1) - dt; const C = this.w.center, out = Math.hypot(a.pos.x - C.x, a.pos.z - C.z);
    if (a.hp < a.max * .4 && a.pots > 0 && rnd() < dt * 1.5) this.potion(a);
    if (a.think <= 0) { a.think = .3 + rnd() * .2; a.foe = null; let bd = 13; for (const t of this.actors) if (t.alive && this.hostile(a, t) && !t.hidden) { const d = dist(a.pos, t.pos) - (t.k === 'hero' ? 2 : 0); if (d < bd && this.w.los(a.pos.x, a.pos.y + 1, a.pos.z, t.pos.x, t.pos.y + 1, t.pos.z)) { bd = d; a.foe = t; } } }
    if (out > this.shadowR - 3) { a.aim = 0; this.walk(a, C.x, C.z, 0, dt); if (a.stuck > 1) a.goal = null; return; }
    const f = a.foe; if (f?.alive) {
      const d = dist(a.pos, f.pos), q = Math.atan2(f.pos.x - a.pos.x, f.pos.z - a.pos.z), dang = f.wind >= 0 || f.atkT >= 0 && f.atkT < .4;
      if (dang && d < 3.2 && rnd() < dt * 3.2) { a.wantYaw = q + (rnd() < .5 ? 1.6 : -1.6); a.want = 1; this.roll(a); return; }
      if (d > 4.6 && d < 13 && a.bcd < 0 || a.aim > 0) { a.aim = Math.min(1, a.aim + dt * 1.9); a.aimYaw = q + Math.sin(this.t * 3 + a.id) * .07; if (a.aim >= .95) { this.shoot(a, a.aimYaw, { x: f.pos.x, y: f.pos.y + this.mid(f), z: f.pos.z }); a.aim = 0; a.bcd = 1.2 + rnd() * 1.8; } if (d < 3) a.aim = 0; a.want = .5; a.wantYaw = q + 1.5 * Math.sin(this.t * .8 + a.id); return; }
      if (d < 2.1 + a.s.reach + f.r) { a.wantYaw = q; a.yaw += angDiff(a.yaw, q) * .2; if (a.st > 25 && rnd() < dt * 5) this.attack(a); else if (a.st > 20 && dang) { a.block = true; a.blockYaw = q; } if (a.skill <= 0 && rnd() < dt * .5) this.skill(a); a.want = .35; a.wantYaw = q + 1.6 * Math.sin(this.t + a.id); return; }
      this.walk(a, f.pos.x, f.pos.z, 0, dt); return;
    }
    a.aim = 0; if (!a.goal || a.goal.e?.done || Math.hypot(a.goal.x - a.pos.x, a.goal.z - a.pos.z) < 1.9) {
      if (a.goal?.e && !a.goal.e.done) { const e = a.goal.e; e.done = true; e.opening = 1; this.snd('chest', a.pos); if (this.net) this.net.send({ k: 'ch', id: e.id }); this.takeChest(a, e); }
      a.goal = null; let bd = 1e9; const hunt = this.t > 100 || a.lvl > 4; if (!hunt || rnd() < .4) for (const e of this.w.ents) if (e.k === 'cofre' && !e.done && Math.hypot(e.x - C.x, e.z - C.z) < this.shadowR - 4) { const d = Math.hypot(e.x - a.pos.x, e.z - a.pos.z) * (.7 + rnd() * .6); if (d < bd) { bd = d; a.goal = { x: e.x, z: e.z, e }; } }
      if (!a.goal) { const L = this.actors.filter(t => t.k === 'hero' && t.alive && t !== a).sort((x, y) => dist(x.pos, a.pos) - dist(y.pos, a.pos)); a.goal = L[0] && (hunt || rnd() < .5) ? { x: L[0].pos.x, z: L[0].pos.z } : (() => { const r = pick(this.w.rooms); return { x: (r.x0 + r.x1 + 1), z: (r.z0 + r.z1 + 1) }; })(); } a.path = null;
    }
    const x0 = a.lx ?? a.pos.x, z0 = a.lz ?? a.pos.z; a.lx = a.pos.x; a.lz = a.pos.z; a.stuck = Math.hypot(a.pos.x - x0, a.pos.z - z0) < .01 ? (a.stuck || 0) + dt : 0; if (!this.walk(a, a.goal.x, a.goal.z, 0, dt) || a.stuck > 1.4) { a.goal = null; a.stuck = 0; a.path = null; }
  }

  /* ================= Versus: sombra, victoria y red ================= */
  vsStep(dt) {
    const T = this.t, R0 = this.w.W * 1.45, k = clamp((T - 75) / 210, 0, 1); this.shadowR = T < 60 ? 999 : lerp(R0, 13, k); this.wall.visible = T >= 60; this.wall.scale.set(this.shadowR, 1, this.shadowR); this.wall.material.opacity = .2 + Math.sin(T * 2) * .05; if (T > 60 && !this.shMsg) { this.shMsg = true; this.ui.banner('La Sombra avanza', 'Corre al centro, no hay demora:\nlo de afuera lo devora.'); sfx('roar'); }
    this.dotT = (this.dotT || 0) - dt; if (this.dotT <= 0) { this.dotT = 1; for (const a of this.actors) if (a.k === 'hero' && a.alive && !a.remote) { const o = Math.hypot(a.pos.x - this.w.center.x, a.pos.z - this.w.center.z) > this.shadowR; if (a.local) this.ui.shadow(o); if (o) this.applyDmg(a, { d: 6 + k * 8, x: a.pos.x, z: a.pos.z, kb: 0, st: 0, u: 1 }, null); } }
  }
  vsCheck() { if (this.over) return; const L = this.actors.filter(a => a.k === 'hero' && a.alive); if (L.length <= 1) { this.over = true; const win = L[0] === this.me; store.vs.games++; if (win) { store.vs.wins++; award('versus'); sfx('level'); } else sfx('lose'); store.saveVs(); const kills = this.me.kills || 0; setTimeout(() => this.ui.vsEnd({ win, name: L[0]?.name || 'Nadie', place: win ? 1 : this.me.place, kills }), 1300); } else if (!this.me.alive && !this.spec) { this.spec = true; sfx('lose'); this.ui.spectate(this.me.place); } }
  gearList(g) { return ['arma', 'arco', 'escudo', 'armadura', 'casco'].map(k => g[k] || '').join('|'); }
  netStep(dt) {
    this.nT = (this.nT || 0) - dt; if (this.nT > 0) return; this.nT = .11; const r = v => Math.round(v * 100) / 100, N = this.net;
    for (const a of this.actors) if (a.k === 'hero' && !a.remote && (a.alive || a.local)) N.send({ k: 's', id: a.pid, p: [r(a.pos.x), r(a.pos.z), r(a.yaw)], h: Math.round(a.hp), m: a.max, v: r(a.spdNow), n: [a.nAtk || 0, a.combo, a.nRoll || 0, a.nCast || 0], b: a.block ? 1 : 0, a: r(a.aim), g: this.gearList(a.gear), o: (a.torch ? 1 : 0) + (a.hand === 'escudo' ? 2 : 0), d: a.alive ? 0 : 1, l: a.lvl });
    if (N.host) { this.mT = ((this.mT || 0) + 1) % 2; if (!this.mT) { const L = this.actors.filter(a => a.team === 'e' && a.alive).map(a => [a.id, r(a.pos.x), r(a.pos.z), r(a.yaw), Math.round(a.hp), (a.wind >= 0 ? 1 : 0), a.nAtk || 0, r(a.spdNow)]); for (let i = 0; i < L.length; i += 45) N.send({ k: 'm', l: L.slice(i, i + 45) }); } this.cT = (this.cT || 0) + 1; if (this.cT % 14 === 0) N.send({ k: 'st', t: r(this.t), c: this.w.ents.filter(e => e.done).map(e => e.id), a: this.actors.filter(a => a.team === 'e' && a.alive).map(a => a.id) }); }
  }
  num(v) { return typeof v === 'number' && isFinite(v) ? v : 0; }
  onNet(m, from) {
    const n = this.num, H = id => this.actors.find(a => a.pid === id), E = id => this.actors.find(a => a.team === 'e' && a.id === id), owns = a => a && a.remote && (a.pid === from || a.bot); if (m.from && !this.host) from = m.from;
    switch (m.k) {
      case 's': { const a = H(m.id); if (!owns(a) || !Array.isArray(m.p)) return; a.net = { x: n(m.p[0]), z: n(m.p[1]), yaw: n(m.p[2]), v: n(m.v) }; a.hp = n(m.h); a.max = n(m.m) || 100; a.block = !!m.b; a.aim = n(m.a); a.lvl = n(m.l) || 1; const q = Array.isArray(m.n) ? m.n : []; if (a.sAtk !== undefined && q[0] > a.sAtk) { a.atkT = 0; a.combo = n(q[1]); a.heavy = a.combo === 2; a.atkD = .45; this.slash(a); this.snd('swing', a.pos, { a: ITEMS[a.gear?.arma]?.k, v: .7 }); } if (a.sRoll !== undefined && q[2] > a.sRoll) a.rollT = 0; if (a.sCast !== undefined && q[3] > a.sCast) { a.castT = .4; this.ring(a.pos, 3, 0xffd35a); } a.sAtk = q[0]; a.sRoll = q[2]; a.sCast = q[3]; const o = n(m.o); if (o !== (a.on || 0)) { a.on = o; a.torch = !!(o & 1); a.hand = o & 2 ? 'escudo' : 'arma'; this.dress(a); if (this.close(a)) sfx(a.torch ? 'burn' : 'item'); } if (typeof m.g === 'string' && m.g !== a.gl) { a.gl = m.g; const g = {}; m.g.split('|').forEach((id, i) => { const k = ['arma', 'arco', 'escudo', 'armadura', 'casco'][i]; if (k && ITEMS[id]?.slot === k) g[k] = id; }); a.gear = g; a.m.setGear(g); } if (m.d && a.alive) this.onNet({ k: 'pd', id: m.id, by: 0 }, from); break; }
      case 'hit': { const a = m.h ? H(m.id) : this.host && E(m.id); if (!a || a.remote) return; this.applyDmg(a, { d: clamp(n(m.d), 0, 400), x: n(m.x), z: n(m.z), c: m.c ? 1 : 0, kb: clamp(n(m.kb), 0, 14), st: clamp(n(m.st), 0, 2), by: m.by, u: 0 }, H(m.by) || null); break; }
      case 'pd': { const a = H(m.id); if (!owns(a) || !a.alive) return; a.alive = false; a.hp = 0; this.heroDown(a, H(m.by), { u: m.u }); break; }
      case 'md': { const a = E(m.id); if (a?.alive && !this.host) this.foeDown(a, H(m.by)); break; }
      case 'm': if (this.host || !Array.isArray(m.l)) return; for (const q of m.l) { const a = E(q[0]); if (!a) continue; a.net = { x: n(q[1]), z: n(q[2]), yaw: n(q[3]), v: n(q[7]) }; a.hp = n(q[4]); a.windN = q[5]; if (a.sAtk !== undefined && q[6] > a.sAtk) { a.atkT = 0; if (!a.d.shot) this.slash(a, 0xffb08a); } a.sAtk = q[6]; } break;
      case 'st': if (this.host) return; if (Math.abs(n(m.t) - this.t) > .6) this.t = n(m.t); if (Array.isArray(m.c)) for (const e of this.w.ents) if (!e.done && m.c.includes(e.id)) { e.done = true; e.opening = 1; } if (Array.isArray(m.a)) for (const a of [...this.actors]) if (a.team === 'e' && a.alive && !m.a.includes(a.id)) this.foeDown(a, null); break;
      case 'ch': { const e = this.w.ents.find(q => q.id === m.id); if (e) { e.done = true; e.opening = 1; } break; }
      case 'sh': { const o = m.h ? H(m.id) : E(m.id); if (!o || !Array.isArray(m.p) || !['flecha', 'fuego', 'orbe', 'limo', 'runa', 'roca'].includes(m.s)) return; const [x, y, z, vx, vy, vz] = m.p.map(n); this.shot({ x, y, z, vx, vy, vz, own: o, dmg: 0, k: m.s, life: clamp(n(m.l), 0, 3), ghost: true, home: m.s === 'runa' }); break; }
      case 'left': this.onLeave(m.id); break;
    }
  }
  onLeave(id) { const a = this.actors.find(q => q.pid === id && !q.bot); if (id === 'host' || a && this.o.players[0]?.id === id) { if (!this.over) { this.over = true; this.ui.lost('Se ha cortado la conexión:\nya no responde el anfitrión.'); } return; } if (a?.alive) { a.alive = false; a.hp = 0; this.ui.feed(`${a.name} abandonó la partida`); if (a.tagEl) a.tagEl.remove(); this.left = this.actors.filter(q => q.k === 'hero' && q.alive).length; this.vsCheck(); } }
  glide(a, dt) { const q = a.net; if (!q) return; const d = Math.hypot(q.x - a.pos.x, q.z - a.pos.z), k = d > 6 ? 1 : 1 - Math.exp(-11 * dt); a.pos.x = lerp(a.pos.x, q.x, k); a.pos.z = lerp(a.pos.z, q.z, k); a.yaw += angDiff(a.yaw, q.yaw) * k; a.pos.y = damp(a.pos.y, this.w.ground(a.pos.x, a.pos.z), 14, dt); a.spdNow = damp(a.spdNow, q.v || 0, 10, dt); }
  remote(a, dt) { this.glide(a, dt); a.castT = (a.castT || 0) - dt; if (a.atkT >= 0) { a.atkT += dt / a.atkD; if (a.atkT >= 1) a.atkT = -1; } if (a.rollT >= 0) { a.rollT += dt / .44; if (a.rollT >= 1) a.rollT = -1; } }
  foeRemote(a, dt) { this.glide(a, dt); a.wind = a.windN ? 1 : -1; if (a.atkT >= 0) { a.atkT += dt / .45; if (a.atkT >= 1) a.atkT = -1; } }

  /* ================= presentación ================= */
  present(a, dt) {
    const g = a.m.group, far = dist(a.pos, this.me.pos) > 36; g.visible = !far && !a.hidden; if (a.tagEl) this.ui.placeTag(a.tagEl, a, g.visible && this.w.los(this.me.pos.x, this.me.pos.y + 1.5, this.me.pos.z, a.pos.x, a.pos.y + 1.5, a.pos.z)); if (!g.visible) return; g.position.copy(a.pos); g.rotation.y = a.yaw;
    const s = a.ps; s.t += dt * (a.stun > 0 && a.k !== 'hero' ? .2 : 1); s.spd = a.spdNow; s.atk = a.atkT >= 0 ? a.atkT : -1; s.combo = a.combo; s.heavy = a.heavy || a.d?.boss && a.combo % 2; s.block = a.block; s.aim = a.aim > 0 ? a.aim : a.shootT > 0 ? .1 : 0; s.roll = a.rollT; s.hurt = Math.max(0, a.flash); s.dead = a.alive ? 0 : a.dead || .01; s.wind = a.wind >= 0; s.air = a.air || 0; s.cast = a.castT > 0; pose(a.m, s, dt);
    a.flash = Math.max(0, a.flash - dt * 6); const u = a.m.mat.userData.u; this.w.light(a.pos.x, a.pos.y + 1.2, a.pos.z, tmpC); const nd = 1 - .8 * this.dk; if (a.k === 'hero') { tmpC.r += .26 * nd; tmpC.g += .24 * nd; tmpC.b += .22 * nd; if (a.torch) { tmpC.r += .2; tmpC.g += .12; tmpC.b += .05; } } u.uGlow.value.copy(tmpC); const wf = s.wind ? .09 + Math.sin(this.t * 24) * .06 : 0, G = a.guard > 0 ? .35 : 0, st = a.stagger > 0 ? .25 : 0; u.uFlash.value.setRGB(a.flash * .8 + wf + G + st, a.flash * .7 + G * .8 + st, a.flash * .6 + G * .3); u.uFade.value = a.alive ? 1 : 1 - clamp((a.dead - .7) / .3, 0, 1) * .5;
  }
  slash(a, c = 0xfff2d0) { const m = new THREE.Mesh(this.arcG, new THREE.MeshBasicMaterial({ color: a.gear?.arma && ITEMS[a.gear.arma]?.e ? ITEMS[a.gear.arma].c : c, transparent: true, opacity: .75, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })), r = (a.k === 'boss' ? a.d.range + .4 : a.s?.reach !== undefined ? 1.95 + a.s.reach : (a.d?.range || 1.7) + .2); m.position.set(a.pos.x, a.pos.y + (a.k === 'boss' ? 1.4 : 1), a.pos.z); m.rotation.set(0, a.yaw, 0); m.scale.set(r * (a.combo % 2 ? -1 : 1), r, r); if (a.heavy) m.rotation.order = 'YXZ', m.rotation.z = 1.35; else m.rotation.order = 'YXZ', m.rotation.z = a.combo % 2 ? .25 : -.25; this.scene.add(m); this.fxs.push({ m, t: 0, d: .2, f: (m, k) => { m.material.opacity = .75 * (1 - k); m.rotation.y = a.yaw + (a.combo % 2 ? -1 : 1) * (k - .5) * .9; } }); }
  ring(p, r, c) { const m = new THREE.Mesh(this.ringG, new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(p.x, this.w.ground(p.x, p.z) + .12, p.z); this.scene.add(m); this.fxs.push({ m, t: 0, d: .55, f: (m, k) => { m.scale.setScalar(.3 + r * smooth(k ** .6)); m.material.opacity = 1 - k; } }); this.flash.color.set(c); this.flash.position.set(p.x, p.y + 1.5, p.z); this.flash.intensity = 40; }
  stepFx(dt) { for (const f of [...this.fxs]) { f.t += dt / f.d; if (f.t >= 1) { this.scene.remove(f.m); f.m.material.dispose(); this.fxs.splice(this.fxs.indexOf(f), 1); } else f.f(f.m, f.t); } this.flash.intensity = damp(this.flash.intensity, 0, 7, dt); this.shake = Math.max(0, this.shake - dt * 1.6); for (const a of this.actors) if (a.tele) a.tele.material.opacity = .25 + Math.sin(this.t * 18) * .1; }
  shakeIt(v) { if (store.opt.shake) this.shake = Math.max(this.shake, v); }
  initParticles() { const N = this.PN = 420, g = new THREE.BufferGeometry(); this.pp = new Float32Array(N * 3).fill(-99); this.pc = new Float32Array(N * 3); this.pv = Array.from({ length: N }, () => ({ l: 0 })); g.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.pc, 3)); this.pts = new THREE.Points(g, new THREE.PointsMaterial({ size: .22, vertexColors: true, transparent: true, map: haloTexture(), depthWrite: false, blending: THREE.AdditiveBlending })); this.pts.frustumCulled = false; this.scene.add(this.pts); this.pi = 0; }
  spark(x, y, z, c, n, v, g = 1) { tmpC.set(c); for (let i = 0; i < n; i++) { const k = this.pi++ % this.PN, a = rnd() * 6.3, s = v * (.4 + rnd() * .6); this.pp.set([x, y, z], k * 3); this.pv[k] = { l: .35 + rnd() * .45, x: Math.sin(a) * s, y: rnd() * s * .9, z: Math.cos(a) * s, g: g * 9, r: tmpC.r, q: tmpC.g, b: tmpC.b }; } }
  puff(p, n, c) { this.spark(p.x, p.y + .3, p.z, c, n, 2.4, -.15); }
  stepParticles(dt) {
    const a = this.me, z = this.zoneNow; if (rnd() < dt * 14) { const q = rnd() * 6.3, r = 2 + rnd() * 9, x = a.pos.x + Math.sin(q) * r, y = a.pos.z + Math.cos(q) * r; const k = this.pi++ % this.PN; tmpC.set(z === 'rojo' || z === 'madera' ? 0xff8a3a : ZONES[z || 'azul'].sun).multiplyScalar(.7); this.pp.set([x, a.pos.y + rnd() * 3, y], k * 3); this.pv[k] = { l: 2.4, x: (rnd() - .5) * .5, y: .3 + rnd() * .4, z: (rnd() - .5) * .5, g: 0, r: tmpC.r, q: tmpC.g, b: tmpC.b }; }
    for (let i = 0; i < this.PN; i++) { const p = this.pv[i]; if (p.l <= 0) { this.pc[i * 3] = this.pc[i * 3 + 1] = this.pc[i * 3 + 2] = 0; continue; } p.l -= dt; p.y -= p.g * dt; this.pp[i * 3] += p.x * dt; this.pp[i * 3 + 1] += p.y * dt; this.pp[i * 3 + 2] += p.z * dt; const f = Math.min(1, p.l * 3); this.pc[i * 3] = p.r * f; this.pc[i * 3 + 1] = p.q * f; this.pc[i * 3 + 2] = p.b * f; }
    this.pts.geometry.attributes.position.needsUpdate = this.pts.geometry.attributes.color.needsUpdate = true;
  }
  applyZone(dt) {
    this.ambT = (this.ambT || 0) - dt; if (this.ambT <= 0) { this.ambT = .3; const m = this.me; let f = m.torch ? .3 : 0; for (const q of this.w.torches) { const d = Math.hypot(q.x - m.pos.x, q.z - m.pos.z); if (d < 9) f = Math.max(f, (1 - d / 9) * (q.bare ? 1 : .5)); } const h = m.hp / m.max; ambient({ fire: f, heart: m.alive && h < .3 && !this.ui.isOpen ? 1 - h / .3 : 0 }); }
    const a = this.me, z = this.w.zone[this.w.cell(a.pos.x, a.pos.z)] || this.zoneNow || 'azul'; if (z !== this.zoneNow) { this.zoneNow = z; if (!this.bossOn) setZone(z); } const Z = ZONES[z], k = 1 - Math.exp(-(dt === 1 ? 99 : 2.2) * dt), mob = this.vs ? .9 : 1; const L = (c, h) => c.lerp(tmpC.set(h), k);
    L(this.hemi.color, Z.sky); L(this.hemi.groundColor, Z.gnd); L(this.sun.color, Z.sun); const D = this.dk = damp(this.dk, this.vs ? 0 : this.darkOf(this.w.rooms[this.w.room[this.w.cell(a.pos.x, a.pos.z)]]), dt === 1 ? 99 : 2.6, dt); this.scene.fog.color.lerp(tmpC.set(Z.fog).multiplyScalar(1 - .9 * D), k); this.scene.background.copy(this.scene.fog.color); this.hemi.intensity = lerp(this.hemi.intensity, Z.amb * mob * (1 - .95 * D), k); this.sun.intensity = lerp(this.sun.intensity, Z.si * mob * (1 - .97 * D), k); L(this.lamp.color, Z.torch);
    const p = a.pos, sx = Math.round(p.x), sz = Math.round(p.z); this.sun.position.set(sx - 8, p.y + 24, sz - 6); this.sun.target.position.set(sx, p.y, sz); this.lamp.position.set(p.x + Math.sin(a.yaw + .9) * .75, p.y + 2.35, p.z + Math.cos(a.yaw + .9) * .75); const fl = Math.sin(this.t * 13) * .06 + Math.sin(this.t * 7.3) * .06; this.lamp.distance = damp(this.lamp.distance, a.torch ? 20 : 13, 6, dt); this.lamp.intensity = damp(this.lamp.intensity, (a.torch ? 46 : lerp(17, 2.2, D)) * (1 + fl), 16, dt);
    if (this.pool.length) { const H = this.w.ents.filter(e => (e.k === 'hachon' || e.k === 'brasero') && e.lit && dist(e, p) < 34).sort((x, y) => dist(x, p) - dist(y, p)); this.pool.forEach((l, i) => { const e = H[i]; if (e) l.position.set(e.x, e.ty + .75, e.z); l.intensity = e ? 42 * (1 + Math.sin(this.t * 11 + i * 2) * .06) : 0; }); }
  }
  updateCam(dt, snap) {
    const a = this.spec ? this.actors.find(q => q.k === 'hero' && q.alive) || this.me : this.me, p = a.pos, aim = this.me.aim > 0, D = aim ? Math.min(this.camDist, 6.2) : this.camDist, P = aim ? Math.min(this.camPitch, .3) : this.camPitch, sh = aim ? .8 : 0; if (this.bossOn && !aim) this.bz = damp(this.bz || 1, 1.22, 2, dt); else this.bz = damp(this.bz || 1, 1, 3, dt); this.cd = snap ? D : damp(this.cd || D, D * this.bz * (gfx.h > gfx.w ? 1.12 : 1), 6, dt); this.cp = snap ? P : damp(this.cp ?? P, P, 12, dt);
    this.ct ||= p.clone(); if (snap) this.ct.copy(p); else { this.ct.x = damp(this.ct.x, p.x, 13, dt); this.ct.z = damp(this.ct.z, p.z, 13, dt); this.ct.y = damp(this.ct.y, p.y, 7, dt); } this.shx = damp(this.shx || 0, sh, 8, dt);
    const y = this.camYaw, tx = this.ct.x - Math.cos(y) * -this.shx, tz = this.ct.z - Math.sin(y) * this.shx, h = 1.45, c = this.cam; c.position.set(tx + Math.sin(y) * Math.cos(this.cp) * this.cd, this.ct.y + h + Math.sin(this.cp) * this.cd, tz + Math.cos(y) * Math.cos(this.cp) * this.cd); if (this.shake > 0) { const s = this.shake * this.shake * .5; c.position.x += (rnd() - .5) * s; c.position.y += (rnd() - .5) * s; c.position.z += (rnd() - .5) * s; } c.lookAt(tx, this.ct.y + h - .1, tz);
    const L = this.lock; this.lockRing.visible = !!L; if (L) { this.lockRing.position.set(L.x, L.y, L.z); this.lockRing.lookAt(c.position); this.lockRing.rotation.z = this.t * 2; const q = 1.5 - .6 * this.me.aim; this.lockRing.scale.setScalar(q * clamp(dist(L, p) / 12, .8, 1.8)); }
  }
  refreshTools() { this.ui.tools(this); }
  hud(dt) { this.ui.hud(this, dt); }
  /** Pista del siguiente objetivo de la campaña. */
  goal() {
    const F = this.flags, T = this.save.tools, d = regionOf(Math.floor(this.me.pos.x / CELL), Math.floor(this.me.pos.z / CELL)).id, cap = FAMILY.find(f => F['boss_' + f.boss] && !F[f.id]);
    if (cap) return { fam0: 'Cayó el Rey; junto a su trono\nInés sufre el abandono.', fam1: 'Morvo es charco; en su prisión\nMara aguarda tu canción.', fam2: 'Calla el yunque; tras la reja\nBruno con nadie se queja.', fam3: 'Calla El Eco; en su rincón\nlate Teo, un corazón.' }[cap.id];
    if (F.b4) return 'Tu familia cena en casa;\nqueda oro bajo la brasa.';
    if (!T.includes('arco')) return F.boss_reyoseo ? 'Cayó el Rey; su cofre abierto\nhará de tu pulso acierto.' : d === 'd1' ? F.gD1 ? 'Ya se abrió el salón del trono:\nquítale al Rey ese tono.' : 'Tres campanas guardan turno:\nlee el letrero nocturno.' : F.gL1 ? 'En la Cripta, rumbo al norte,\nun Rey muerto tiene corte.' : 'Al oeste, en sala oscura,\ndos antorchas son la cura.';
    if (!F.gE) return 'Vuelve al Salón: hay al este\nun cristal azul celeste.'; if (!F.gL2) return 'Cuatro nombres en penumbra:\nlee el verso, y luego alumbra.'; if (!F.gQ) return 'Tres cristales, clave lenta:\nla bodega te la cuenta.';
    if (!T.includes('fuego')) return F.boss_granlimo ? 'Morvo es charco y es historia:\nsu cofre guarda la gloria.' : d === 'd2' ? F.gD2 ? 'Ya la charca abrió su boca:\nrinde a Morvo, que te toca.' : 'Flecha al ojo, puente al paso:\ncruza el agua sin retraso.' : 'Al norte un portón de setas\nhierve con burbujas quietas.'; if (!F.t0) return 'En la Celda, al sur, la seda\ncon tu fuego no se queda.';
    if (!T.includes('gancho')) return 'Al oeste, entre maderos,\nhay un gancho de barqueros.'; if (!F.gB) return 'Tres braseros sin candela:\ndales flecha con estela.'; if (!T.includes('martillo')) return F.boss_gorrak ? 'Gorrak duerme entre virutas:\nsu mazo abre nuevas rutas.' : d === 'd3' ? F.gD3 ? 'Ruge el yunque, el paso es llano:\nGorrak tiene el mazo en mano.' : 'Tres hornos piden comida:\nflecha y gancho, de corrida.' : 'Tras las tablas, un portal\nhuele a hierro y a metal.';
    if (!F.gN) return 'Lleva al norte del Salón\ntres runas y un corazón.'; if (!F.m3) return 'En la Antesala hay un muro\nque al mazo no está seguro.'; if (F.boss_eco) return 'Se hizo el silencio en la sala:\nun cofre de oro regala.';
    return d === 'd4' ? F.gD4 ? 'El Eco repite y miente:\ntápale la voz, valiente.' : 'Lo que El Eco dice, miente:\ndalo vuelta, frente a frente.' : 'Un portal de luz morada\nlleva al fondo de la nada.';
  }
  dispose() { ambient({ fire: 0, heart: 0 }); this.w.dispose(); for (const a of this.actors) a.tagEl?.remove(); if (this.net) { this.net.on = this.net.onleave = () => {}; this.net.leave(); this.net = null; } }
}

function arcGeo() { const p = [], n = 14; for (let i = 0; i < n; i++) { const a = -1.15 + i / n * 2.3, b = -1.15 + (i + 1) / n * 2.3, k = i / n, q = (i + 1) / n, r0 = 1 - .5 * k, r1 = 1 - .5 * q; const P = (an, r) => [Math.sin(an) * r, 0, Math.cos(an) * r]; p.push(...P(a, 1), ...P(b, 1), ...P(a, r0), ...P(b, 1), ...P(b, r1), ...P(a, r0)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; }
export function potionGeo() { return new Geo(mulberry(4)).lathe([[.12, -.25], [.22, -.1], [.18, .08], [.07, .16], [.08, .24]], 8, 0xd6384a, { e: .5 }).cyl(.07, .07, .1, 6, 0x8a5e3a, { y: .24 }).build(); }
