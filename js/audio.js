// Sonido sintetizado con WebAudio: nada se descarga. Efectos con distancia y paneo, eco por zona, ambiente vivo y música generativa.
import { store } from './save.js';
let ac, master, bus, musG, ambG, wet, noise, brown, loops, O, PR = 1, next = 0, zone = 'aldea', duck = 1;
const now = () => ac.currentTime, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = L => L[Math.floor(Math.random() * L.length)];

/** Monta el grafo sobre un contexto. También sirve con uno fuera de línea para medir los efectos. */
export function mount(ctx) {
  ac = ctx; const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, buf = (sec, f) => { const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate); f(b.getChannelData(0)); return b; };
  master = ac.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 5; master.connect(ac.destination);
  noise = buf(1, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }); brown = buf(4, d => { let y = 0; for (let i = 0; i < d.length; i++) { y = (y + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = y * 3.5 * Math.min(1, i / 4000, (d.length - i) / 4000); } });
  bus = G(.6, master); musG = G(.1, master); ambG = G(.3, master);
  // eco de piedra
  const rv = ac.createConvolver(), n = ac.sampleRate * 1.7, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * (.55 - .4 * i / n); d[i] = y * (1 - i / n) ** 3.2; } } rv.buffer = ir; rv.connect(G(.9, bus)); wet = G(.3, rv);
  const d = ac.createDelay(1), f = G(.38); d.delayTime.value = .38; musG.connect(d); d.connect(f); f.connect(d); f.connect(master);
  // lechos continuos: viento, fuego y rumor de lava
  const bed = (b, type, freq, q) => { const s = ac.createBufferSource(), flt = ac.createBiquadFilter(), g = G(0, ambG); s.buffer = b; s.loop = true; flt.type = type; flt.frequency.value = freq; flt.Q.value = q; s.connect(flt).connect(g); s.start(); return { g, flt, v: 0 }; };
  loops = { wind: bed(brown, 'bandpass', 320, .7), fire: bed(brown, 'lowpass', 700, .4), deep: bed(brown, 'lowpass', 95, 1.2) }; volumes();
}
export function unlock() {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
  try { mount(new (window.AudioContext || window.webkitAudioContext)()); } catch { ac = null; return; }
  ac.resume?.().catch(() => {}); setInterval(tick, 120);
}
export function volumes() { if (!ac) return; const t = now(), o = store.opt; bus.gain.setTargetAtTime(o.vol * 1.7, t, .05); ambG.gain.setTargetAtTime(o.vol * .9, t, .05); musG.gain.setTargetAtTime(o.music * .2 * duck, t, .15); }
/** Baja la música mientras habla el narrador. */
export function ducking(on) { duck = on ? .45 : 1; volumes(); }
export function setZone(z) { zone = z; if (ac) { wet.gain.setTargetAtTime(z === 'aldea' || z === 'cuento' ? .06 : z === 'morado' || z === 'jefe' || z === 'noche' || z === 'vacio' || z === 'osario' ? .5 : .32, now(), .4); } }
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

/* ---------- piezas ---------- */
const env = (g, n, t, v, att) => { g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), n + att); g.gain.exponentialRampToValueAtTime(.0001, n + Math.max(t, att + .02)); };
function tone(f, f2, t, type = 'sine', v = .5, when = 0, out = O, att = .005) {
  const n = now() + when, o = ac.createOscillator(), g = ac.createGain(), k = out === musG ? 1 : PR; o.type = type; o.frequency.setValueAtTime(f * k, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2 * k), n + t); env(g, n, t, v, att); o.connect(g).connect(out); o.start(n); o.stop(n + t + .05);
}
function hiss(f, q, t, v = .5, when = 0, type = 'bandpass', f2 = f, att = .003) {
  const n = now() + when, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f * PR, n); b.frequency.exponentialRampToValueAtTime(f2 * PR, n + t); b.Q.value = q; env(g, n, t, v, att); s.connect(b).connect(g).connect(O); s.start(n, Math.random()); s.stop(n + t + .05);
}
/** Metal: parciales inarmónicos que se apagan a distinto ritmo. */
const metal = (f, t, v = .3, w = 0) => [1, 2.76, 5.4, 8.93].forEach((k, i) => f * k < 11000 && tone(f * k, f * k * .997, t / (1 + i * .7), 'sine', v / (1 + i * .8), w));
const thud = (f, v = .8, w = 0, t = .16) => tone(f, f * .35, t, 'sine', v, w);
const wood = (f, v = .5, w = 0) => { tone(f, f * .8, .07, 'triangle', v, w); hiss(f * 4, 3, .03, v * .6, w); };
/** Garganta: sierra con temblor filtrada por dos formantes. */
function throat(f, f2, t, v = .5, F = [500, 1100], w = 0, rough = 24) {
  const n = now() + w, o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * PR, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2 * PR), n + t); l.frequency.value = rough; lg.gain.value = f * .16; l.connect(lg).connect(o.frequency); env(g, n, t, v, Math.min(.06, t / 4));
  for (const q of F) { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = q * PR; b.Q.value = 4; o.connect(b).connect(g); } g.connect(O); o.start(n); l.start(n); o.stop(n + t + .05); l.stop(n + t + .05);
}
const chord = (L, t, type, v, gap) => L.forEach((f, i) => tone(f, f, t, type, v, i * gap));
const bones = (n = 4, v = .35) => { for (let i = 0; i < n; i++) wood(rnd(700, 1500), v, i * rnd(.03, .06)); }, squish = (v = .6) => { hiss(900, 2, .16, v, 0, 'bandpass', 220); tone(190, 70, .14, 'sine', v); tone(310, 120, .08, 'sine', v * .5, .06); };

