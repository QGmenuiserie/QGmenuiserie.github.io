// Poule Panic : progression permanente. Le format est versionné ; une vieille sauvegarde est convertie, jamais effacée.
const SAVE_V = 1, KEY = 'poulepanic.save', RUNKEY = 'poulepanic.run', BOOSTKEY = 'poulepanic.boost', OPTKEY = 'poulepanic.opt';
const blankSave = () => ({ v: SAVE_V, at: 0, kills: 0, runs: 0, wins: {}, wk: {}, pieces: {}, own: ['rousse', 'colonel'], maps: ['ferme'], skin: {}, sel: 'rousse', map: 'ferme', seen: { w: {}, t: {}, r: {}, s: {} }, best: { time: 0, kills: 0, lvl: 0, wave: 0 }, grain: 0, spent: 0, up: {}, skins: [], dress: {}, cible: '', perm: [], top: {} });
function migrate(s) { // chaque future version ajoute ici une étape : if (s.v < 2) { ... s.v = 2; }
  if (!s || typeof s !== 'object') return blankSave();
  const b = blankSave(), o = { ...b, ...s, seen: { ...b.seen, ...s.seen }, best: { ...b.best, ...s.best } }; if (s.grain === undefined) o.grain = Math.floor((s.kills || 0) / BAL.grain.perKills); // avant la boutique : les éliminations passées rapportent des graines
  o.v = Math.max(SAVE_V, s.v || 1); return o;
}
// Fusion de deux sauvegardes (téléphone et nuage) : toute la progression est cumulative, on garde donc le maximum de chaque compteur.
function mergeSaves(a, b) {
  a = migrate(a); b = migrate(b); const n = a.at >= b.at ? a : b, mx = (x, y) => { const o = { ...x }; for (const k in y) o[k] = Math.max(o[k] || 0, y[k]); return o; }, un = (x, y) => [...new Set([...x, ...y])], pc = { ...a.pieces };
  const ups = { ...a.up }; for (const k in b.up) ups[k] = mx(ups[k] || {}, b.up[k]);
  for (const k in b.pieces) pc[k] = un(pc[k] || [], b.pieces[k]);
  return { ...n, kills: Math.max(a.kills, b.kills), runs: Math.max(a.runs, b.runs), wins: mx(a.wins, b.wins), wk: mx(a.wk, b.wk), pieces: pc, own: un(a.own, b.own), maps: un(a.maps, b.maps), seen: { w: mx(a.seen.w, b.seen.w), t: mx(a.seen.t, b.seen.t), r: mx(a.seen.r, b.seen.r), s: mx(a.seen.s, b.seen.s) }, best: mx(a.best, b.best), grain: Math.max(a.grain, b.grain), spent: Math.max(a.spent, b.spent), up: ups, skins: un(a.skins, b.skins), perm: un(a.perm, b.perm), top: bestTop(a.top, b.top) };
}
// Meilleure partie de chaque classement : { s: score, h: poule, k: éliminations, w: vague, t: secondes }. Listes : vagues, mobs, et vagues2, mobs2 à deux.
const bestTop = (a, b) => { const o = { ...a }; for (const l in b) if (!o[l] || b[l].s > o[l].s) o[l] = b[l]; return o; };
const topOf = P => { const d = P.co ? '2' : '', x = s => ({ s, h: P.hero, k: P.kills, w: P.wave || 0, t: Math.round(P.tot) }); return { ...(P.kills > 0 ? { ['mobs' + d]: x(P.kills) } : {}), ...(P.mode === 'vagues' && P.wave > 0 ? { ['vagues' + d]: x(P.wave) } : {}) }; };
const local = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };

