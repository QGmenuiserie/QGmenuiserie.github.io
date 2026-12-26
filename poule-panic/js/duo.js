// Poule Panic : partie à deux avec un code ami. Ici, seulement ce qui passe d'un téléphone à l'autre ; les règles sont dans sim.js.
// Chaque téléphone envoie son état complet une douzaine de fois par seconde. Un envoi perdu n'est donc jamais grave :
// ce qui ne doit arriver qu'une fois (coups, attaques, choix) est numéroté, et répété tant que l'autre n'a pas confirmé.
const DUO = { beat: 80, quiet: 2.5, max: 3900, letters: 'ABCDEFGHJKLMNPQRSTUVWXYZ' };
const Pack = (() => { // nombres en texte court : 64 signes, sans guillemet ni accent
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', D = {}; [...A].forEach((c, i) => D[c] = i);
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, one = v => A[cl(Math.round(v), 0, 63)], two = v => { v = cl(Math.round(v), 0, 4095); return A[v >> 6] + A[v & 63]; }, r1 = (s, i) => D[s[i]] || 0, r2 = (s, i) => r1(s, i) * 64 + r1(s, i + 1);
  const pos = v => two((v + 80) / 160 * 4095), unpos = v => v / 4095 * 160 - 80, big = v => two(Math.log2(Math.max(0, v) + 1) * 150), unbig = v => 2 ** (v / 150) - 1; // échelle des PV : précis à 0,5 % près
  return {
    foes: l => l.map(e => two(e.id) + one(e.sl | (e.elite ? 8 : 0) | (e.stun > 0 ? 16 : 0)) + pos(e.x) + pos(e.z) + big(e.hp)).join(''),
    unfoes(s) { const o = []; for (let i = 0; i + 9 <= s.length; i += 9) { const k = r1(s, i + 2); o.push([r2(s, i), Math.min(4, k & 7), !!(k & 8), !!(k & 16), unpos(r2(s, i + 3)), unpos(r2(s, i + 5)), unbig(r2(s, i + 7))]); } return o; },
    hits: l => l.map(q => two(q.id) + big(q.d) + one(q.x + 32) + one(q.z + 32) + one(q.s * 16) + one(q.w | q.k << 1)).join(''),
    unhits(s) { const o = []; for (let i = 0; i + 8 <= s.length; i += 8) { const k = r1(s, i + 7); o.push({ id: r2(s, i), d: unbig(r2(s, i + 2)), x: r1(s, i + 4) - 32, z: r1(s, i + 5) - 32, s: r1(s, i + 6) / 16, w: k & 1, k: k >> 1 & 1 }); } return o; }
  };
})();
// host : ce téléphone crée la partie. look : [poule, plumage, skin]. on : go(réglages), peer(état), full(), version()
function createDuo({ host, look, link, on = {}, now = () => performance.now() / 1000 }) {
  const D = { host, look, G: null, peer: null, paused: false, code: '', gid: 0, closed: false }; let queue = [], qid = 0, got = 0, n = 0, last = 0, heard = -1e9, loaded = '', loadT = -9, beats = 0, from = null, flying = [];
  const post = (...m) => queue.push([++qid, ...m]), r1 = v => Math.round(v * 10) / 10;
  function world(G) { // l'état du monde vu par l'hôte
    const P = G.P, f = [], b = []; for (const e of G.foes) if (e.hp > 0) { if (e.boss) b.push([e.id, r1(e.x), r1(e.z), Math.ceil(e.hp), Math.ceil(e.max), e.st, e.go, Math.round(e.face * 100) / 100, e.rage ? 1 : 0]); else f.push(e); }
    const g = G.guard; return { t: [P.stage, P.seed, Math.round(P.el * 100) / 100, Math.round(P.tot * 100) / 100, P.diff, P.bossDead ? 1 : 0], w: [P.wave, r1(P.wt), P.wl], b, g: g ? [g.cage.id, r1(g.t), g.hp] : 0, f: Pack.foes(f) };
  }
  D.build = () => {
    const G = D.G, o = { v: BAL.version, r: host ? 'h' : 'g', n: ++n, k: got, a: D.look, z: D.paused ? 1 : 0, g: D.gid }; if (D.closed) o.x = 1;
    if (G && G.co) {
      const t = now(); if (t - loadT > .5) { loadT = t; const l = G.duo.mine(D.look), j = JSON.stringify(l); if (j !== loaded) { loaded = j; post('load', l); } } for (const m of G.co.out.splice(0)) post(...m);
      if (!host && G.co.hits.size && flying.reduce((a, q) => a + q[2].length, 0) < 1500) { const l = [...G.co.hits.values()]; G.co.hits.clear(); const m = post('hit', Pack.hits(l)), due = new Map(); for (const q of l) due.set(q.id, q.d); flying.push([qid, due, queue[m - 1][2]]); }
      o.p = G.duo.me(); if (host) o.h = world(G); if (G.state === 'over' && G.cause !== 'abandon') o.e = [G.win ? 1 : 0, G.cause];
    }
    let room = DUO.max - JSON.stringify(o).length - 12; const q = []; for (const m of queue) { room -= JSON.stringify(m).length + 3; if (room < 0) break; q.push(m); } if (q.length) o.q = q; return o;
  };
  const due = id => { let d = 0; for (const [, m] of flying) d += m.get(id) || 0; const h = D.G.co.hits.get(id); return h ? d + h.d : d; };
  D.recv = (o, who = 'ami') => {
    if (D.closed || !o || typeof o !== 'object') return; if (who !== from) { if (D.G && from !== null) return; from = who; got = last = 0; queue = []; flying = []; } if (!(o.n > last)) return;
    if (o.v !== BAL.version) return on.version?.(o.v); last = o.n; heard = now(); D.peer = { hero: HEROES.some(h => h.id === o.a?.[0]) ? o.a[0] : 'rousse', look: o.a, paused: !!o.z, gone: !!o.x };
    if (o.k) { queue = queue.filter(m => m[0] > o.k); flying = flying.filter(m => m[0] > o.k); }
    for (const [id, k, ...a] of o.q || []) { if (id <= got) continue; if (k === 'go') { if (!host) { got = id; D.gid = o.g; loaded = ''; on.go?.(a[0]); } continue; } got = id; const G = D.G; if (!G || !G.co || o.g !== D.gid) continue; if (k === 'hit') { if (host) G.duo.take(Pack.unhits(a[0])); } else G.duo.hear(k, ...a); }
    const G = D.G; if (G && G.co && o.g === D.gid) { if (o.p) G.duo.pos(o.p); if (!host && o.h && G.state !== 'over') G.duo.see(o.h, Pack.unfoes(o.h.f), due); if (o.e && G.state !== 'over') G.finish(!!o.e[0], String(o.e[1])); }
    on.peer?.(D.peer);
  };
  D.beat = () => { if (link && !link.dead && (D.G && !D.paused || ++beats % 3 === 0)) link.send(D.build()); };
  D.flush = () => link && link.send(D.build());
  D.silence = () => now() - heard;                              // secondes depuis le dernier signe de l'ami
  D.here = () => !!D.peer && !D.peer.gone && D.silence() < DUO.quiet;
  D.hold = () => !D.here() || D.peer.paused;                    // le jeu attend l'ami
  D.start = set => { D.gid++; loaded = ''; loadT = -9; queue = queue.filter(m => m[1] === 'go'); post('go', set); };
  D.attach = G => { D.G = G; flying = []; loadT = -9; };
  D.close = () => { if (D.closed) return; D.closed = true; if (D.timer) clearInterval(D.timer); try { link.send(D.build()); } catch { } setTimeout(() => link.close(), 400); };
  if (link) { link.recv = D.recv; link.full = () => on.full?.(); } return D;
}