/* ---------- efectos; a = variante ---------- */
const BODY = { esqueleto: 'hueso', arquero: 'hueso', reyoseo: 'hueso', limo: 'limo', granlimo: 'limo', guardia: 'metal', eco: 'piedra', arana: 'limo' };
const FX = {
  swing: a => { const [f, t, v] = { daga: [1700, .11, .3], espada: [1000, .17, .42], hacha: [620, .24, .5], martillo: [380, .3, .6], lanza: [1350, .15, .36], mandoble: [560, .27, .52] }[a] || [1000, .17, .4]; hiss(f, 1.1, t, v * 1.7, 0, 'bandpass', f * 2.6, t * .45); if (a === 'espada' || a === 'mandoble') metal(1900, .16, .03, t * .3); },
  hit: a => { const b = BODY[a] || a; thud(150, .8); hiss(1900, .8, .06, .55); if (b === 'hueso') bones(3, .4); else if (b === 'limo') squish(.5); else if (b === 'metal') metal(520, .35, .22); else if (b === 'piedra') { metal(980, .6, .14); hiss(700, 1, .12, .4); } else hiss(420, 1, .12, .5, .01, 'lowpass'); },
  crit: a => { FX.hit(a); hiss(3200, 1.2, .12, .4); metal(1250, .5, .2, .01); thud(75, .9, 0, .26); },
  hurt: a => { thud(130, .7); hiss(700, .8, .1, .4); a === 'm' ? throat(330, 220, .2, .55, [820, 1700], .02, 9) : throat(175, 110, .22, .6, [560, 1150], .02, 9); },
  block: () => { metal(640, .5, .3); hiss(3800, 2, .05, .45); thud(160, .5); }, guard: () => { metal(330, .9, .35); hiss(900, .8, .3, .4); },
  bow: () => { tone(290, 95, .16, 'triangle', .55); tone(146, 90, .22, 'sine', .3); hiss(2800, 1.2, .18, .32, .02, 'bandpass', 1300); }, draw: () => { for (let i = 0; i < 6; i++) wood(260 + i * 40, .09, i * .055); hiss(400, 5, .32, .16, 0, 'bandpass', 950, .1); },
  stick: () => { wood(420, .5); tone(170, 150, .2, 'triangle', .2, .01); }, fizz: () => { hiss(2400, 1, .25, .3, 0, 'bandpass', 600); tone(520, 160, .2, 'sine', .2); },
  roll: () => { hiss(300, .8, .28, .5, 0, 'lowpass', 140, .05); wood(210, .25, .2); },
  step: a => { hiss(a === 'madera' ? 420 : 260, 1, .06, .6, 0, 'lowpass'); thud(a === 'madera' ? 130 : 85, .4, 0, .08); if (a === 'verde') hiss(1300, 2, .07, .1, .02, 'bandpass', 500); if (a === 'aldea') hiss(1700, .8, .07, .07, .01); }, mail: () => hiss(5200, 2, .07, .22, .02),
  chest: () => { for (let i = 0; i < 7; i++) wood(180 + i * 22, .16, i * .05); metal(900, .3, .14); chord([523, 659, 784, 1047, 1319], .5, 'triangle', .27, .09); },
  item: () => { hiss(2600, 1, .05, .16); chord([660, 990], .18, 'triangle', .3, .07); }, coin: () => { metal(1500, .3, .2); metal(1900, .35, .2, .07); },
  equip: a => { if (a === 'arma' || a === 'escudo') { hiss(3000, 2, .22, .3, 0, 'bandpass', 6200, .1); metal(1150, .6, .2, .12); } else if (a === 'arco') { FX.draw(); } else if (a === 'amuleto') { metal(1700, .8, .16); chord([880, 1320], .5, 'sine', .14, .06); } else { hiss(900, .8, .16, .35); hiss(5000, 3, .1, .16, .08); metal(520, .3, .14, .12); } },
  bell: () => { [.5, 1, 1.19, 1.5, 2, 2.66, 3.9].forEach((k, i) => tone(392 * k, 392 * k * .998, [4.2, 3.4, 2.4, 1.8, 1.4, .9, .5][i], 'sine', [.3, .42, .2, .14, .2, .12, .08][i])); hiss(3200, 2, .05, .3); }, portal: () => { hiss(300, 2, 1.3, .5, 0, 'bandpass', 2200, .5); chord([220, 330, 440, 660], 1.4, 'sine', .16, .09); },
  crystal: () => { chord([1047, 1568, 2093, 2637], 1.1, 'sine', .22, .05); metal(1400, .9, .08); }, wrong: () => chord([196, 147], .34, 'sawtooth', .16, .15),
  gate: () => { for (let i = 0; i < 11; i++) { metal(rnd(260, 420), .1, .12, i * .085); hiss(800, 2, .05, .2, i * .085); } hiss(130, 1.2, 1, .7, 0, 'lowpass', 90, .1); thud(58, 1, .98, .4); },
  cage: () => { metal(310, 1.2, .32); metal(470, .9, .2, .07); hiss(1800, 1, .1, .35); thud(70, .8); }, chain: () => { for (let i = 0; i < 7; i++) metal(rnd(1300, 2400), .09, .08, i * rnd(.05, .09)); },
  burn: () => { hiss(420, .6, .5, .6, 0, 'bandpass', 1500, .12); hiss(700, .5, .9, .35, .2, 'lowpass', 250); for (let i = 0; i < 9; i++) hiss(rnd(1800, 4200), 4, .02, .3, .15 + rnd(.8)); }, ignite: () => { hiss(500, .7, .35, .5, 0, 'bandpass', 1700, .08); for (let i = 0; i < 4; i++) hiss(3000, 4, .02, .25, .1 + rnd(.3)); }, snuff: () => { hiss(3600, .7, .4, .32, 0, 'bandpass', 800); thud(110, .25); },
  breakw: () => { thud(62, 1, 0, .5); hiss(300, .6, .5, .9, 0, 'lowpass', 90); for (let i = 0; i < 10; i++) { wood(rnd(150, 420), .32, .08 + rnd(.6)); hiss(rnd(500, 1400), 1, .06, .25, .05 + rnd(.6)); } }, glass: () => { for (let i = 0; i < 12; i++) metal(rnd(1500, 3800), .35, .09, rnd(.35)); hiss(5000, .8, .2, .4); thud(90, .7); },
  slam: () => { tone(95, 26, .6, 'sine', 1); hiss(190, .7, .45, .8, 0, 'lowpass', 55); for (let i = 0; i < 5; i++) wood(rnd(160, 300), .22, .1 + rnd(.3)); },
  roar: a => { const [f, F] = { reyoseo: [130, [650, 1300]], granlimo: [70, [260, 620]], gorrak: [88, [430, 950]], eco: [105, [380, 1900]] }[a] || [95, [480, 1050]]; throat(f, f * .55, 1.25, 1, F, 0, 31); throat(f * 1.5, f * .7, 1.05, .6, F.map(q => q * 1.2), .06, 19); hiss(420, .8, 1, .35, 0, 'bandpass', 200, .1); thud(50, .8, 0, .7); if (a === 'reyoseo') bones(9, .35); if (a === 'eco') chord([415, 440, 466], 1.5, 'sine', .16, .05); },
  // voces de las criaturas: aviso, dolor y muerte
  alert: a => ({ esqueleto: () => bones(6, .4), arquero: () => bones(5, .35), limo: () => { squish(.5); squish(.3); }, murcielago: () => [0, .08, .15].forEach(w => tone(3400, 2500, .06, 'triangle', .22, w)), arana: () => { for (let i = 0; i < 9; i++) hiss(2600, 5, .02, .3, i * .035); hiss(3600, 1, .3, .16, .1); }, trasgo: () => [0, .11, .2].forEach((w, i) => throat(330 + i * 60, 260, .11, .6, [900, 2000], w, 40)), guardia: () => { metal(240, .7, .25); throat(80, 60, .5, .6, [300, 700], .05); }, acolito: () => { for (let i = 0; i < 5; i++) hiss(rnd(1800, 3200), 3, .12, .25, i * .1, 'bandpass', 2400, .05); tone(220, 233, .7, 'sine', .2); } })[a]?.(),
  foe: a => ({ esqueleto: () => { bones(10, .45); thud(90, .5, .1); }, arquero: () => bones(9, .45), limo: () => { squish(.8); tone(120, 400, .2, 'sine', .3, .1); }, murcielago: () => tone(3000, 900, .28, 'triangle', .3), arana: () => { hiss(3200, 1, .3, .4, 0, 'bandpass', 900); squish(.4); }, trasgo: () => throat(420, 150, .38, .8, [850, 1900], 0, 34), guardia: () => { for (let i = 0; i < 5; i++) metal(rnd(260, 620), .4, .2, i * .07); thud(70, .8, .25); }, acolito: () => { throat(260, 90, .6, .6, [600, 1300], 0, 12); hiss(2600, 1, .5, .3, 0, 'bandpass', 500); } }[a] || (() => { tone(240, 60, .3, 'square', .2); hiss(700, .7, .25, .35); }))(),
  cast: () => { tone(260, 980, .55, 'sine', .28); tone(262, 1480, .55, 'triangle', .12, .04); hiss(1800, 2, .5, .2, 0, 'bandpass', 5200, .25); }, orb: () => { tone(760, 300, .32, 'sine', .3); tone(1140, 460, .3, 'triangle', .12); hiss(1500, 3, .25, .16); }, spit: () => squish(.5),
  potion: () => { wood(620, .4); [0, .12, .24].forEach((w, i) => tone(240 + i * 40, 420 + i * 60, .09, 'sine', .4, .08 + w)); chord([523, 659, 880], .5, 'sine', .16, .07); }, level: () => { chord([392, 523, 659, 784, 1047], .6, 'triangle', .3, .09); chord([523, 659, 784], 1.3, 'sine', .18, .01); metal(1047, 1, .1, .4); },
  ach: () => chord([784, 988, 1175, 1568], .6, 'sine', .24, .08), die: () => { throat(190, 70, .8, .7, [520, 1000], 0, 11); thud(70, .9, .35, .3); hiss(300, .8, .25, .4, .35, 'lowpass'); }, bossdie: () => { throat(110, 34, 1.9, 1, [420, 900], 0, 17); for (let i = 0; i < 12; i++) hiss(rnd(300, 900), 1, .1, .4, rnd(1.4)); thud(44, 1, 1.3, .8); chord([262, 330, 392, 523], 1.6, 'triangle', .2, .16); },
  ui: () => { wood(780, .2); tone(560, 690, .05, 'triangle', .14); }, tick: () => wood(1500, .09), page: () => { hiss(1300, .8, .16, .2, 0, 'bandpass', 3200, .06); wood(300, .12, .1); }, shut: () => hiss(2600, .8, .12, .16, 0, 'bandpass', 900), card: () => { hiss(2200, 1.2, .07, .28, 0, 'bandpass', 4600); wood(520, .2, .03); }, deal: () => { for (let i = 0; i < 3; i++) { hiss(2000, 1.2, .07, .3, i * .1, 'bandpass', 4200); wood(430, .2, i * .1 + .03); } },
  anvil: () => { metal(1180, 1.1, .38); metal(1710, .8, .18); hiss(4200, 1, .05, .5); thud(140, .6); for (let i = 0; i < 5; i++) hiss(rnd(3000, 6000), 5, .02, .18, .03 + rnd(.25)); },
  rest: () => { chord([262, 330, 392, 523], 1.2, 'sine', .22, .14); FX.ignite(); }, zone: () => { tone(98, 97, 2, 'sine', .34, 0, O, .1); metal(196, 1.8, .12); }, hook: () => { hiss(1500, 3, .3, .3, 0, 'bandpass', 3800); FX.chain(); metal(900, .3, .25, .32); }, blast: () => { FX.slam(); hiss(900, .6, .5, .5, 0, 'bandpass', 200); }, lose: () => chord([392, 330, 262, 196], .7, 'triangle', .3, .2),
  // ambiente y relato
  drip: () => { tone(1500, 900, .07, 'sine', .22); tone(1900, 1250, .05, 'sine', .12, .09); }, bird: () => { const f = rnd(2300, 3400); for (let i = 0; i < 3 + rnd(3); i++) tone(f * rnd(.9, 1.15), f * rnd(1.1, 1.35), .07, 'sine', .12, i * .1); }, bubble: () => { for (let i = 0; i < 3; i++) tone(rnd(160, 260), rnd(380, 560), .09, 'sine', .2, rnd(.5)); }, creak: () => { for (let i = 0; i < 9; i++) throat(rnd(90, 130), 95, .05, .12, [700, 1500], i * rnd(.05, .08), 3); }, whisper: () => { for (let i = 0; i < 6; i++) hiss(rnd(1500, 3600), 4, .13, .16, i * .13 + rnd(.05), 'bandpass', rnd(1500, 3600), .05); }, gust: () => hiss(260, .8, 2.6, .28, 0, 'bandpass', 520, 1.2), heart: () => { thud(62, .9, 0, .13); thud(52, .7, .2, .14); },
  chop: () => { wood(240, .8); thud(120, .6); hiss(1500, 1, .05, .5); }, thunder: () => { hiss(1400, .5, .12, .8); hiss(150, .6, 2.6, 1, .05, 'lowpass', 50, .05); thud(42, 1, .1, 1.4); for (let i = 0; i < 6; i++) hiss(110, .8, .5, .5, .4 + rnd(1.5), 'lowpass', 60, .1); }, vanish: () => { tone(900, 90, 1.3, 'sine', .35); hiss(3000, 1, 1.2, .3, 0, 'bandpass', 250, .2); chord([622, 587, 440], 1, 'sine', .14, .08); }, voices: () => [220, 277, 330, 440].forEach((f, i) => { tone(f, f * 1.01, 1.9, 'sine', .15, i * .2, O, .5); throat(f, f, 1.5, .1, [700, 1250], i * .2, 5); }),
};
const last = {}; let recent = [];
/** sfx('hit', { a: 'limo', v: .6, pan: -.3, p: 1.1 }) — variante, volumen, lado y tono. */
export function sfx(n, o = {}) {
  if (typeof o === 'number') o = { v: o }; const v = o.v ?? 1; if (!ac || !FX[n] || (ac.state !== 'running' && !ac.startRendering) || !store.opt.vol || v < .03) return false;
  const t = now(); if (!ac.startRendering) { if (t - (last[n] ?? -1) < .04) return false; recent = recent.filter(q => t - q < .4); if (recent.length > 16) return false; recent.push(t); last[n] = t; }
  const g = ac.createGain(); g.gain.value = Math.min(1.4, v); let end = g; if (ac.createStereoPanner) { end = ac.createStereoPanner(); end.pan.value = Math.max(-1, Math.min(1, o.pan || 0)); g.connect(end); } end.connect(bus); g.connect(wet); O = g; PR = (o.p || 1) * rnd(.95, 1.05);
  try { FX[n](o.a); } catch { /* audio opcional */ } O = null; PR = 1; if (!ac.startRendering) setTimeout(() => { end.disconnect(); g.disconnect(); }, 5200); return true;
}
export const SOUNDS = Object.keys(FX);