/* ---------- règles de déblocage ---------- */
const Progress = {
  heroState(s, h) { // tueries avec l'arme associée + pièces de quête
    if (!h.quest) return { own: true, kills: 0, pieces: 3 };
    return { own: s.own.includes(h.id), kills: Math.min(BAL.unlock.killsWithWeapon, s.wk[h.w] || 0), pieces: (s.pieces[h.id] || []).length };
  },
  checkUnlocks(s) { const out = []; for (const h of HEROES) if (h.quest && !s.own.includes(h.id)) { const q = this.heroState(s, h); if (q.kills >= BAL.unlock.killsWithWeapon && q.pieces >= BAL.unlock.pieces) { s.own.push(h.id); out.push(h.id); } } return out; },
  prestige(s, id) { const w = s.wins[id] || 0; return BAL.prestigeWins.filter(n => w >= n).length; },
  // bilan d'une partie : renvoie ce qui vient d'être débloqué
  commit(s, P, win) {
    const before = this.prestige(s, P.hero), r = { heroes: [], maps: [], prestige: 0, wk: P.wk }, k = P.boost === 'gain' ? BAL.ads.boost : 1; s.runs++; r.grain = this.grains(P, win) * k; s.grain += r.grain; s.kills += P.kills; for (const w in P.wk) s.wk[w] = (s.wk[w] || 0) + P.wk[w] * k;
    if (win) s.wins[P.hero] = (s.wins[P.hero] || 0) + 1; r.prestige = this.prestige(s, P.hero) > before ? this.prestige(s, P.hero) : 0;
    const i = MAPS.findIndex(m => m.id === P.map), nx = MAPS[i + 1]; if (nx && P.bosses >= 2 && (!P.co || s.maps.includes(P.map)) && !s.maps.includes(nx.id)) { s.maps.push(nx.id); r.maps.push(nx.id); }
    s.best.time = Math.max(s.best.time, Math.round(P.tot)); s.best.kills = Math.max(s.best.kills, P.kills); s.best.lvl = Math.max(s.best.lvl, P.lvl); s.best.wave = Math.max(s.best.wave || 0, P.wave || 0); s.top = bestTop(s.top, topOf(P)); r.heroes = this.checkUnlocks(s); return r;
  },
  grains(P, win) { const G = BAL.grain; return Math.floor((Math.floor(P.kills / G.perKills) + P.bosses * G.boss + (win ? G.win : 0) + (P.wave || 0) * G.wave) * (1 + (P.perm?.includes('grenier') ? BAL.achat.perm.grenier.grain : 0))); },
  // poules encore verrouillées que cette partie a fait avancer, la plus proche d'abord
  towards(s, P) { return HEROES.filter(h => h.quest && !s.own.includes(h.id) && P.wk[h.w]).sort((a, b) => (s.wk[b.w] || 0) - (s.wk[a.w] || 0)); },
  canDouble(s, P) { return !P.doubled && P.boost !== 'gain' && (this.grains(P) > 0 || this.towards(s, P).some(h => (s.wk[h.w] || 0) < BAL.unlock.killsWithWeapon)); },
  // pub de fin de partie : les éliminations comptent double pour débloquer les poules (pas dans les statistiques) et les graines sont doublées
  double(s, P, win) { if (!this.canDouble(s, P)) return []; P.doubled = 1; s.grain += this.grains(P, win) * (BAL.ads.kills - 1); for (const w in P.wk) s.wk[w] = (s.wk[w] || 0) + P.wk[w] * (BAL.ads.kills - 1); return this.checkUnlocks(s); }
};

/* ---------- boutique : les coffres s'achètent en graines, gagnées en jouant ---------- */
const pickOne = (l, rnd) => l[Math.min(l.length - 1, rnd() * l.length | 0)];
const draw = (odds, rnd) => { let t = rnd(); for (const [k, p] of odds) if ((t -= p) < 0) return k; return odds[odds.length - 1][0]; }; // odds : [[quoi, probabilité], ...], total 1
const Shop = {
  purse: s => s.grain - s.spent,
  ups: (s, id) => s.up[id] || {},
  open(s, id) { return Object.keys(BAL.shop.up).filter(k => (this.ups(s, id)[k] || 0) < BAL.shop.max); }, // statistiques encore améliorables
  hens(s) { return s.own.filter(id => this.open(s, id).length); },
  left(s) { return Object.keys(SKINS).filter(k => !s.skins.includes(k)); },
  odds(s) { const w = BAL.shop.skinOdds, r = [...new Set(this.left(s).map(k => SKINS[k].r))].sort(), t = r.reduce((a, i) => a + w[i], 0); return r.map(i => [i, w[i] / t]); }, // chances réelles, sans doublon possible
  can(s, kind, id) { return this.purse(s) >= BAL.shop[kind] && (kind === 'hasard' ? this.hens(s).length > 0 : kind === 'choisie' ? s.own.includes(id) && this.open(s, id).length > 0 : this.left(s).length > 0); },
  newSkin(s, rnd) { const q = draw(this.odds(s), rnd), k = pickOne(this.left(s).filter(k => SKINS[k].r === q), rnd); s.skins.push(k); return k; },
  buy(s, kind, id, rnd = Math.random) {
    if (!this.can(s, kind, id)) return null; const pick = l => pickOne(l, rnd); s.spent += BAL.shop[kind];
    if (kind === 'skin') return { skin: this.newSkin(s, rnd) };
    const h = kind === 'hasard' ? pick(this.hens(s)) : id, k = pick(this.open(s, h)); (s.up[h] ||= {})[k] = (s.up[h][k] || 0) + 1; return { hen: h, stat: k, lvl: s.up[h][k] };
  }
};

