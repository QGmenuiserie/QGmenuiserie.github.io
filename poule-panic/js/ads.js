// Poule Panic : publicités avec récompense. Toujours facultatives, jamais imposées.
// Le jeu appelle Ads.show(place), qui répond true seulement si la pub a été vue jusqu'au bout.
// Dans l'application finale, il suffit de fournir window.PouleAds = { ready(place), show(place) } (show renvoie une promesse) :
// la régie (AdMob par exemple) remplace alors la pub de démonstration, sans rien changer au jeu.
// Emplacements : 'continuer' (à la mort), 'drops' (pendant la partie), 'progression' (fin de partie).
const Ads = (() => {
  const FAKE = [
    ['bread', '#ffb84a', 'Canard & Fils', 'Tout d’occasion. Même la garantie.'],
    ['egg', '#fff3d6', 'Œuf Premium+', 'Le même œuf, avec un abonnement.'],
    ['fist', '#ff6a4a', 'Salle de Bec', 'Première séance offerte. La sortie est payante.']
  ];
  let busy = false, turn = Math.floor(Math.random() * FAKE.length);
  const real = () => typeof window !== 'undefined' && window.PouleAds || null;
  function demo() {
    return new Promise(done => {
      const [ic, c, n, t] = FAKE[turn++ % FAKE.length], el = document.createElement('div'); let left = BAL.ads.demo; el.id = 'pub';
      el.innerHTML = `<p class="tag">Pub de démonstration</p><div class="pic" style="--r:${c}">${Icons.icon(ic, c, 120)}</div><h2>${n}</h2><p>${t}</p><div class="bar"><i></i><span></span></div><button class="btn alt">Fermer sans récompense</button>`;
      const bar = el.querySelector('i'), txt = el.querySelector('span'), b = el.querySelector('button'), close = ok => { clearInterval(id); el.remove(); done(ok); };
      const step = () => { txt.textContent = left > 0 ? `Récompense dans ${left} s` : 'Récompense gagnée !'; bar.style.width = (1 - left / BAL.ads.demo) * 100 + '%'; if (left <= 0) { clearInterval(id); b.textContent = 'Récupérer'; b.className = 'btn'; } };
      const id = setInterval(() => { if (!document.hidden) { left--; step(); } }, 1000); b.onclick = () => close(left <= 0); document.body.append(el); step();
    });
  }
  return {
    ready(place) { if (busy) return false; const r = real(); try { return r ? !!r.ready(place) : true; } catch { return false; } },
    async show(place) { if (busy) return false; busy = true; try { const r = real(); return (r ? await r.show(place) : await demo()) === true; } catch { return false; } finally { busy = false; } }
  };
})();
