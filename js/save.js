// Guardado local, ajustes y logros.
import { ACH } from './data.js';
const get = (k, d) => { try { return JSON.parse(localStorage.getItem('dunko.' + k)) ?? d; } catch { return d; } };
const set = (k, v) => { try { localStorage.setItem('dunko.' + k, JSON.stringify(v)); } catch { /* sin almacenamiento: la partida sigue en memoria */ } };

export const store = {
  game: get('game', null), avatar: get('avatar', null),
  opt: { q: matchMedia('(pointer: coarse)').matches ? 'media' : 'alta', vol: .7, music: .5, voz: true, sens: 1, shake: true, cam: 'hombro', ...get('opt', {}) },
  ach: get('ach', { got: {}, n: {} }), vs: get('vs', { wins: 0, kills: 0, games: 0 }),
  saveGame(g) { this.game = g; set('game', g); }, saveAvatar(a) { this.avatar = a; set('avatar', a); },
  saveOpt() { set('opt', this.opt); }, saveVs() { set('vs', this.vs); },
};
let onAch = () => {};
export const onAchievement = f => onAch = f;
export function award(id) {
  if (store.ach.got[id]) return; const a = ACH.find(a => a[0] === id); if (!a) return;
  store.ach.got[id] = Date.now(); set('ach', store.ach); onAch(a);
}
export function count(id, n = 1, abs = false) {
  const a = ACH.find(a => a[0] === id); store.ach.n[id] = Math.min(a[3], abs ? Math.max(n, store.ach.n[id] || 0) : (store.ach.n[id] || 0) + n);
  if (store.ach.n[id] >= a[3]) award(id); else set('ach', store.ach);
}
export const newGame = av => ({ v: 4, av, lvl: 1, xp: 0, camps: ['h0'], inv: ['oxidada'], gear: { arma: 'oxidada' }, tools: ['antorcha'], torch: false, hand: 'arma', flags: {}, runes: 0, pots: 2, maxPots: 5, at: 'h0', seen: [], kills: 0, time: 0, fire: false });
