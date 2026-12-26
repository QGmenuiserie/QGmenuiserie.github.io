// Poule Panic : achats en argent réel. Le jeu ne sait pas encaisser tout seul : l'application fournit window.PouleAchats, sinon rien n'est à vendre.
// PouleAchats = {
//   prix(id)      prix affiché par la boutique du téléphone, dans la monnaie du joueur, ou '' si le produit n'existe pas
//   valeur(id)    le même prix en nombre : { m: millionièmes, c: 'EUR' }, ou null. Sert à comparer un pack aux achats à l'unité
//   acheter(id)   promesse : 'ok', 'attente' (paiement à valider plus tard), 'annule', 'deja' (déjà acheté) ou 'erreur'
//   fini(jeton)   l'achat est sauvegardé : il peut être confirmé à la boutique
//   pret(ids)     le jeu écoute et donne la liste des produits : les achats payés peuvent arriver
//   recu          fonction posée par le jeu, appelée avec [{ id, jeton }] : tous les achats payés, anciens compris
// }
// Le jeu ne débloque jamais rien sur la réponse de acheter(), seulement sur recu().
const Pay = (() => {
  const real = () => typeof window !== 'undefined' && window.PouleAchats || null; let busy = false;
  return {
    on: () => !!real(),
    price(id) { try { return real()?.prix(id) || ''; } catch { return ''; } },
    value(id) { try { return real()?.valeur(id) || null; } catch { return null; } },
    async buy(id) { if (busy || !this.price(id)) return 'erreur'; busy = true; try { return await real().acheter(id); } catch { return 'erreur'; } finally { busy = false; } },
    done(token) { real()?.fini(token); },
    listen(got, ids) { const r = real(); if (r) { r.recu = got; r.pret(ids); } }
  };
})();
