// Arranque y cambio de pantallas: splash → aldea → avatar / Versus → juego.
import { initGfx, draw, gfx } from './gfx.js';
import { cutU } from './geo.js';
import { Splash, Home, HEROES } from './scenes.js';
import { Intro } from './intro.js';
import { Game } from './game.js';
import { ui, $ } from './ui.js';
import { store, onAchievement, newGame, award } from './save.js';
import { initInput, inp, poll, take, clearInput, unlockPointer } from './input.js';
import { unlock, setZone, sfx } from './audio.js';
import { connect, newCode } from './net.js';
import { DEF_AVATAR } from './models.js';
import { CLASSES, HAIRSTYLES } from './data.js';

let mode = 'boot', splash = null, home = null, game = null, last = 0, installEvt = null, focus = 0, fT = 0, room = null;
const fade = document.createElement('div'); fade.id = 'fade'; document.body.append(fade);
const swap = async f => { fade.classList.add('on'); await new Promise(r => setTimeout(r, 360)); await f(); await new Promise(r => setTimeout(r, 60)); fade.classList.remove('on'); };
const lookAv = () => store.avatar || store.game?.av || { ...DEF_AVATAR };

function toHome() {
  $('#screen').innerHTML = ''; if (game) { game.dispose(); game = ui.game = null; } if (room) { room.leave(); room = null; } inp.on = false; unlockPointer(); ui.hudOn(false); splash = null; home ||= new Home(); home.mode = 'menu'; home.setHero(lookAv(), store.game?.gear || { arma: 'soldado', escudo: 'hierro' }); home.setFamily(store.game); mode = 'home'; setZone('aldea'); cutU.uCut.value = 0; showMenu();
}
const ios = /iP(hone|ad|od)/.test(navigator.userAgent) && !navigator.standalone && typeof window.claude?.use !== 'function';
function showMenu() { home.mode = 'menu'; ui.home({ install: installEvt ? async () => { installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = null; showMenu(); } : ios ? () => ui.read('Toca Compartir, primero,\ny luego "Agregar a inicio":\nDunko abre a cielo entero\ny sin red cumple su oficio.') : null }); }
function avatar(next, slot = store.slot) {
  const av = { ...DEF_AVATAR, ...lookAv() }, show = { arma: 'oxidada', escudo: 'tabla' }, change = () => home.setHero(av, show), leave = () => { home.setHero(lookAv(), store.game?.gear || show); next === 'rpg' ? showMenu() : versus(); };
  const choose = () => { home.mode = 'menu'; ui.heroes(av, { change, back: leave, done: edit }); }, edit = () => { home.mode = 'avatar'; home.turn = .25; change(); ui.avatar(av, { label: next === 'rpg' ? 'Entrar al laberinto' : 'Guardar', change, back: choose, done: () => { store.saveAvatar(av); award('avatar'); if (next === 'rpg') intro(av, () => { store.pick(slot); store.saveGame(newGame({ ...av })); play('rpg', { save: store.game }); }); else { change(); versus(); } } }); }; change(); choose();
}
let film = null;
/** Intro en verso. Se ve al empezar una aventura y se puede repetir desde la partida. */
function intro(av, done) {
  const from = mode, cut = cutU.uCut.value; mode = 'load'; inp.on = false; unlockPointer(); swap(() => {
    home ||= new Home(); const el = document.createElement('div'); el.className = 'cine'; if (from !== 'game') $('#screen').innerHTML = ''; document.body.append(el); document.body.classList.add('film'); cutU.uCut.value = 0;
    film = new Intro(av, home, el, () => { film.dispose(); film = null; el.remove(); document.body.classList.remove('film'); cutU.uCut.value = cut; mode = from; if (from === 'game') { setZone(game.zoneNow); clearInput(); game.paused = true; } last = performance.now(); done(); }); mode = 'film'; last = performance.now();
  });
}
let nBots = 3;
function versus() { home.mode = 'menu'; ui.versus({ n: nBots, back: showMenu, avatar: () => avatar('vs'), bots: n => { nBots = n; const p = [{ id: 'yo', av: lookAv() }, ...bots(n)]; play('vs', { seed: Math.random() * 1e9 | 0, players: p, me: 'yo' }); }, create: () => online(newCode(), true), join: c => online(c, false) }); }
const NAMES = ['Brasa', 'Tuerca', 'Mirlo', 'Zarza', 'Corvo', 'Yesca', 'Roble', 'Niebla', 'Garra', 'Lince', 'Sauce', 'Trueno'];
function bots(n) { const N = [...NAMES].sort(() => Math.random() - .5), R = k => Math.floor(Math.random() * k), C = Object.keys(CLASSES); return Array.from({ length: n }, (_, i) => ({ id: 'bot' + i, bot: true, av: { name: N[i], sex: R(2) ? 'h' : 'm', cls: C[R(5)], skin: R(5), hair: R(7), style: HAIRSTYLES[R(6)][0], beard: ['no', 'corta', 'larga'][R(3)], cloth: 1 + R(6), helm: R(3) > 0 } })); }

