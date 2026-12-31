// Entrada unificada: teclado + ratón, táctil y mando.
import { store } from './save.js';
export const inp = { mx: 0, mz: 0, lx: 0, ly: 0, hold: {}, edge: {}, zoom: 0, touch: matchMedia('(pointer: coarse)').matches, on: false };
const KEYS = { KeyJ: 'attack', KeyF: 'bow', KeyK: 'bow', KeyL: 'block', ShiftLeft: 'block', Space: 'roll', KeyE: 'use', KeyQ: 'potion', KeyR: 'skill', KeyT: 'arrow', KeyG: 'torch', KeyX: 'hand', KeyC: 'cam', KeyI: 'inv', Tab: 'inv', KeyM: 'map', Escape: 'pause', KeyP: 'pause' };
const down = new Set(); let canvas, stick = null, look = null;
const press = a => { if (!inp.hold[a]) inp.edge[a] = true; inp.hold[a] = true; }, rel = a => { inp.hold[a] = false; };
export function take(a) { const v = inp.edge[a]; inp.edge[a] = false; return v; }
export function clearInput() { down.clear(); inp.hold = {}; inp.edge = {}; inp.mx = inp.mz = inp.lx = inp.ly = inp.sx = inp.sz = 0; stick = look = null; document.getElementById('stick')?.classList.remove('on'); }
export const unlockPointer = () => { try { document.exitPointerLock?.(); } catch { /* sin bloqueo */ } };

export function initInput(cv, pad) {
  canvas = cv;
  addEventListener('keydown', e => { if (!inp.on || e.target.matches?.('input')) return; if (KEYS[e.code]) { e.preventDefault(); if (!e.repeat) press(KEYS[e.code]); } if (/^(Arrow|Key[WASD])/.test(e.code)) e.preventDefault(); down.add(e.code); });
  addEventListener('keyup', e => { down.delete(e.code); if (KEYS[e.code]) rel(KEYS[e.code]); });
  addEventListener('blur', clearInput);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('mousedown', e => {
    if (!inp.on || inp.touch) return;
    if (document.pointerLockElement !== cv) { try { const p = cv.requestPointerLock?.(); p?.catch?.(() => {}); } catch { /* se puede girar con flechas */ } }
    press(e.button === 2 ? 'block' : e.button === 1 ? 'bow' : 'attack');
  });
  addEventListener('mouseup', e => rel(e.button === 2 ? 'block' : e.button === 1 ? 'bow' : 'attack'));
  addEventListener('mousemove', e => { if (inp.on && !inp.touch && (document.pointerLockElement === cv || e.buttons)) { inp.lx += e.movementX * .0026 * store.opt.sens; inp.ly += e.movementY * .0022 * store.opt.sens; } });
  addEventListener('wheel', e => { if (inp.on) inp.zoom += Math.sign(e.deltaY); }, { passive: true });
  // táctil: mitad izquierda = palanca flotante, resto = cámara
  const base = pad.querySelector('#stick'), knob = base.firstElementChild;
  const start = e => {
    if (e.pointerType === 'mouse') return; if (!inp.touch) { inp.touch = true; document.body.classList.add('touch'); }
    if (!inp.on) return; e.preventDefault();
    if (e.clientX < innerWidth * .45 && !stick) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px'; base.classList.add('on'); }
    else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  cv.addEventListener('pointerdown', start);
  addEventListener('pointermove', e => {
    if (stick && e.pointerId === stick.id) { let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy), m = 52; if (d > m) { dx *= m / d; dy *= m / d; } inp.sx = dx / m; inp.sz = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; }
    if (look && e.pointerId === look.id) { inp.lx += (e.clientX - look.x) * .0062 * store.opt.sens; inp.ly += (e.clientY - look.y) * .0045 * store.opt.sens; look.x = e.clientX; look.y = e.clientY; }
  });
  const end = e => { if (stick && e.pointerId === stick.id) { stick = null; inp.sx = inp.sz = 0; knob.style.transform = ''; base.classList.remove('on'); } if (look && e.pointerId === look.id) look = null; };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  pad.querySelectorAll('[data-act]').forEach(b => {
    const a = b.dataset.act; let last = null;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch { /* */ } press(a); b.classList.add('dn'); last = e; });
    // arrastrar el botón de arco o escudo también gira la cámara para apuntar
    b.addEventListener('pointermove', e => { if (last && (a === 'bow' || a === 'block')) { inp.lx += (e.clientX - last.clientX) * .0055 * store.opt.sens; inp.ly += (e.clientY - last.clientY) * .003 * store.opt.sens; last = e; } });
    const up = () => { rel(a); b.classList.remove('dn'); last = null; }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', e => e.preventDefault());
  });
}
const PAD = { 0: 'roll', 1: 'use', 2: 'attack', 3: 'potion', 4: 'block', 5: 'attack', 6: 'block', 7: 'bow', 8: 'map', 9: 'pause', 10: 'torch', 11: 'hand', 12: 'cam', 13: 'arrow', 14: 'inv', 15: 'skill' }; let was = {};
export function poll(dt) {
  let x = 0, z = 0; const k = (...c) => c.some(q => down.has(q));
  if (k('KeyW')) z -= 1; if (k('KeyS')) z += 1; if (k('KeyA')) x -= 1; if (k('KeyD')) x += 1;
  if (k('ArrowLeft')) inp.lx -= dt * 2.4; if (k('ArrowRight')) inp.lx += dt * 2.4; if (k('ArrowUp')) inp.ly -= dt * 1.4; if (k('ArrowDown')) inp.ly += dt * 1.4;
  x += inp.sx || 0; z += inp.sz || 0;
  const g = navigator.getGamepads?.()?.find?.(p => p?.connected); if (g) { const dz = v => Math.abs(v) > .18 ? v : 0; x += dz(g.axes[0]); z += dz(g.axes[1]); inp.lx += dz(g.axes[2]) * dt * 2.8; inp.ly += dz(g.axes[3]) * dt * 1.7; for (const i in PAD) { const d = g.buttons[i]?.pressed; if (d && !was[i]) press(PAD[i]); if (!d && was[i]) rel(PAD[i]); was[i] = d; } }
  const d = Math.hypot(x, z); inp.mx = d > 1 ? x / d : x; inp.mz = d > 1 ? z / d : z;
}
