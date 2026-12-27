// Poule Panic : TOUS les réglages d'équilibrage. Rien d'autre dans le code ne fixe la difficulté.
// Après un changement : node tools/simulate.js 1000
const BAL = {
  version: '0.12.0',
  targetWinRate: 0.20,

  // Étages : durée totale et moment d'arrivée du boss, en secondes.
  // Après le boss, il faut trouver le portail avant la fin du temps, sinon la partie est perdue.
  // hp, d : PV et dégâts des ennemis et du boss de l'étage. Des coups moins forts au début pour laisser apprendre, plus de PV à la fin pour demander une vraie combinaison.
  floors: [{ time: 360, boss: 180, hp: 0.9, d: 0.65 }, { time: 360, boss: 180, hp: 1.05, d: 0.72 }, { time: 330, boss: 180, hp: 1.35, d: 0.95 }],
  // Force des ennemis par carte : les cartes s'ouvrent dans l'ordre, donc de la plus douce à la plus dure
  maps: { ferme: 0.94, foret: 1.42, desert: 1, glace: 0.98, marais: 1, cuisine: 1.03, lune: 1.2 },

  hero: { hp: 100, speed: 6.4, jump: 10.4, gravity: 26, invuln: 0.55, pickup: 3.2, critMult: 1.8, critBase: 0.03 },
  // Plafonds : 1 % d'armure = 1 % de dégâts en moins, et jamais plus de la moitié
  caps: { armor: 0.5, dodge: 0.6 },
  slots: { weapons: 4, tomes: 4 },

  rarity: {
    power: [1, 1.35, 1.8, 2.4, 3.4],            // puissance selon la rareté
    weight: [60, 24, 8.5, 2.3, 0.45],           // poids de tirage, chance = 0
    luckExp: [0, 1, 1.5, 1.9, 2.2],             // effet de la chance sur chaque rareté
    luckGain: 1.1, shrineBonus: 0.45
  },

  // rerolls : relances gratuites par partie ; ensuite chacune coûte de l'or, de plus en plus cher
  xp: { need: l => 3 + Math.floor(l * 1.9 + l ** 1.75 * 0.5), skipGold: 8, rerolls: 2, paid: { base: 25, growth: 1.2 } },
  relicShow: 3,   // rareté à partir de laquelle une relique trouvée ouvre une fenêtre ; en dessous, une simple annonce
  seek: 5,       // une arme recherchée depuis le menu a autant de fois plus de chances d'être proposée
  // « Difficulté » (tome du Renard, reliques) : ce que chaque point ajoute aux ennemis, et ce qu'il rapporte
  curse: { foe: 0.6, rate: 0.9, xp: 0.5, gold: 0.7, luck: 0.4 },

  // Intérêt de chaque statistique, pour le conseil affiché aux débutants (et le joueur expérimenté simulé)
  advice: { stats: { qty: 9, dmg: 9, cd: 8.5, size: 6, crit: 6, critd: 4, armor: 5.5, hp: 4.5, regen: 5, shield: 4.5, steal: 5, xp: 6, luck: 4.5, spd: 4.5, dodge: 5, dur: 3, pspd: 2.5, kb: 2, mag: 3, gold: 2.5, thorn: 2, jump: 1.5, curse: 3.5 }, up: 9, first: 11, fourth: 8, syn: 1.7, again: 1.15 },

  // Synergies : arme + tome compatibles, tous deux au niveau demandé
  synergy: { weaponLvl: 5, tomeLvl: 3, dmg: 0.6, size: 0.2, extra: 1 },

  enemy: {
    slots: [ // rôle dans la carte : de base, costaud, volant rapide, colosse, tireur
      { hp: 11, v: 2.9, d: 7, r: 0.55, from: 0, xp: 1 },
      { hp: 25, v: 2.3, d: 10, r: 0.68, from: 0.9, xp: 2 },
      { hp: 14, v: 4.4, d: 7, r: 0.5, from: 2, xp: 1, fly: 1.1 },
      { hp: 62, v: 2.1, d: 15, r: 0.88, from: 3.4, xp: 4 },
      { hp: 34, v: 1.9, d: 9, r: 0.68, from: 4.5, xp: 2, shoot: 1 }
    ],
    mob: { hp: 1.12, d: 1.12 },   // ennemis normaux seulement : ni les élites, ni les boss
    hpScale: m => 1 + m * 0.34 + m * m * 0.06 + (m > 9 ? (m - 9) ** 2 * 1.6 : 0),  // m = minutes de jeu ; la pente finale oblige à avoir une vraie combinaison
    dmgScale: m => 1 + m * 0.055 + (m > 10 ? (m - 10) * 0.12 : 0),
    speedScale: m => 1 + Math.min(0.45, m * 0.025),
    rate: m => 1.6 + m * 0.36, cap: m => Math.min(210, 45 + m * 14),
    swarm: { at: [90, 150], dur: 18, rate: 3.2, cap: 240 },   // secondes écoulées dans l'étage
    afterBoss: 1.5,                                             // pression pendant la recherche du portail
    elite: { every: 50, hp: 13, d: 1.7, xp: 12 },
    difficulty: 1
  },

  boss: {
    hp: [2100, 9000, 130000], d: [19, 27, 42], v: [3.1, 3.2, 3.4],
    minionRate: 0.5, enrage: 0.4, enrageSpeed: 1.35, armorPerLvl: 0.012
  },

  portal: { sight: 24, sightCompass: 42, minDist: 44 },
  gold: { mob: 0.16, perMin: 0.13, chestBase: 16, chestGrowth: 1.27, shopBase: 22, shopPerRarity: 26, shopGrowth: 0.14, rich: 15, copyPerRarity: 30 },
  drops: { heal: 0.006, healValue: 20, magnet: 0.0015 },
  chests: { roof: 5, ground: 13 }, shrines: 5, shops: 2, ovens: 2, pots: 40,

  // Maître Dindon règle la difficulté : foe = PV et dégâts des ennemis et des boss, m = ce que ça change pour toi
  diffs: [
    { n: 'Tranquille', foe: 0.7, m: { xp: -0.05, gold: -0.2, luck: -0.1 } },
    { n: 'Normal', foe: 1, m: {} },
    { n: 'Corsé', foe: 1.3, m: { xp: 0.08, gold: 0.2, luck: 0.1 } },
    { n: 'Enfer', foe: 2, m: { xp: 0.15, gold: 0.4, luck: 0.2 } }
  ],
  firstDiff: 0,   // difficulté au départ tant que le joueur n'a jamais gagné ; ensuite Normal. Maître Dindon permet toujours d'en changer.
  // Décor solide : épaisseur de la poule et des ennemis (part de leur rayon), hauteur que le saut automatique tente de franchir
  solid: { hero: 0.35, foe: 0.6, hop: 1.9 },
  npcs: 1,  // de chaque sorte, par étage

  // Poussin en cage : à protéger, puis familier. La cage encaisse un nombre de coups, pas des dégâts : même tension à chaque étage.
  cage: { perFloor: 2, time: 20, hits: 16, every: 1.5, wave: 3, lure: 0.35 },
  pets: { max: 2, perLvl: 0.2, perUp: 0.6, kinds: {
    piou: { d: 30, cd: 0.65 }, flambi: { d: 40, cd: 1.9, r: 2.7 }, glagla: { d: 32, cd: 1.2, stun: 0.9 }, toubib: { d: 22, cd: 1.1, heal: 3, every: 5 }, magot: { d: 30, cd: 1, gold: 2, every: 6, reach: 9 }
  } },

  // Pubs avec récompense, chacune une fois par partie. Jamais de seconde chance quand le temps est écoulé.
  // boost : bonus du menu pour la prochaine partie (xp, or ou gain). Les bonus s'ajoutent, ils ne se multiplient pas.
  // Celui d'expérience s'arrête au bout de xpTime secondes, sinon la partie devient trop facile.
  ads: { boost: 2, xpTime: 180, again: { hp: 0.5, inv: 3, push: 9 }, drops: { time: 60, mult: 2 }, kills: 2, demo: 5 },

  // Graines gagnées à chaque partie, et boutique. Une amélioration = un cran sur une statistique d'une poule, très léger, avec un maximum.
  grain: { perKills: 40, boss: 15, win: 50, wave: 4 },
  shop: {
    hasard: 100, choisie: 160, skin: 400, max: 5,
    up: { dmg: 0.01, hp: 3, spd: 0.006, armor: 0.006, crit: 0.006 },
    skinOdds: [60, 0, 28, 10, 2]                                  // commun, (peu commun), rare, épique, légendaire
  },

  // Achats en argent réel (js/pay.js) : sans hasard, chaque personnage et chaque boost se choisit. Les prix se règlent dans la Play Console.
  // perm : boosts permanents, un seul exemplaire de chacun par joueur, valables pour tous ses personnages. Volontairement légers.
  // packs : contenu fixe, écrit dans la boutique. Un personnage ou un boost ajouté plus tard n'y entre pas, sauf si on l'écrit ici : il serait alors offert aux anciens acheteurs.
  achat: { packs: { pack_tout: { persos: ['minute', 'mamie', 'kung', 'mouillee', 'prof', 'roti', 'disco', 'poulpoule', 'baronne', 'capitaine', 'cosmo', 'phenix', 'jeancoq'], boosts: ['bec', 'plumage', 'pattes', 'duvet', 'oeil', 'grenier'] } }, perm: { bec: { dmg: 0.03 }, plumage: { hp: 5 }, pattes: { spd: 0.02 }, duvet: { armor: 0.02 }, oeil: { crit: 0.02 }, grenier: { grain: 0.2 } } },

  // Mode Vagues : pas de fin, pas de boss, pas de limite de temps
  waves: {
    rest: 15, first: 8, count: n => 16 + n * 7, rate: n => 3 + n * 0.45, cap: 200,
    foe: n => 1.09 ** Math.max(0, n - 6),                         // en plus, PV et dégâts des ennemis grimpent sans limite
    minutes: n => 0.3 + (n - 1) * 0.75,                           // force des ennemis : équivalent en minutes d'aventure
    elites: n => n % 5 ? Math.floor(n / 8) : 1 + Math.floor(n / 5), // une vague d'élite toutes les 5 vagues
    heal: 0.1, restock: 5, back: { chest: 4, shrine: 2, pot: 12, shop: 1, npc: 1, cage: 1 } // soin entre deux vagues ; toutes les 5 vagues, une partie des objets revient
  },

  // Partie à deux (code ami) : chacun son butin et son expérience, mêmes ennemis, même boss.
  // Quentin : « 2x plus d'ennemis et de boss ». rate : ennemis, élites et plafond ; bosses : boss par étage ; hp, boss : PV de chacun
  // xp, gold : part gardée par chacun, car le butin tombe pour les deux
  // patience : secondes d'attente avant de proposer de continuer seul, quand l'ami n'a toujours pas choisi
  // lost : secondes de silence avant de proposer de continuer seul
  coop: { rate: 2, cap: 280, bosses: 2, hp: 1.3, boss: 1.8, xp: 0.52, gold: 0.7, patience: 30, revive: { time: 4, r: 2.8, hp: 0.5 }, lost: 8 },

  // Progression permanente
  unlock: { killsWithWeapon: 10000, pieces: 3 },
  prestigeWins: [1, 3, 6, 10, 15],

  // Passifs des poules. Tous se déclenchent sur les coups, le temps ou l'état du héros,
  // jamais uniquement sur les éliminations : ils marchent donc aussi contre le boss final.
  passive: {
    rousse: { hits: 14, dmg: 26, r: 3 },
    minute: { every: 5, dmg: 42, r: 7, perHurt: 2 },
    colonel: { every: 5, step: 0.08, max: 0.4 },
    mamie: { every: 15, max: 2 },
    kung: { ratio: 0.45, crit: 0.08 },
    mouillee: { r: 5.5, cd: 0.3, spd: 0.2 },
    prof: { perMark: 0.05, max: 4, dur: 4 },
    roti: { chance: 0.3, ratio: 0.2, dur: 3 },
    disco: { cycle: 4, on: 2, dmg: 0.55 },
    poulpoule: { chance: 0.22 },
    baronne: { hits: 9, heal: 1 },
    cosmo: { jumps: 1, air: 0.25, land: 22, r: 3.6 },
    capitaine: { per: 15, max: 0.45, gold: 0.15 },
    phenix: { hp: 0.4, dmg: 0.25, boom: 90, r: 9 },
    jeancoq: { every: 7, dur: 4, vuln: 0.25, r: 8, dmg: 20 }
  }
};
if (typeof module !== 'undefined') module.exports = { BAL };