/* ---- salas en línea ---- */
const cleanAv = a => { a = a && typeof a === 'object' ? a : {}; const I = (v, m) => Number.isInteger(v) && v >= 0 && v < m ? v : 0; return { name: String(a.name || 'Viajero').slice(0, 14), sex: a.sex === 'm' ? 'm' : 'h', cls: CLASSES[a.cls] ? a.cls : 'caballero', skin: I(a.skin, 5), hair: I(a.hair, 7), style: HAIRSTYLES.some(h => h[0] === a.style) ? a.style : 'corto', beard: ['no', 'corta', 'larga'].includes(a.beard) ? a.beard : 'no', cloth: I(a.cloth, 7), helm: a.helm !== false }; };
async function online(code, host) {
  ui.vsBusy(true); let N; try { N = await connect(code, host); } catch (e) { ui.vsBusy(false); ui.vsErr(e.message || 'No responde el otro lado:\nprueba otra vez, con cuidado.'); return; } if (mode !== 'home') { N.leave(); return; }
  room = N; const av = lookAv(), L = { code, host, bots: 0, players: [{ id: N.id, av, host }] }; let seenHost = host, tick;
  const leave = () => { clearInterval(tick); N.on = N.onleave = () => {}; N.leave(); room = null; versus(); }, show = () => mode === 'home' && ui.lobby(L), sync = () => N.send({ k: 'lobby', l: L.players.map(p => ({ id: p.id, av: p.av, host: !!p.host })) }), go = m => { clearInterval(tick); room = null; play('vs', { ...m, me: N.id, net: N }); };
  L.leave = leave; L.start = () => { if (L.players.length + L.bots < 2) { ui.vsErr('En un duelo luchan dos:\nllama a alguien a viva voz.'); return; } const m = { seed: Math.random() * 1e9 | 0, players: [...L.players.map(p => ({ id: p.id, av: p.av })), ...bots(Math.min(L.bots, 8 - L.players.length))] }; N.closed = true; N.send({ k: 'go', ...m }); setTimeout(() => N.send({ k: 'go', ...m }), 500); go(m); };
  N.on = (m, from) => {
    if (host && m.k === 'hi') { const p = L.players.find(q => q.id === from); if (p) p.av = cleanAv(m.av); else if (L.players.length < 8) { L.players.push({ id: from, av: cleanAv(m.av) }); show(); sfx('item'); } sync(); }
    if (!host && m.k === 'lobby' && Array.isArray(m.l)) { seenHost = true; const l = m.l.slice(0, 8).map(p => ({ id: String(p.id), av: cleanAv(p.av), host: !!p.host })); if (JSON.stringify(l) !== JSON.stringify(L.players)) { L.players = l; show(); } }
    if (!host && m.k === 'go' && Array.isArray(m.players) && m.players.some(p => p.id === N.id)) go({ seed: Number(m.seed) | 0, players: m.players.slice(0, 8).map(p => ({ id: String(p.id), bot: !!p.bot, av: cleanAv(p.av) })) });
    if (!host && m.k === 'full') { leave(); ui.vsErr('Ya no cabe ni un acero:\nentró otro más ligero.'); }
  };
  N.onleave = id => { if (host) { L.players = L.players.filter(p => p.id !== id); show(); sync(); } else if (id === 'host' || L.players.find(p => p.host)?.id === id) { leave(); ui.vsErr('Quien abrió cerró la puerta:\nla sala quedó desierta.'); } };
  if (host) tick = setInterval(sync, 2000); else { const hi = () => N.send({ k: 'hi', av }); hi(); let n = 0; tick = setInterval(() => { hi(); if (!seenHost && ++n > 5) { leave(); ui.vsErr('Nadie responde en la sala:\nrevisa bien si es la mala.'); } }, 1500); } show();
}

function play(kind, o) { mode = 'load'; swap(() => { $('#screen').innerHTML = ''; ui.hudOn(true); game = ui.game = new Game(kind, ui, o); mode = 'game'; clearInput(); inp.on = true; cutU.uCut.value = 1; last = performance.now(); if (kind === 'vs') ui.banner('Versus', `${o.players.length} entran, uno queda:\nque la suerte lo conceda.`); else if (!o.save.time) { const g = game; setTimeout(() => game === g && ui.toast(inp.touch ? 'Con la izquierda caminas,\ncon la derecha fulminas;\ny lo que lleve letrero\nse acciona con el acero.' : 'Con el ratón miras, giras;\ncon un clic pegas y tiras;\ny lo que lleve letrero\nse acciona con el acero.\n(Controles: P)'), 2500); } }); }
ui.act = { home: () => swap(toHome), cont: i => { if (i !== undefined && i !== store.slot) { store.pick(i); store.saveAvatar({ ...store.game.av }); } play('rpg', { save: store.game }); }, menu: () => { home.setHero(lookAv(), store.game?.gear || { arma: 'soldado', escudo: 'hierro' }); home.setFamily(store.game); showMenu(); }, avatar, versus, intro, swap };