/* ---------- narrador ---------- */
let tape;
/** Reproduce un verso grabado. Devuelve { stop } o null si no se puede oír. */
export async function narrate(R, key, done) {
  if (!ac || !R.LINES[key]) return null;
  try { tape ||= ac.decodeAudioData(Uint8Array.from(atob(R.MP3), c => c.charCodeAt(0)).buffer); const b = await tape; if (ac.state !== 'running') return null;
    const [t, d, v] = R.LINES[key], s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = store.opt.vol * 1.5; s.connect(g).connect(master); s.start(0, t, d); const q = setTimeout(done, v * 1000);
    return { stop() { clearTimeout(q); g.gain.setTargetAtTime(0, now(), .04); s.stop(now() + .25); } };
  } catch { tape = null; return null; }
}
export const forgetTape = () => { tape = null; };

/* ---------- ambiente ---------- */
const amb = { fire: 0, heart: 0, on: 0 }; let nextAmb = 0, nextHeart = 0;
/** fire: cercanía del fuego 0..1; heart: 0..1 cuando queda poca vida. */
export function ambient(o) { Object.assign(amb, o); }
const LIFE = { aldea: ['bird', 'bird', 'gust'], cuento: ['bird', 'bird'], azul: ['drip', 'drip', 'gust', 'chain'], piedra: ['drip', 'creak', 'gust'], rojo: ['chain', 'creak', 'gust', 'drip'], verde: ['bubble', 'bubble', 'drip'], madera: ['creak', 'creak', 'gust', 'chain'], morado: ['whisper', 'whisper', 'gust'], noche: ['gust', 'whisper'], jefe: [], osario: ['creak', 'gust', 'whisper', 'drip'], pantano: ['bubble', 'bubble', 'bubble', 'drip'], fragua: ['chain', 'creak', 'gust'], vacio: ['whisper', 'gust', 'whisper'] };
function tick() {
  if (!ac || ac.state !== 'running') return; const t = now(), W = { aldea: .25, cuento: .2, noche: 1, madera: .8, morado: .6, jefe: .5, vacio: 1, fragua: .2 }[zone] ?? .4, set = (l, v) => l.g.gain.setTargetAtTime(v, t, .35);
  set(loops.wind, W * (.55 + .45 * Math.sin(t * .31))); loops.wind.flt.frequency.setTargetAtTime(330 + 150 * Math.sin(t * .23), t, .5); set(loops.fire, amb.fire * .9); set(loops.deep, zone === 'rojo' || zone === 'jefe' || zone === 'fragua' ? .9 : zone === 'aldea' || zone === 'cuento' ? 0 : .35);
  if (store.opt.vol) { if (amb.fire > .05 && Math.random() < amb.fire * .55) { O = ambG; hiss(rnd(1500, 4500), 5, .018, .5 * amb.fire, rnd(.1)); O = null; } if (t > nextAmb) { nextAmb = t + rnd(3.5, 9); const L = LIFE[zone]; if (L?.length) sfx(pick(L), { v: rnd(.25, .6), pan: rnd(-.9, .9) }); } if (amb.heart > 0 && t > nextHeart) { nextHeart = t + 1.15 - amb.heart * .4; sfx('heart', .35 + amb.heart * .4); } }
  music();
}

