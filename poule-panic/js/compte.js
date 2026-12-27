// Poule Panic : compte Google facultatif, progression partagée entre appareils, et classement.
// Sans compte, le jeu marche comme avant. Firebase n'est chargé que si le joueur ouvre le classement ou s'il est déjà connecté.
const BOARDS = { vagues: 'Vagues', mobs: 'Ennemis tués' }; // chaque liste existe aussi « à deux » : vagues2, mobs2
const CPTKEY = 'poulepanic.compte', OWNKEY = 'poulepanic.proprio';
const Compte = (() => {
  const NOM = /^[A-Za-zÀ-ÖØ-öø-ÿŒœ0-9]+([ _.-][A-Za-zÀ-ÖØ-öø-ÿŒœ0-9]+)*$/, BAD = /put[ea]|salop(?!et)|encul|connar|n[ie]gr|nazi|hitler|p[eé]d[eé](?!r|s?t)|batard|bite(?!r)|fuck|bitch|cunt/i;
  const FRESH = 5 * 60e3, WRITE = 12e3, cache = {}; let B = null, wait = null, uid = null, me = null, busy = null, saving = null;
  const cfg = () => typeof window !== 'undefined' && window.POULE_COMPTE || (typeof COMPTE !== 'undefined' ? COMPTE : {});
  const keep = () => local.set(CPTKEY, me), all = () => Object.keys(BOARDS).flatMap(b => [b, b + '2']);
  const oops = e => Object.assign(new Error(String(e?.code || e?.message || e)), { texte: say(e) });
  function say(e) {
    const c = String(e?.code || e?.message || e); if (/popup-closed|cancelled|annule/.test(c)) return '';
    if (/popup-blocked/.test(c)) return 'Ton navigateur a bloqué la fenêtre de Google. Autorise-la, puis réessaie.';
    if (/network|unavailable|offline|fetch|liaison/i.test(c)) return 'Pas de connexion Internet. Vérifie ton réseau, puis réessaie.';
    if (/unsupported|operation-not-supported|disallowed/.test(c)) return 'Cette fenêtre ne permet pas la connexion. Ouvre le jeu dans Safari ou Chrome.';
    if (/user-mismatch/.test(c)) return 'Ce n’est pas le même compte Google.';
    if (/resource-exhausted/.test(c)) return 'Trop de joueurs aujourd’hui : le classement revient demain.';
    if (/indisponible/.test(c)) return 'Aucun compte Google utilisable sur ce téléphone.';
    return `La connexion n’a pas marché (${c.replace(/^.*\//, '').replace(/[^\w -]/g, '').slice(0, 40)}).`;
  }
  const C = {
    onChange: null,
    on: () => !!cfg().fire && !(typeof window !== 'undefined' && window.claude), // la page Claude a déjà sa propre sauvegarde, et bloque Google
    get uid() { return uid; }, get nom() { return me?.nom || ''; }, get known() { return !!local.get(CPTKEY, null); },
    // null si le pseudo convient, sinon la raison
    refuse(n) { return n.length < 3 ? 'Il faut au moins 3 caractères.' : n.length > 14 ? '14 caractères au maximum.' : !NOM.test(n) ? 'Lettres, chiffres, et un espace, point ou tiret entre deux mots.' : BAD.test(n) ? 'Choisis un pseudo plus poli.' : null; },
    clean: t => t.normalize('NFC').replace(/\s+/g, ' ').trim(),

    /* connexion */
    load() {
      return wait ||= (async () => {
        if (!window.PouleFire) await new Promise((yes, no) => { const s = document.createElement('script'); s.src = 'lib/firebase.min.js'; s.onload = yes; s.onerror = () => { s.remove(); no(new Error('liaison')); }; document.head.append(s); });
        const c = cfg(); B = window.PouleFire({ fire: c.fire, google: c.google, test: c.test, jeton: window.PouleGoogle?.jeton });
        await new Promise(yes => B.onUser(async id => { await enter(id); yes(); }));
      })().catch(e => { wait = null; throw oops(e); });
    },
    start() { if (C.on() && C.known) C.load().catch(() => { }); },
    async login() { try { await C.load(); await enter(await B.login()); } catch (e) { throw e.texte === undefined ? oops(e) : e; } },
    async logout() { await saving; await Store.flush(); Store.detach(); await B.logout(); window.PouleGoogle?.oublier?.(); },
    // efface tout chez Google, garde la progression de ce téléphone
    async remove() {
      try { await B.confirm(); const id = uid; Store.detach(); for (const l of all()) await B.del(`classements/${l}/scores/${id}`); await B.del('joueurs/' + id); await B.del('sauvegardes/' + id); await B.remove(); local.set(OWNKEY, null); window.PouleGoogle?.oublier?.(); for (const k in cache) delete cache[k]; }
      catch (e) { if (uid) link(uid).catch(() => { }); throw oops(e); }
    },
    async rename(n) { try { await B.set('joueurs/' + uid, { nom: n }); me.nom = n; me.sent = {}; keep(); for (const k in cache) delete cache[k]; } catch (e) { throw oops(e); } await C.flush(); },

    /* classement */
    // envoie les records pas encore envoyés ; rend la liste des classements améliorés
    flush() {
      return saving = Promise.resolve(saving).then(async () => {
        const out = []; if (!uid || !me?.nom) return out; const id = uid, top = Store.save.top;
        for (const l of all()) {
          const x = top[l]; if (!x || x.s <= (me.sent[l] || 0)) continue; const o = { nom: me.nom, s: x.s, h: x.h, k: x.k, w: x.w, t: Math.max(1, x.t) };
          try { await B.score(l, id, o); me.sent[l] = x.s; delete cache[l]; out.push(l); }
          catch (e) { if (/permission/.test(e?.code)) try { me.sent[l] = Math.max(x.s, (await B.get(`classements/${l}/scores/${id}`))?.s || 0); } catch { } else break; } // déjà mieux sur un autre appareil, ou refusé
          if (uid !== id) return out; keep();
        } return out;
      }).catch(() => []);
    },
    async top(l, n = 50) {
      const c = cache[l]; if (c && c.n >= n && Date.now() - c.t < FRESH) return c;
      try { await C.load(); await C.flush(); const rows = await B.top(l, n), mine = uid && rows.findIndex(r => r.id === uid); let my = null; if (uid) { if (mine >= 0) my = { ...rows[mine], rank: C.rankIn(rows, mine) }; else if (rows.length >= n) { const d = await B.get(`classements/${l}/scores/${uid}`); if (d) my = { ...d, rank: await B.rank(l, d.s) }; } } return cache[l] = { t: Date.now(), n, rows, my, more: rows.length >= n }; }
      catch (e) { throw e.texte === undefined ? oops(e) : e; }
    },
    rankIn: (rows, i) => rows.findIndex(r => r.s === rows[i].s) + 1, // même score, même place
    async rank(l) { try { return await B.rank(l, Store.save.top[l].s); } catch { return 0; } }
  };

  function enter(id) { if (id && id === uid) return busy; return busy = (async () => {
    uid = id; for (const k in cache) delete cache[k];
    if (!id) { Store.detach(); me = null; local.set(CPTKEY, null); C.onChange?.(); return; }
    const old = local.get(CPTKEY, null); me = old?.uid === id ? { sent: {}, nom: '', ...old } : { uid: id, nom: '', sent: {} }; keep();
    const swap = own(id); C.onChange?.(swap); try { await link(id); } catch { } C.onChange?.(swap);
  })(); }
  // Un téléphone prêté : la progression d'un compte ne doit pas passer dans un autre. Celle du compte d'avant est rangée, pas effacée.
  function own(id) {
    const was = local.get(OWNKEY, null); if (was === id) return false; local.set(OWNKEY, id); if (!was) return false; // progression jouée sans compte : elle rejoint ce compte
    for (const k of [KEY, RUNKEY, BOOSTKEY]) { local.set(`${k}.${was}`, k === KEY ? Store.save : local.get(k, null)); local.set(k, local.get(`${k}.${id}`, null)); local.set(`${k}.${id}`, null); }
    const n = migrate(local.get(KEY, null)); for (const k in Store.save) delete Store.save[k]; Object.assign(Store.save, n); local.set(KEY, Store.save); return true;
  }
  async function link(id) {
    const p = 'sauvegardes/' + id, get = async () => { const d = await B.get(p); return d && JSON.parse(d.json); };
    if (!me.nom) { const d = await B.get('joueurs/' + id); if (uid !== id) return; if (d) { me.nom = d.nom; keep(); } }
    // relit avant d'écrire : l'autre appareil a pu jouer entre-temps
    await Store.attach({ delay: WRITE, get, set: async () => { const o = await get(); if (uid !== id) return; if (o) Store.absorb(o); await B.set(p, { json: JSON.stringify(Store.save), at: Store.save.at }); } });
    await C.flush();
  }
  if (typeof document !== 'undefined') { // retour sur le jeu ou réseau revenu
    const back = () => { if (uid && !document.hidden && !Store.ready) link(uid).then(() => C.onChange?.(), () => { }); else if (!uid && !document.hidden) C.start(); };
    addEventListener('online', back); document.addEventListener('visibilitychange', () => document.hidden ? Store.flush() : back());
  }
  return C;
})();
if (typeof module !== 'undefined') module.exports = { Compte, BOARDS };
