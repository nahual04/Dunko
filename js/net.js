// Transporte del modo Versus. Dos vías con la misma interfaz:
//  - "sala de Claude" cuando el juego corre como artefacto (sin WebRTC)
//  - PeerJS/WebRTC en la PWA: el anfitrión reenvía los mensajes a todos
import { store } from './save.js';
const PRE = 'dunko-v1-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from({ length: 5 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('');
const inArtifact = () => typeof window.claude?.use === 'function';

async function viaRoom(code, host) {
  const room = await Promise.race([window.claude.use('room'), new Promise(r => setTimeout(() => r(null), 12000))]); if (!room) throw Error('Esta vista no puede conectar jugadores. Inicia sesión en Claude o juega contra rivales del laberinto.');
  const R = await room.join('dunko-' + code.toLowerCase()); let me = null; const N = { code, host, on: () => {}, onleave: () => {}, ids: new Set() };
  const seen = p => { if (p.sameTab) me = p.peer; };
  R.onPeers(c => { c.peers.forEach(seen); c.left.forEach(p => { if (N.ids.delete(p.peer)) N.onleave(p.peer); }); });
  R.on('d', m => { if (m.sameTab) { me = m.peer; return; } if (!m.data || typeof m.data !== 'object') return; if (m.data.to && m.data.to !== me) return; N.ids.add(m.peer); N.on(m.data, m.peer); });
  for (let i = 0; i < 50 && !me; i++) { R.peers().forEach(seen); await new Promise(r => setTimeout(r, 100)); }
  if (!me) throw Error('No se pudo entrar a la sala.');
  N.id = me; N.send = (m, to) => { R.emit('d', to ? { ...m, to } : m).catch(() => {}); }; N.leave = () => { R.leave().catch(() => {}); }; return N;
}
function loadPeer() { return window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = './vendor/peerjs.min.js'; s.onload = ok; s.onerror = () => no(Error('No se pudo cargar el módulo en línea.')); document.head.append(s); }); }
async function viaPeer(code, host) {
  await loadPeer(); let cfg = {}; try { cfg = JSON.parse(localStorage.getItem('dunko.peer')) || {}; } catch { /* servidor público por defecto */ }
  const N = { code, host, on: () => {}, onleave: () => {} }, conns = new Map();
  return new Promise((ok, no) => {
    const P = host ? new window.Peer(PRE + code, cfg) : new window.Peer(cfg), t = setTimeout(() => { P.destroy(); no(Error('El servidor de salas no responde. Revisa tu conexión.')); }, 15000); let done = false;
    P.on('error', e => { if (done) return; clearTimeout(t); P.destroy(); no(Error({ 'peer-unavailable': 'No existe una sala con ese código.', 'unavailable-id': 'Ese código ya está en uso, crea otra sala.', network: 'Sin conexión con el servidor de salas.' }[e.type] || 'No se pudo conectar (' + e.type + ').')); });
    const wire = c => {
      c.on('data', m => { if (!m || typeof m !== 'object') return; const from = host ? c.peer : m.from || c.peer; if (host) { if (m.to && m.to !== P.id) { conns.get(m.to)?.send({ ...m, from }); return; } if (!m.to) for (const [id, o] of conns) if (id !== c.peer) o.send({ ...m, from }); } N.on(m, from); });
      c.on('close', () => { conns.delete(c.peer); if (host) for (const o of conns.values()) o.send({ k: 'left', id: c.peer }); N.onleave(host ? c.peer : 'host'); });
    };
    N.leave = () => { for (const c of conns.values()) c.close(); P.destroy(); };
    N.send = (m, to) => { if (host) { if (to) conns.get(to)?.send(m); else for (const c of conns.values()) c.send(m); } else for (const c of conns.values()) c.send(to ? { ...m, to } : m); };
    const ready = () => { done = true; clearTimeout(t); ok(N); };
    P.on('open', id => { N.id = id; if (host) ready(); else { const c = P.connect(PRE + code, { reliable: true }); c.on('open', () => { conns.set(c.peer, c); wire(c); ready(); }); } });
    if (host) P.on('connection', c => c.on('open', () => { if (conns.size >= 7 || N.closed) { c.send({ k: 'full' }); setTimeout(() => c.close(), 400); return; } conns.set(c.peer, c); wire(c); }));
  });
}
export const connect = (code, host) => (inArtifact() ? viaRoom : viaPeer)(code, host);