/* ---------- música medieval ---------- */
// Piezas propias en modos antiguos: laúd, flauta dulce, zanfona de bordón y tambor de marco.
// Cada frase usa grados del modo (0 = final; 7 = octava); '-' alarga, '.' calla; cada paso es una corchea.
const MODE = { dorico: [0, 2, 3, 5, 7, 9, 10], mixo: [0, 2, 4, 5, 7, 9, 10], eolico: [0, 2, 3, 5, 7, 8, 10], frigio: [0, 1, 3, 5, 7, 8, 10], jonico: [0, 2, 4, 5, 7, 9, 11] };
const P = L => L.map(q => q.trim().split(/\s+/));
const TUNES = {
  aldea: { f: 196, m: 'mixo', r: 5.4, n: 6, drum: 'X..x.x', lute: [0, 2, 4, 2, 4, 2], ph: P(['4 - 4 5 4 3 | 2 - 3 4 - - | 4 - 5 6 5 4 | 3 2 1 2 - -', '4 - 4 5 4 3 | 2 - 3 4 - 2 | 3 2 1 2 1 -1 | 0 - - 0 - -', '7 - 7 6 5 6 | 7 6 5 4 - - | 5 - 4 3 4 5 | 4 3 2 1 - -', '7 - 7 6 5 6 | 4 5 6 4 - 2 | 3 2 1 2 1 -1 | 0 - - 0 - -']), bass: [0, 0, 3, 4] },
  cuento: { f: 220, m: 'dorico', r: 3.5, n: 6, drum: '', lute: [0, 4, 7, 9, 7, 4], ph: P(['4 - - 3 2 1 | 2 - 3 4 - - | 6 - 5 4 - 3 | 4 - - - - .', '4 - - 3 2 1 | 2 - 1 0 - -1 | 0 - 1 2 - 1 | 0 - - - - .', '7 - 6 7 8 - | 6 - 5 4 - - | 5 4 3 4 2 - | 1 - - - - .']), bass: [0, 2, 6, 0] },
  noche: { f: 147, m: 'frigio', r: 2.2, n: 6, drum: 'x.....', dr: .6, lute: [0, -9, 4, -9, 7, -9], ph: P(['0 - - 1 - - | 0 - - - - . | 2 - 1 0 - -1 | 0 - - - - .', '4 - - 5 - 4 | 3 - 1 2 - - | 1 - - 0 - - | . . . . . .']), bass: [0, 1, 6, 0] },
  azul: { f: 147, m: 'dorico', r: 3.5, n: 6, drum: '', dr: .5, lute: [0, 4, 7, 4, 9, 7], ph: P(['0 - 2 4 - 3 | 2 - 1 2 - - | 4 - 5 6 - 4 | 5 4 3 4 - -', '7 - 6 4 - 5 | 3 - 4 2 - - | 1 - 2 3 2 1 | 0 - - - - .', '. . . 4 5 6 | 7 - - 6 - - | 4 - 2 3 - 1 | 0 - - - - .']), bass: [0, 6, 3, 0] },
  piedra: { f: 165, m: 'eolico', r: 3.1, n: 6, drum: 'X...x.', lute: [0, 4, 7, -9, 4, -9], ph: P(['4 - 4 3 - 2 | 3 - 2 1 - - | 2 - 3 4 - 2 | 1 - - 0 - -', '7 - 6 5 - 4 | 5 - 4 3 - - | 4 3 2 1 - 2 | 0 - - - - .']), bass: [0, 5, 6, 0] },
  rojo: { f: 131, m: 'frigio', r: 3.4, n: 6, drum: 'X..X..', dr: .6, lute: [0, 4, 7, 4, 7, 4], ph: P(['0 1 0 -1 - 0 | 1 - 2 1 - - | 3 2 1 2 - 1 | 0 - - - - .', '4 5 4 3 - 4 | 2 - 3 1 - - | 2 1 0 -1 - 1 | 0 - - - - .']), bass: [0, 1, 0, 6] },
  verde: { f: 156, m: 'dorico', r: 4.4, n: 5, drum: 'x....', lute: [0, 4, 7, 2, 4], ph: P(['4 3 2 - 4 | 5 4 3 - - | 2 1 0 - 2 | 1 - - - .', '7 6 5 - 7 | 6 5 4 - - | 3 2 1 2 1 | 0 - - - .']), bass: [0, 3, 6, 0] },
  madera: { f: 147, m: 'dorico', r: 5, n: 6, drum: 'X.xX.x', lute: [0, -9, 4, 7, -9, 4], ph: P(['0 - 1 2 - 3 | 4 - 4 3 - 2 | 3 - 3 2 - 1 | 2 - - 1 - -', '4 - 5 6 - 5 | 4 - 3 2 - - | 3 2 1 2 1 -1 | 0 - - 0 - .']), bass: [0, 0, 6, 0] },
  morado: { f: 139, m: 'frigio', r: 2.6, n: 7, drum: '', dr: .8, lute: [0, 4, 7, 8, 7, 4, -9], ph: P(['4 - - 5 - 4 - | 3 - - 1 - - . | 2 - 3 1 - 0 - | 0 - - - - . .', '7 - - 8 - 7 5 | 4 - - - - - . | 5 - 4 3 - 1 - | 0 - - - - . .']), bass: [0, 1, 5, 0] },
  osario: { f: 110, m: 'eolico', r: 2.5, n: 6, drum: 'X.....', dr: .8, bell: 1, lute: [0, -9, 4, 7, -9, 4], ph: P(['0 - - 0 - 1 | 2 - 1 2 - - | 3 - 2 1 - -1 | 0 - - - - .', '4 - - 4 - 3 | 5 - 4 2 - - | 1 - 2 0 - -1 | 0 - - - - .', '7 - - 6 - 5 | 4 - - 2 - - | 3 - 1 2 - 1 | 0 - - - - .']), bass: [0, 5, 3, 0] },
  pantano: { f: 139, m: 'mixo', r: 4.1, n: 5, drum: 'X..x.', lute: [0, 4, -9, 6, 4], ph: P(['0 2 4 3 2 | 3 - 1 - . | 0 2 4 6 5 | 4 - - - .', '7 6 4 5 3 | 4 2 3 1 - | 2 0 1 -1 - | 0 - - - .']), bass: [0, 6, 0, 3] },
  fragua: { f: 123, m: 'dorico', r: 5.6, n: 4, drum: 'X.Xx', anvil: 1, dr: .6, lute: [0, 4, 0, 7], ph: P(['0 - 0 1 | 2 - 1 2 | 3 2 1 2 | 0 - - .', '4 - 4 5 | 6 - 5 4 | 3 4 3 1 | 2 - - .', '7 6 4 6 | 5 4 2 4 | 3 2 1 -1 | 0 - - .']), bass: [0, 2, 3, 0] },
  vacio: { f: 165, m: 'frigio', r: 2, n: 6, drum: '', dr: 1, bell: 1, lute: [0, 7, 4, 11, 8, -9], ph: P(['7 - - - 8 - | 7 - - 5 - - | 4 - - - - - | . . . . . .', '4 - - 5 - 3 | 1 - - - - - | 0 - - - - - | . . . . . .']), bass: [0, 1, 0, 5] },
  jefe: { f: 147, m: 'frigio', r: 7.4, n: 6, drum: 'XxxXx.', dr: 1, war: 1, lute: [0, 0, 7, 0, 4, 0], ph: P(['0 - 1 0 - -1 | 0 - 2 1 - 0 | 3 - 2 1 2 1 | 0 - 0 0 - -', '4 - 5 4 - 3 | 4 - 6 5 - 4 | 5 4 3 4 3 1 | 2 - 2 2 - -', '7 - 7 8 - 7 | 5 - 7 4 - 5 | 3 4 3 1 2 1 | 0 - 0 0 - -']), bass: [0, 1, 5, 0] },
};
const strings = new Map();
/** Cuerda pulsada (Karplus-Strong): una muestra por nota, guardada para no recalcular. */
function lute(f, v, w, t = 1.8) {
  const k = Math.round(f * 2); let b = strings.get(k); if (!b || b.sampleRate !== ac.sampleRate) { const sr = ac.sampleRate, n = sr * t | 0, N = Math.max(2, Math.round(sr / f)); b = ac.createBuffer(1, n, sr); const d = b.getChannelData(0); let y = 0; for (let i = 0; i < N; i++) { y += ((Math.random() * 2 - 1) - y) * .55; d[i] = y; } const c = .5, g = Math.min(.9985, .9965 + f / 2e5); for (let i = N; i < n; i++) d[i] = (d[i - N] * c + d[i - N + 1] * (1 - c)) * g; for (let i = 0; i < n; i++) d[i] *= 1.7 * Math.min(1, (n - i) / 3000); if (strings.size > 90) strings.clear(); strings.set(k, b); }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = v; s.connect(g).connect(musG); s.start(now() + w);
}
/** Flauta dulce: fundamental limpia, soplo al atacar y vibrato que llega tarde. */
function flute(f, d, v, w) {
  const n = now() + w, g = ac.createGain(), vb = ac.createOscillator(), vg = ac.createGain(); vb.frequency.value = 5.2; vg.gain.setValueAtTime(0, n); vg.gain.linearRampToValueAtTime(d > .5 ? f * .009 : 0, n + Math.min(d, .7)); vb.connect(vg); vb.start(n); vb.stop(n + d + .1);
  g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + .045); g.gain.setValueAtTime(v * .85, n + Math.max(.05, d - .05)); g.gain.linearRampToValueAtTime(0, n + d + .05); g.connect(musG);
  for (const [k, a, ty] of [[1, 1, 'sine'], [2, .16, 'sine'], [3, .1, 'triangle']]) { const o = ac.createOscillator(), q = ac.createGain(); o.type = ty; o.frequency.setValueAtTime(f * k * .985, n); o.frequency.linearRampToValueAtTime(f * k, n + .05); vg.connect(o.frequency); q.gain.value = a; o.connect(q).connect(g); o.start(n); o.stop(n + d + .1); }
  O = musG; const p = PR; PR = 1; hiss(f * 2.5, 1.5, .09, v * .5, w); PR = p; O = null;
}
/** Zanfona: dos cuerdas en quinta frotadas por la rueda. */
function drone(f, d, v, w) {
  const n = now() + w, g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = f * 5; lp.Q.value = 1.4; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + d * .25); g.gain.setValueAtTime(v, n + d * .8); g.gain.linearRampToValueAtTime(0, n + d * 1.15); lp.connect(g).connect(musG);
  for (const [k, a] of [[1, .6], [1.004, .5], [1.5, .34], [2.003, .2]]) { const o = ac.createOscillator(), q = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f * k; q.gain.value = a; o.connect(q).connect(lp); o.start(n); o.stop(n + d * 1.2); }
}
function frame(hard, w, war) { const p = PR; PR = 1; O = musG; tone(hard ? 92 : 150, hard ? 52 : 110, hard ? .32 : .12, 'sine', hard ? 1.1 : .4, w, musG); hiss(hard ? 420 : 1500, .8, hard ? .07 : .04, hard ? .4 : .2, w); if (war && hard) tone(58, 40, .5, 'sine', .8, w, musG); PR = p; O = null; }
let song = null, bar = 0, pos = 0;
function music() {
  if (!store.opt.music) return; const T = TUNES[zone] || TUNES.azul; if (song !== T) { song = T; bar = pos = 0; next = Math.max(next, now() + .5); } if (next < now()) next = now() + .1;
  while (next < now() + .5) { beat(T, next - now()); next += 1 / T.r; }
}
// Forma: cada frase suena dos veces; una vuelta la canta la flauta, otra el laúd solo, con un compás de respiro.
const seqs = new Map();
function beat(T, w) {
  let S = seqs.get(T); if (!S) { S = T.ph.map(p => p.filter(q => q !== '|')); seqs.set(T, S); }
  const M = MODE[T.m], hz = (k, o = 1) => T.f * o * 2 ** ((M[((k % 7) + 7) % 7] + 12 * Math.floor(k / 7)) / 12), s = 1 / T.r, L = S[Math.floor(bar / 2) % S.length], turn = Math.floor(bar / (S.length * 2)) % 3, i = pos % T.n, b = Math.floor(pos / T.n) % 4, root = T.bass[b], rest = pos >= L.length;
  if (T.dr !== undefined ? pos % (T.n * 2) === 0 : pos === 0) drone(T.f / 2, (T.dr !== undefined ? T.n * 2 : L.length) * s, .1 + (T.dr || 0) * .12, w);
  if (i === 0) lute(hz(root, .5), .55, w);
  const k = T.lute[i]; if (i && k > -9) lute(hz(k >= 7 ? root + k : root + k), (.2 + Math.random() * .07) * (rest ? .7 : 1), w + Math.random() * .012);
  const d = T.drum[i % (T.drum.length || 1)]; if (d === 'X' || d === 'x') frame(d === 'X', w, T.war);
  if (T.anvil && i === 2 && b % 2) { O = musG; metal(1250, .5, .12, w); O = null; } if (T.bell && pos === 0) [1, 2.01, 2.76, 4.1].forEach((q, j) => tone(T.f * q, T.f * q * .998, 4.5 / (1 + j * .6), 'sine', .2 / (1 + j), w, musG));
  if (!rest && !isNaN(L[pos])) { let n = 1; while (L[pos + n] === '-') n++; const g = +L[pos]; if (turn !== 1 || T.war) { flute(hz(g, 2), n * s * .94, T.war ? .3 : .24, w); if (T.war) lute(hz(g), .5, w); } else { lute(hz(g, 2), .5, w); if (n > 2) lute(hz(g + 2, 2), .2, w + .05); } }
  if (++pos >= L.length + (bar % 2 ? T.n : 0)) { pos = 0; bar++; }
}
export const songs = Object.keys(TUNES);
/** Para medir las piezas fuera de línea. */
export function renderSong(z, secs) { const T = TUNES[z]; bar = pos = 0; for (let t = .05; t < secs; t += 1 / T.r) beat(T, t); }