/* ---------- achats définitifs, en argent réel, sans hasard. Le paiement est dans js/pay.js ---------- */
const Achat = {
  // un produit Google Play par personnage à débloquer et par boost ; tout nouveau personnage y entre d'office
  all: () => [...Object.entries(BAL.achat.packs).map(([id, q]) => ({ id, pack: [...q.persos.map(hen => ({ id: 'perso_' + hen, hen })), ...q.boosts.map(perm => ({ id: 'boost_' + perm, perm }))] })), ...Object.keys(PERMS).map(k => ({ id: 'boost_' + k, perm: k })), ...HEROES.filter(h => h.quest).map(h => ({ id: 'perso_' + h.id, hen: h.id }))],
  missing: (s, p) => p.pack.filter(q => !Achat.has(s, q)),
  has: (s, p) => p.pack ? !Achat.missing(s, p).length : p.perm ? s.perm.includes(p.perm) : s.own.includes(p.hen),
  // achats payés transmis par la boutique du téléphone, y compris les anciens après une réinstallation. Renvoie ce qui est nouveau.
  deliver(s, list) { const all = this.all(), got = []; for (const { id } of list) { const p = all.find(p => p.id === id); if (!p || this.has(s, p)) continue; for (const q of p.pack ? this.missing(s, p) : [p]) (q.perm ? s.perm : s.own).push(q.perm || q.hen); got.push(p); } return got; },
  // pack face aux achats à l'unité, avec les vrais prix (montants en millionièmes) : total de ce qui manque au joueur, ou null si un prix est inconnu
  compare(s, p, value) { const a = value(p.id), l = this.missing(s, p).map(q => value(q.id)); return a && l.length && l.every(v => v && v.c === a.c) ? { n: l.length, pack: a.m, unit: l.reduce((t, v) => t + v.m, 0), c: a.c } : null; }
};

/* ---------- stockage : téléphone tout de suite, puis le nuage (artefact Claude, ou compte Google : js/compte.js) ---------- */
const Store = {
  save: null, doc: null, ready: false, timer: 0, onCloud: null,
  load() { this.save = migrate(local.get(KEY, null)); return this.save; },
  write() { this.save.at = Date.now(); local.set(KEY, this.save); clearTimeout(this.timer); this.timer = 0; if (this.doc && this.ready) this.timer = setTimeout(() => this.push(), this.doc.delay || 1500); },
  absorb(o) { Object.assign(this.save, mergeSaves(this.save, o)); local.set(KEY, this.save); },
  async push() { this.timer = 0; const d = this.doc; if (!d) return; if (this.busy) { this.again = true; return; } this.busy = true; try { await d.set(); } catch { } this.busy = false; if (this.again) { this.again = false; await this.push(); } },
  async flush() { if (this.timer) { clearTimeout(this.timer); await this.push(); } }, // envoie tout de suite ce qui attendait
  // doc : { get(): sauvegarde, null si aucune, undefined si on ne sait pas, set(): envoie this.save, delay }
  async attach(doc) { this.doc = doc; this.ready = false; const o = await doc.get(); if (o === undefined || this.doc !== doc) return; if (o) this.absorb(o); this.ready = true; this.write(); this.onCloud?.(); },
  detach() { this.doc = null; this.ready = false; clearTimeout(this.timer); this.timer = 0; },
  async cloud() {
    try {
      const c = window.claude; if (!c?.use) return; const [db, user] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return;
      const ref = db.doc(`data/users/${id}/save`);
      await this.attach({ get: async () => { const s = await ref.get(); return s.exists ? JSON.parse(s.data().json) : s.metadata?.fromCache ? undefined : null; }, set: () => ref.set({ json: JSON.stringify(this.save), at: this.save.at }) });
    } catch { }
  }
};
if (typeof module !== 'undefined') module.exports = { Store, topOf, bestTop, Achat, Shop, blankSave, migrate, mergeSaves, Progress, SAVE_V };
