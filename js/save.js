// Guardado local, ajustes y logros.
import { ACH } from './data.js';
const get = (k, d) => { try { return JSON.parse(localStorage.getItem('dunko.' + k)) ?? d; } catch { return d; } };
const set = (k, v) => { try { localStorage.setItem('dunko.' + k, JSON.stringify(v)); } catch { /* sin almacenamiento: la partida sigue en memoria */ } };

export const store = {
  slots: [0, 1, 2].map(i => get('g' + i, null)), slot: get('slot', 0), avatar: get('avatar', null),
  opt: { q: matchMedia('(pointer: coarse)').matches ? 'media' : 'alta', vol: .7, music: .5, voz: true, sens: 1, shake: true, cam: 'hombro', ...get('opt', {}) },
  ach: get('ach', { got: {}, n: {} }), vs: get('vs', { wins: 0, kills: 0, games: 0 }),
  get game() { return this.slots[this.slot] || null; },
  saveGame(g, i = this.slot) { g.ts = Date.now(); this.slots[i] = i === this.slot ? g : JSON.parse(JSON.stringify(g)); set('g' + i, g); },
  pick(i) { this.slot = i; set('slot', i); },
  /** Deja elegida la partida más reciente. */
  latest() { const L = [0, 1, 2].filter(i => this.slots[i]).sort((a, b) => (this.slots[b].ts || 0) - (this.slots[a].ts || 0)); if (L.length) this.pick(L[0]); },
  drop(i) { this.slots[i] = null; set('g' + i, null); if (i === this.slot) this.latest(); }, saveAvatar(a) { this.avatar = a; set('avatar', a); },
  saveOpt() { set('opt', this.opt); }, saveVs() { set('vs', this.vs); },
};
// La partida única de antes pasa a la primera ranura, una sola vez; la original se conserva.
{ const old = get('game', null); if (old && !get('ranuras', 0) && !store.slots[0]) { store.slots[0] = old; set('g0', old); } set('ranuras', 1); if (!store.game) store.latest(); }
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