/* ---------- liaisons ---------- */
const Lien = {
  code: (rnd = Math.random) => Array.from({ length: 4 }, () => DUO.letters[rnd() * DUO.letters.length | 0]).join(''),
  clean: s => [...String(s).toUpperCase()].filter(c => DUO.letters.includes(c)).slice(0, 4).join(''),
  // dans l'application, window.PouleLan relie les téléphones par le Wi-Fi ; sur la page, on passe par le salon de l'artefact
  async open(code, host) { return typeof window !== 'undefined' && window.PouleLan ? window.PouleLan.open(code, host) : this.salon(code, host); },
  async salon(code, host) {
    const root = window.claude?.use ? await Promise.race([window.claude.use('room'), new Promise(r => setTimeout(r, 12000, null))]) : null; if (!root) throw new Error('indisponible');
    const r = await root.join('pp-' + code.toLowerCase()), L = { dead: false, send(o) { if (!L.dead) r.presence({ s: { ...o, to: mate } }).catch(() => {}); }, close() { L.dead = true; r.leave().catch(() => {}); } }, mine = host ? 'h' : 'g'; let mate = '';
    r.onPeers(({ peers }) => {
      const me = peers.find(p => p.sameTab)?.peer; if (mate && !peers.some(p => p.peer === mate) && !L.busy?.()) mate = '';
      for (const p of peers) { const s = p.presence?.s; if (p.sameTab || !s || s.r === mine) continue; if (!mate) { if (s.to && s.to !== me) { L.full?.(); continue; } mate = p.peer; } if (p.peer === mate) L.recv?.(s, mate); }
    }, () => { L.dead = true; });
    return L;
  }
};
if (typeof module !== 'undefined') module.exports = { createDuo, Pack, Lien, DUO };