function frame(now) {
  requestAnimationFrame(frame); const dt = Math.max(.001, Math.min(.05, (now - last) / 1000 || .016)); last = now; poll(dt);
  if (mode === 'splash') { fT += dt; if (focus >= 0 && fT > 2.9) { fT = 0; focus = focus + 1 >= HEROES.length ? -1 : focus + 1; ui.splash(focus); } splash.update(dt, focus); shiftX += ((focus < 0 && gfx.w > gfx.h ? -.17 : 0) - shiftX) * Math.min(1, dt * 2.5); draw(splash.scene, splash.cam, { fov: 42, shift: [shiftX, 0] }); }
  else if (mode === 'home') { home.update(dt); const tall = gfx.h > gfx.w; draw(home.scene, home.cam, { fov: 40, shift: home.mode === 'avatar' ? (tall ? [0, .14] : [-.17, 0]) : [0, 0] }); }
  else if (mode === 'film' && film) { film.step(dt); if (film) draw(film.scene, film.cam, { fov: 40, shift: [0, gfx.h > gfx.w ? .12 : .07] }); }
  else if (mode === 'game' && game) {
    if (!ui.isOpen) { if (take('pause')) ui.open('pause'); else if (take('inv')) ui.open('inv'); else if (take('map')) ui.open('map'); }
    game.update(dt); if (game) { cutU.uCam.value.copy(game.cam.position); cutU.uTgt.value.copy(game.me.pos); if (ui.bag) { cutU.uCut.value = 0; ui.bag.step(dt); draw(ui.bag.scene, ui.bag.cam, { fov: 28, shift: ui.bag.shift }); cutU.uCut.value = 1; } else draw(game.scene, game.cam, { fov: 50 }); adapt(dt); }
  }
}
// Si el equipo no sostiene los cuadros, baja la calidad una vez por escalón.
let shiftX = 0; let slow = 0, warm = 0; function adapt(dt) { warm += dt; if (warm < 4 || document.hidden || window.__noAdapt) return; slow = dt > .036 ? slow + dt : Math.max(0, slow - dt * 1.5); if (slow > 3.5) { slow = 0; warm = 0; const n = { alta: 'media', media: 'baja' }[gfx.quality]; if (n) { store.opt.q = n; store.saveOpt(); import('./gfx.js').then(m => m.setQuality(n)); ui.toast(`Bajo el lujo del paisaje\npara aligerar el viaje.\n(Calidad ${n})`); } } }

addEventListener('keydown', e => { if (ui.isOpen && (e.code === 'Escape' || (ui.game && ['KeyI', 'KeyM', 'KeyP', 'Tab'].includes(e.code))) && ui.dismiss && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); ui.close(); } }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'game' && game && !game.vs) { game.persist(); if (!ui.isOpen && game.me.alive) ui.open('pause'); } });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (mode === 'home' && $('.home')) showMenu(); });
for (const t of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, unlock, { capture: true });
// Sonido de interfaz: cualquier botón hace clic; el ratón roza cartas y botones.
document.addEventListener('click', e => { if (e.target.closest?.('button') && !e.target.closest('#pad,.skip2')) sfx('ui', .8); });
document.addEventListener('pointerover', e => { const b = e.pointerType === 'mouse' && e.target.closest?.('.btn,.dk'); if (b && !b.contains(e.relatedTarget)) sfx('tick'); });
let dragX = null; $('#cv').addEventListener('pointerdown', e => { if (mode === 'home') dragX = e.clientX; }); addEventListener('pointermove', e => { if (dragX !== null && home) { home.turn += (e.clientX - dragX) * .012; dragX = e.clientX; } }); addEventListener('pointerup', () => { dragX = null; });

async function boot() {
  try { initGfx($('#cv'), store.opt.q); } catch { $('#boot span').textContent = 'Dunko necesita WebGL. Activa la aceleración gráfica o prueba otro navegador.'; return; }
  initInput($('#cv'), $('#pad')); ui.init(); onAchievement(a => ui.achieved(a)); await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]);
  const lead = () => { if (mode !== 'splash') return; if (focus >= 0) { focus = -1; fT = 0; ui.splash(-1); return; } mode = 'load'; sfx('ui'); swap(toHome); };
  splash = new Splash(); mode = 'splash'; focus = 0; const el = ui.splash(0); el.onclick = lead; el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') lead(); }; last = performance.now(); requestAnimationFrame(frame); $('#boot').classList.add('off'); setTimeout(() => $('#boot').remove(), 600);
}
window.__dunko = { get game() { return game; }, get mode() { return mode; }, get film() { return film; }, inp, store };
boot();
// Fuera de un artefacto registra el service worker para jugar sin conexión.
if ('serviceWorker' in navigator && typeof window.claude?.use !== 'function' && location.protocol.startsWith('http')) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
