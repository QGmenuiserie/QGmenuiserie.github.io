// Poule Panic : explique un choix en chiffres (« tu as », « tu auras »). Aucun calcul de jeu ici : les valeurs viennent de G.preview, donc du moteur.
const Describe = (() => {
  const num = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('fr-FR', { maximumFractionDigits: d }).replace('-', '−'), pct = v => num(v * 100, Math.abs(v) < .02 && v ? 1 : 0) + ' %', plus = s => (s[0] === '−' ? s : '+' + s);
  const odds = l => { const Q = BAL.rarity, w = Q.weight.map((v, i) => v * (1 + l * Q.luckGain) ** Q.luckExp[i]); return w[4] / w.reduce((a, b) => a + b); };
  // valeur totale affichée au joueur : les bases du héros sont comprises
  const total = { hp: S => S.max, crit: S => S.crit + BAL.hero.critBase, critd: S => BAL.hero.critMult + S.critd, dodge: S => Math.min(BAL.caps.dodge, S.dodge), armor: S => Math.min(BAL.caps.armor, S.armor) }, val = (k, S) => (total[k] || (q => q[k]))(S);
  const show = (k, v) => k === 'critd' ? '×' + num(v, 2) : STATS[k][2] === '%' ? pct(v) : num(v, k === 'hp' ? 0 : 1);
  const label = k => STATS[k][0][0].toUpperCase() + STATS[k][0].slice(1), LAB = { qty: 'Projectiles en plus', regen: 'PV par seconde', hp: 'PV max' };
  // ce que la statistique change vraiment en jeu ; S = valeurs une fois l'objet pris
  const MEAN = {
    qty: S => `Toutes tes armes tirent ${Math.floor(S.qty)} projectile${S.qty >= 2 ? 's' : ''} en plus${S.qty % 1 ? ', le suivant est à moitié gagné' : ''}.`, dmg: () => 'Tous tes coups font plus mal.', cd: () => 'Toutes tes armes attaquent plus souvent.', size: () => 'Attaques, zones et explosions plus grandes.', crit: () => 'Chance qu’un coup frappe bien plus fort.', critd: () => 'Multiplie les dégâts de tes coups critiques.',
    pspd: () => 'Tes tirs filent plus vite et touchent mieux.', dur: () => 'Flaques, feux et tornades durent plus longtemps.', kb: () => 'Tes coups repoussent plus loin.', xp: () => 'Tu montes de niveau plus vite.', luck: S => `Objets rares plus fréquents. Légendaire : ${num(odds(S.luck) * 100, 2)} % par tirage.`, gold: () => 'Plus d’or sur les ennemis et dans les pots.', curse: () => 'Ennemis plus nombreux et plus forts. En échange : plus d’expérience, d’or et de chance.',
    armor: S => `Chaque coup te fait ${pct(Math.min(BAL.caps.armor, S.armor))} de dégâts en moins. Le maximum est ${pct(BAL.caps.armor)}.`, regen: S => `Tu récupères ${num(S.regen * 60, 0)} PV par minute.`, steal: S => `${num(S.steal * 50)} % de chances de rendre 1 PV à chaque coup.`, shield: S => `Une réserve de ${num(S.shield, 0)} points, en bleu, perdue avant tes PV. Elle revient après 5 secondes sans coup.`, hp: () => 'Le gain est aussi soigné tout de suite.', spd: () => 'Tu cours plus vite.', jump: () => 'Tu sautes plus haut.', mag: S => `Tu ramasses à ${num(BAL.hero.pickup * (1 + S.mag))} m.`, thorn: () => 'Dégâts rendus à qui te touche.', dodge: () => 'Chance d’éviter un coup (60 % au plus).'
  };
  // effets spéciaux des reliques : [libellé, valeur pour n exemplaires, à partir des calculs du moteur]
  const FX = {
    promo: ['Réduction des coffres', n => pct(Math.min(.6, .12 * n))], djump: ['Sauts en plus en l’air', n => num(n)], popcorn: ['Chance d’explosion', n => pct(.08 * n)], froid: ['Chance de geler', n => pct(.06 * n)], brule: ['Chance d’enflammer', n => pct(.1 * n)], poison: ['Chance d’empoisonner', n => pct(.08 * n)], salaire: ['Pièces toutes les 2 s', n => num(n)], pansement: ['PV rendus par niveau', n => num(15 * n)],
    canape: ['Dégâts à l’arrêt', n => plus(pct(n))], vol: ['Dégâts en l’air', n => plus(pct(.5 * n))], atterri: ['Dégâts de l’onde de choc', n => n ? num(14 * n) + ' + niveau' : '0'], couperet: ['Seuil d’exécution', n => pct(.15 * n)], chasse: ['Dégâts aux élites et boss', n => plus(pct(.35 * n))], frais: ['Dégâts aux ennemis intacts', n => plus(pct(.6 * n))], sangfroid: ['Dégâts sous 50 % de PV', n => plus(pct(.45 * n))], reroll: ['Relances en plus', n => num(2 * n)], sablier: ['Secondes par étage', n => plus(num(25 * n))],
    orbe: ['Chance de foudroyer', n => pct(.1 * n)], elan: ['Dégâts en courant, au plus', n => plus(pct(.5 * n))], coquille: ['Bouclier tous les 15 vaincus', n => num(3 * n)], muesli: ['PV max tous les 40 vaincus', n => plus(num(n))], riche: ['Bonus maximal de l’or', n => plus(pct(.6 * n))], faucheuse: ['Ennemis éliminés par seconde', n => num(n)], joker: ['Résurrections', n => num(n)], recette: ['Dégâts des synergies', n => plus(pct(BAL.synergy.dmg * (n ? 2 : 1)))], boussole: ['Repérage du portail', n => (n ? BAL.portal.sightCompass : BAL.portal.sight) + ' m'],
    pet: ['Ennemis repoussés jusqu’à', n => n ? '6 m' : '0 m'], meteo: ['Météorite tous les 25 vaincus', n => n ? 'oui' : 'non'], aimant: ['Aspiration toutes les 25 s', n => n ? 'oui' : 'non']
  };
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  // une ligne : l libellé, a avant, b après, g gain, bad si c'est un inconvénient
  function rows(o, pv) {
    if (!pv) return []; const { a, b } = pv, out = [];
    if (o.kind === 'wn' && b.w[o.id]) { const w = b.w[o.id]; return [{ l: 'Dégâts par coup', b: num(w.d, 0) }, { l: 'Attaques par seconde', b: num(w.rate) }, ...(w.q > 1 ? [{ l: 'Projectiles', b: num(w.q) }] : []), ...syn(a, b)]; }
    if (o.kind === 'wu' && a.w[o.id]) {
      const x = a.w[o.id], y = b.w[o.id], rel = (p, q) => plus(pct(q / p - 1)); if (!near(x.d, y.d)) out.push({ l: 'Dégâts par coup', a: num(x.d), b: num(y.d), g: rel(x.d, y.d) }); if (!near(x.rate, y.rate)) out.push({ l: 'Attaques par seconde', a: num(x.rate, 2), b: num(y.rate, 2), g: rel(x.rate, y.rate) });
      if (!near(x.size, y.size)) out.push({ l: 'Taille', a: pct(x.size), b: pct(y.size), g: rel(x.size, y.size) }); if (x.q !== y.q) out.push({ l: 'Projectiles', a: num(x.q), b: num(y.q), g: plus(num(y.q - x.q)) }); return out.concat(syn(a, b));
    }
    for (const k in STATS) { const x = val(k, a.S), y = val(k, b.S); if (near(x, y)) { if (!near(a.S[k], b.S[k])) out.push({ k, l: LAB[k] || label(k), b: show(k, y) + ', au maximum', bad: 1 }); continue; } const d = y - x; out.push({ k, l: LAB[k] || label(k), a: show(k, x), b: show(k, y), g: k === 'critd' ? plus(pct(d)) : plus(show(k, d)), bad: k === 'curse' ? d > 0 : d < 0 }); }
    if (o.kind === 'p' || o.kind === 'd') for (const [k, l] of [['vuln', 'Dégâts que tu subis'], ['foe', 'PV et dégâts ennemis']]) if (!near(a[k], b[k])) out.push({ l, a: pct(a[k]), b: pct(b[k]), g: plus(pct(b[k] - a[k])), bad: b[k] > a[k] });
    for (const f in FX) { const x = a.fx[f] || 0, y = b.fx[f] || 0; if (x !== y) { const A = FX[f][1](x), B = FX[f][1](y); if (A !== B) out.push({ l: FX[f][0], a: A, b: B, bad: y < x }); else out.push({ l: 'Effet déjà actif', b: 'ne se cumule pas', bad: 1 }); } }
    if (o.kind === 'p' || o.kind === 'd') out.sort((x, y) => !!x.bad - !!y.bad); return out.concat(syn(a, b));
  }
  const syn = (a, b) => Object.keys(b.syn).filter(w => !a.syn[w]).map(w => ({ l: `Synergie « ${WEAPONS[w].syn[1]} »`, b: 'activée !', s: 1 }));
  const mean = (o, pv) => o.kind === 't' || o.kind === 's' ? MEAN[o.id](pv ? pv.b.S : { max: 0, ...Object.fromEntries(Object.keys(STATS).map(k => [k, 0])) }) : '';
  const html = L => L.length ? `<div class="gain">${L.map(r => `<div class="${r.bad ? 'bad' : ''}${r.s ? ' syn' : ''}"><span>${r.l}</span><i>${r.a !== undefined ? `<s>${r.a}</s><q></q>` : ''}<b>${r.b}</b>${r.g ? `<u>${r.g}</u>` : ''}</i></div>`).join('')}</div>` : '';
  const sheetOf = S => Object.keys(STATS).filter(k => Math.abs(S[k]) > .001 || k === 'hp' || k === 'crit' || k === 'critd').map(k => ({ k, l: LAB[k] || label(k), v: show(k, val(k, S)), m: MEAN[k](S) }));
  return { rows, mean, html, sheetOf, FX, MEAN };
})();
if (typeof module !== 'undefined') module.exports = { Describe };
