// Poule Panic : achats en argent réel. Le jeu ne sait pas encaisser tout seul : l'application fournit window.PouleAchats, sinon rien n'est à vendre.
// PouleAchats = {
//   prix(id)      prix affiché par la boutique du téléphone, dans la monnaie du joueur, ou '' si le produit n'existe pas
//   acheter(id)   promesse : 'ok', 'attente' (paiement à valider plus tard), 'annule' ou 'erreur'
//   fini(jeton)   les coffres sont sauvegardés : l'achat peut être consommé, donc racheté
//   recu          fonction posée par le jeu, appelée avec [{ id, jeton }] pour chaque achat payé
//   pret()        facultatif : le jeu écoute, les achats en attente peuvent arriver
// }
// Le jeu n'ajoute jamais de coffre sur la réponse de acheter(), seulement sur recu().
const Pay = (() => {
  const real = () => typeof window !== 'undefined' && window.PouleAchats || null; let busy = false;
  return {
    on: () => !!real(),
    price(id) { try { return real()?.prix(id) || ''; } catch { return ''; } },
    async buy(id) { if (busy || !this.price(id)) return 'erreur'; busy = true; try { return await real().acheter(id); } catch { return 'erreur'; } finally { busy = false; } },
    done(token) { real()?.fini(token); },
    listen(got) { const r = real(); if (r) { r.recu = got; r.pret?.(); } }
  };
})();
