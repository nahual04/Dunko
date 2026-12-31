// Sonido sintetizado con WebAudio: efectos cortos y ambiente por zona.
import { store } from './save.js';
let ac, master, sfxG, musG, noise, next = 0, zone = 'aldea', step = 0;
export function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  master = ac.createDynamicsCompressor(); master.connect(ac.destination);
  sfxG = ac.createGain(); musG = ac.createGain(); sfxG.connect(master);
  const d = ac.createDelay(1), f = ac.createGain(); d.delayTime.value = .38; f.gain.value = .38; musG.connect(master); musG.connect(d); d.connect(f); f.connect(d); f.connect(master);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = noise.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  volumes(); setInterval(music, 120);
}
export function volumes() { if (!ac) return; sfxG.gain.value = store.opt.vol * .55; musG.gain.value = store.opt.music * .22; }
export function setZone(z) { zone = z; }
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

function tone(f, f2, t, type = 'sine', v = .5, when = 0, out = sfxG, att = .005) {
  const n = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), n + t);
  g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(v, n + att); g.gain.exponentialRampToValueAtTime(.0001, n + t); o.connect(g).connect(out); o.start(n); o.stop(n + t + .02);
}
function hiss(f, q, t, v = .5, when = 0, type = 'bandpass', f2 = f) {
  const n = ac.currentTime + when, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, n); b.frequency.exponentialRampToValueAtTime(f2, n + t); b.Q.value = q;
  g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + t); s.connect(b).connect(g).connect(sfxG); s.start(n, Math.random()); s.stop(n + t + .02);
}
const FX = {
  swing: () => hiss(900, 1.2, .18, .35, 0, 'bandpass', 2600), hit: () => { hiss(1800, .8, .09, .6); tone(170, 60, .14, 'triangle', .7); }, crit: () => { FX.hit(); tone(900, 300, .2, 'square', .15); },
  hurt: () => { tone(220, 90, .22, 'sawtooth', .35); hiss(500, .7, .12, .4); }, block: () => { tone(620, 540, .22, 'square', .18); tone(1370, 1200, .3, 'triangle', .25); hiss(4000, 2, .05, .4); },
  bow: () => { tone(330, 120, .12, 'triangle', .5); hiss(2600, 1, .14, .3, .02); }, draw: () => hiss(420, 5, .25, .25, 0, 'bandpass', 900), roll: () => hiss(380, .8, .22, .45, 0, 'lowpass', 160),
  step: () => hiss(240, 1, .05, .12, 0, 'lowpass'), chest: () => { hiss(500, 3, .35, .3, 0, 'bandpass', 180); [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .35, 'triangle', .35, .22 + i * .09)); },
  item: () => [660, 990].forEach((f, i) => tone(f, f, .16, 'triangle', .35, i * .07)), crystal: () => [1047, 1568, 2093].forEach((f, i) => tone(f, f * .995, .7, 'sine', .3, i * .05)), wrong: () => [220, 165].forEach((f, i) => tone(f, f * .9, .3, 'square', .2, i * .14)),
  gate: () => { hiss(140, 1.5, .9, .9, 0, 'lowpass', 90); tone(80, 45, .8, 'sawtooth', .25); }, burn: () => { hiss(900, .6, .9, .5, 0, 'bandpass', 300); }, breakw: () => { hiss(260, .7, .6, 1, 0, 'lowpass', 80); tone(110, 35, .4, 'triangle', .8); },
  slam: () => { tone(120, 28, .5, 'sine', 1); hiss(180, .7, .4, .8, 0, 'lowpass', 60); }, roar: () => { tone(110, 55, .9, 'sawtooth', .4); tone(116, 50, .9, 'square', .2); hiss(300, 1, .8, .3); }, cast: () => tone(300, 900, .45, 'sine', .3),
  orb: () => tone(700, 380, .25, 'sine', .25), potion: () => [400, 520, 640].forEach((f, i) => tone(f, f * 1.3, .12, 'sine', .35, i * .09)), level: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, .4, 'triangle', .35, i * .1)),
  ach: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, .5, 'sine', .28, i * .08)), die: () => { tone(300, 40, .7, 'sawtooth', .3); hiss(400, .8, .5, .3); }, foe: () => { tone(240, 60, .3, 'square', .22); hiss(700, .7, .25, .35); },
  ui: () => tone(520, 640, .06, 'triangle', .22), rest: () => [262, 330, 392, 523].forEach((f, i) => tone(f, f, .9, 'sine', .25, i * .14)), hook: () => { hiss(1500, 3, .3, .3, 0, 'bandpass', 3500); tone(500, 1200, .25, 'triangle', .2); }, lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, f * .98, .5, 'triangle', .35, i * .2)),
};
export function sfx(n, vol = 1) { if (!ac || ac.state !== 'running' || !store.opt.vol || vol < .08) return; const o = sfxG.gain.value; try { FX[n]?.(); } catch { /* audio opcional */ } sfxG.gain.value = o; }

// Música generativa: arpegio lento con bajo; el modo depende de la zona.
const SC = { aldea: [196, [0, 2, 4, 7, 9, 12], 3.2], azul: [147, [0, 2, 3, 7, 8, 12], 2.4], piedra: [131, [0, 3, 5, 7, 10], 2], rojo: [139, [0, 1, 5, 7, 8, 12], 2.6], verde: [156, [0, 2, 3, 6, 7, 11], 2.6], madera: [123, [0, 3, 5, 6, 10, 12], 2.6], morado: [117, [0, 1, 4, 7, 8, 11], 2.6], jefe: [110, [0, 1, 3, 7, 8, 12], 7] };
function music() {
  if (!ac || ac.state !== 'running' || !store.opt.music) return; if (next < ac.currentTime) next = ac.currentTime + .1;
  while (next < ac.currentTime + .4) {
    const [b, s, r] = SC[zone] || SC.azul, w = next - ac.currentTime, n = (k, o = 1) => b * o * 2 ** (s[k % s.length] / 12);
    if (step % 8 === 0) { tone(b / 2, b / 2, 4.2, 'triangle', .5, w, musG, .5); tone(n(3, .5), n(3, .5), 4, 'sine', .3, w, musG, .8); }
    if (zone === 'jefe') { tone(step % 2 ? 60 : 85, 35, .16, 'sine', .9, w, musG); if (step % 4 === 2) tone(n(step % 5), n(step % 5) * .99, .3, 'sawtooth', .22, w, musG); }
    if (Math.random() < .62) { const k = Math.floor(Math.random() * s.length); tone(n(k, 2), n(k, 2), 1.5, 'triangle', .28, w, musG, .02); }
    step++; next += 1 / r;
  }
}
