// Poule Panic : contenu du jeu (textes et valeurs propres à chaque objet). Les réglages globaux sont dans balance.js.
const RAR = ['Commun', 'Peu commun', 'Rare', 'Épique', 'Légendaire'];
const RARC = ['#c9c2b2', '#6cc644', '#3aa0ff', '#c65cff', '#ffb400'];

// clé : [nom affiché, gain de base du tome, format, nom du tome, icône, couleur]
const STATS = {
  qty: ['projectiles', 0.5, '', 'Tome de la Couvée', 'plus', '#7fd4ff'],
  dmg: ['dégâts', 0.12, '%', 'Tome du Gros Bec', 'fist', '#ff6a4a'],
  cd: ['vitesse d’attaque', 0.10, '%', 'Tome du Picorage', 'clock', '#ffd23f'],
  size: ['taille des attaques', 0.11, '%', 'Tome du Format Familial', 'expand', '#b7e34a'],
  crit: ['chance de critique', 0.07, '%', 'Tome de l’Œil de Coq', 'target', '#ff7ab8'],
  critd: ['dégâts critiques', 0.20, '%', 'Tome de l’Ergot', 'skull', '#e8e4da'],
  pspd: ['vitesse des projectiles', 0.15, '%', 'Tome du Vent Arrière', 'dash', '#8fe3c0'],
  dur: ['durée des effets', 0.14, '%', 'Tome du Sablier à Œufs', 'hour', '#d9a066'],
  kb: ['recul infligé', 0.22, '%', 'Tome du Coup d’Aile', 'push', '#c9a0ff'],
  xp: ['expérience', 0.10, '%', 'Tome du Grain de Sagesse', 'star', '#4fc3ff'],
  luck: ['chance', 0.10, '%', 'Tome du Trèfle', 'clover', '#5fe07a'],
  gold: ['or', 0.16, '%', 'Tome des Œufs d’Or', 'coin', '#ffc02f'],
  curse: ['difficulté', 0.10, '%', 'Tome du Renard', 'eye', '#ff8a3a'],
  armor: ['armure', 0.09, '%', 'Tome de la Coquille', 'shield', '#a8b4c8'],
  regen: ['PV par seconde', 0.45, '', 'Tome du Bouillon', 'heart', '#ff7a8c'],
  steal: ['vol de vie', 0.05, '%', 'Tome du Coq Vampire', 'fang', '#ff3b4c'],
  shield: ['bouclier', 12, '', 'Tome du Double Jaune', 'orb', '#8fd8f0'],
  hp: ['PV max', 16, '', 'Tome de la Poule Dodue', 'heart', '#ff5a6c'],
  spd: ['vitesse de course', 0.07, '%', 'Tome de la Poule sans Tête', 'boot', '#ff9a4a'],
  jump: ['hauteur de saut', 0.09, '%', 'Tome du Perchoir', 'spring', '#9be03a'],
  mag: ['rayon de ramassage', 0.25, '%', 'Tome du Gésier Aimanté', 'magnet', '#e85a5a'],
  thorn: ['épines', 18, '', 'Tome du Porc-Épic', 'thorn', '#7ed957'],
  dodge: ['esquive', 0.05, '%', 'Tome de la Fuite', 'ghost', '#dfe8ff']
};

// k = comportement dans le moteur ; syn = [tome compatible, nom de la synergie]
const WEAPONS = {
  oeuf: { n: 'Lance-œufs', ic: 'egg', c: '#fff3d6', k: 'proj', d: 11, cd: 0.62, sp: 22, pi: 1, sh: 'ball', r: 0.45, t: 'Tire des œufs frais sur l’ennemi le plus proche.', syn: ['qty', 'Omelette générale'] },
  vapeur: { n: 'Soupape à vapeur', ic: 'wave', c: '#d8f0f4', k: 'nova', d: 18, cd: 1.75, r: 5, kb: 2, t: 'Un jet de vapeur brûle tout autour de toi.', syn: ['size', 'Cuisson sous pression'] },
  sabre: { n: 'Sabre de parade', ic: 'sword', c: '#7fd4ff', k: 'swing', d: 25, cd: 0.95, r: 3.7, arc: 2.3, t: 'Balaie devant toi, avec les honneurs.', syn: ['armor', 'Garde républicaine'] },
  aiguilles: { n: 'Aiguilles à tricoter', ic: 'arrow', c: '#ff9ac8', k: 'proj', d: 14, cd: 0.95, sp: 28, pi: 4, sh: 'spike', r: 0.45, t: 'Transpercent toute la file. Une maille à l’endroit.', syn: ['crit', 'Point de croix'] },
  nunchaku: { n: 'Nunchakus de paille', ic: 'katana', c: '#ffe07a', k: 'swing', d: 15, cd: 0.52, r: 4.4, arc: 1.4, t: 'Coups très rapides, un peu étroits.', syn: ['critd', 'Poing du Poussin'] },
  plumes: { n: 'Plumes de panique', ic: 'feather', c: '#c9d6ff', k: 'radial', d: 13, cd: 1.1, q: 7, sp: 15, pi: 1, sh: 'spike', r: 0.4, t: 'Des plumes partent dans tous les sens.', syn: ['spd', 'Courage, fuyons'] },
  fiole: { n: 'Éprouvette instable', ic: 'flask', c: '#9be03a', k: 'lob', d: 8.5, cd: 1.9, r: 2.7, sp: 10, pool: 3.6, t: 'Éclate en flaque toxique. Ne pas goûter.', syn: ['dur', 'Réaction en chaîne'] },
  braises: { n: 'Sillage de braises', ic: 'flame', c: '#ff6a2a', k: 'trail', d: 22, cd: 0.33, r: 1.6, life: 2.8, t: 'Tes pattes laissent un chemin de feu.', syn: ['jump', 'Pattes sur le gril'] },
  disco: { n: 'Boules à facettes', ic: 'disco', c: '#e8b0ff', k: 'orbit', d: 48, cd: 0.28, q: 2, r: 3, t: 'Tournent autour de toi, en rythme.', syn: ['pspd', 'Fièvre du samedi soir'] },
  encre: { n: 'Jet d’encre', ic: 'ink', c: '#5a4bd6', k: 'pool', d: 9.4, cd: 1.35, r: 2.7, life: 3.2, slow: 0.5, t: 'Flaque collante qui ralentit et blesse.', syn: ['mag', 'Marée noire'] },
  bat: { n: 'Nuée de roussettes', ic: 'bat', c: '#e02848', k: 'homing', d: 9, cd: 0.85, q: 2, sp: 14, pi: 1, sh: 'spike', r: 0.4, heal: 1, t: 'Cherchent leur cible et te rapportent un peu de vie.', syn: ['steal', 'Banquet de minuit'] },
  ovni: { n: 'Rayon ovni', ic: 'laser', c: '#6fff9a', k: 'beam', d: 27, cd: 1.5, r: 17, w: 0.55, t: 'Traverse toute la file d’attente.', syn: ['xp', 'Troisième type'] },
  canon: { n: 'Canon à maïs', ic: 'bomb', c: '#ffc02f', k: 'lob', d: 24, cd: 1.6, r: 2.8, sp: 11, t: 'Tir en cloche, explosion de pop-corn.', syn: ['gold', 'Trésor soufflé'] },
  phenix: { n: 'Pluie de phénix', ic: 'meteor', c: '#ff7a3a', k: 'rain', d: 33, cd: 2.3, r: 3, t: 'Tombe du ciel sur les attroupements.', syn: ['curse', 'Fin du monde, acte II'] },
  fourche: { n: 'Fourche de ferme', ic: 'fork', c: '#c8ccd4', k: 'beam', d: 18, cd: 1.05, r: 7.5, w: 0.95, t: 'Estoc droit devant. Trois trous d’un coup.', syn: ['thorn', 'Botte piquante'] },
  rouleau: { n: 'Rouleau à pâtisserie', ic: 'bread', c: '#e0a050', k: 'swing', d: 34, cd: 1.6, r: 3.9, arc: 6.3, kb: 2, t: 'Tour complet, gros recul.', syn: ['kb', 'Pâte feuilletée'] },
  poivre: { n: 'Moulin à poivre', ic: 'gun', c: '#b8a890', k: 'proj', d: 10.5, cd: 1.2, q: 5, sp: 20, pi: 0, sh: 'box', r: 0.35, spread: 0.7, kb: 1.6, t: 'Une volée de grains à bout portant.', syn: ['dmg', 'Steak au poivre'] },
  mais: { n: 'Maïs sauteur', ic: 'corn', c: '#ffd84a', k: 'bounce', d: 13, cd: 1.3, sp: 16, pi: 5, sh: 'box', r: 0.6, t: 'Ricoche d’ennemi en ennemi.', syn: ['luck', 'Grain de folie'] },
  crepe: { n: 'Crêpe boomerang', ic: 'pizza', c: '#ffcf80', k: 'boom', d: 13, cd: 1.15, sp: 16, sh: 'disc', r: 0.95, t: 'Part, traverse tout, et revient tiède.', syn: ['size', 'Chandeleur'] },
  paille: { n: 'Tornade de paille', ic: 'tornado', c: '#f0d890', k: 'tornado', d: 9, cd: 2.5, r: 1.9, life: 3.6, sp: 6, t: 'Se promène en emportant le mobilier.', syn: ['dur', 'Avis de tempête'] },
  ruche: { n: 'Ruche vexée', ic: 'bee', c: '#ffcf2f', k: 'homing', d: 6, cd: 1.1, q: 4, sp: 10, pi: 1, sh: 'box', r: 0.35, t: 'Vexées, nombreuses, motivées.', syn: ['qty', 'Essaim syndical'] },
  cloture: { n: 'Clôture électrique', ic: 'bolt', c: '#6ff0ff', k: 'chain', d: 18, cd: 1, q: 3, r: 10, t: 'L’éclair rebondit d’ennemi en ennemi.', syn: ['cd', 'Court-circuit'] },
  odeur: { n: 'Odeur de poulailler', ic: 'cloud', c: '#b7e34a', k: 'aura', d: 11, cd: 0.42, r: 3.1, t: 'Brûle tout ce qui s’approche trop.', syn: ['regen', 'Fumet réparateur'] },
  terrier: { n: 'Trou de ver (de terre)', ic: 'hole', c: '#8a3ff0', k: 'pool', d: 7, cd: 4, r: 4.2, life: 2.6, pull: 9, far: 1, t: 'Aspire les ennemis et les broie.', syn: ['mag', 'Horizon des asticots'] },
  mines: { n: 'Œufs piégés', ic: 'mine', c: '#ff6a5a', k: 'mine', d: 42, cd: 1.6, r: 2.6, life: 14, t: 'Cot. Boum.', syn: ['shield', 'Coquille de noix'] },
  girouette: { n: 'Girouette de combat', ic: 'drone', c: '#8fe3c0', k: 'drone', d: 8, cd: 0.4, sp: 24, pi: 0, sh: 'box', r: 0.35, t: 'Tourne au-dessus de toi et tire en grinçant.', syn: ['pspd', 'Rose des vents'] },
  foin: { n: 'Botte de foin', ic: 'anvil', c: '#e8c050', k: 'rain', d: 52, cd: 2.2, r: 2.1, stun: 1.2, one: 1, t: 'Tombe sur le plus costaud et l’assomme.', syn: ['hp', 'Poids lourd'] },
  nugget: { n: 'Nugget surgelé', ic: 'ice', c: '#a6f0ff', k: 'proj', d: 15, cd: 0.9, sp: 18, pi: 2, sh: 'box', r: 0.55, freeze: 0.9, t: 'Gèle les ennemis sur place.', syn: ['critd', 'Chaîne du froid'] },
  bouillon: { n: 'Dé de bouillon', ic: 'die', c: '#e8a050', k: 'bounce', d: 10, cd: 1, sp: 17, pi: 3, sh: 'box', r: 0.55, dice: 1, t: 'Dégâts multipliés au hasard, de 1 à 3,5.', syn: ['luck', 'Six sur six'] },
  cocorico: { n: 'Cocorico sonique', ic: 'horn', c: '#ff9be0', k: 'nova', d: 23, cd: 2.4, r: 7, kb: 3.4, t: 'Un cri qui repousse toute la foule.', syn: ['dodge', 'Réveil en fanfare'] }
};
for (const id in WEAPONS) { const w = WEAPONS[id]; w.id = id; w.q ??= 1; }

// quest : carte où se cachent les 3 pièces (une par étage), et leur nom
// var : 5 variantes de prestige « nom|plumage|accent »
const HEROES = [
  { id: 'rousse', n: 'Ginette la Rousse', w: 'oeuf', base: { hp: 10 }, pn: 'Ponte réflexe', c: '#d9703a', a: '#d8362a',
    p: 'Tous les 14 coups portés, pond un œuf explosif.', t: 'Une poule normale. C’est elle qui le dit.',
    var: ['Caramel|#e09a4a|#d8362a', 'Poule de luxe|#f4efe2|#e0567a', 'Minuit|#3c3a5a|#ff7a4a', 'Menthe|#7fd0a8|#e8543a', 'Œuf d’or|#ffc93a|#ff4a2a'] },
  { id: 'colonel', n: 'Colonel Plumeau', w: 'sabre', base: { armor: 0.05 }, pn: 'Discipline', c: '#f1ece0', a: '#d8362a',
    p: '+8 % de vitesse d’attaque toutes les 5 s sans être touché (max 40 %).', t: 'Trente ans de basse-cour, zéro défaite avouée.',
    var: ['Camouflage|#7a8a4a|#d8362a', 'Grand uniforme|#2f4f9a|#ffd23f', 'Hiver russe|#dfeef8|#4a8ad8', 'Garde noire|#33303c|#e8432e', 'Maréchal|#e8c050|#c8203a'] },
  { id: 'minute', n: 'Cocotte-Minute', w: 'vapeur', base: { size: 0.05 }, quest: ['ferme', 'Joint de couvercle'], pn: 'Sous pression', c: '#c8ccd4', a: '#e8432e',
    p: 'Lâche un souffle de vapeur toutes les 5 s. Encaisser accélère la pression.', t: 'Siffle quand elle est contrariée. Elle siffle souvent.',
    var: ['Cuivre|#d08a4a|#e8432e', 'Fonte|#4a4a58|#ff8a3a', 'Émail bleu|#4a90d8|#ffd23f', 'Rose bonbon|#f49ac0|#c8203a', 'Titane|#a8f0e8|#ff5ad0'] },
  { id: 'mamie', n: 'Mamie Poularde', w: 'aiguilles', base: { regen: 0.2 }, quest: ['foret', 'Pelote de laine'], pn: 'Cotte de mailles', c: '#d8cfe4', a: '#ff7ab8',
    p: 'Tricote un écran qui annule un coup, toutes les 15 s (2 en réserve).', t: 'Vise juste depuis 1951.',
    var: ['Mauve|#b08ad0|#ff7ab8', 'Écossaise|#c84a4a|#3f8a5a', 'Naphtaline|#eef4f0|#8fb8d8', 'Bigoudi noir|#4a4058|#ffb84a', 'Reine mère|#f0d070|#a03ad0'] },
  { id: 'kung', n: 'Kung-Poule', w: 'nunchaku', base: { crit: 0.08 }, quest: ['foret', 'Ceinture effilochée'], pn: 'Double bec', c: '#f7f0dc', a: '#22202c',
    p: '+8 % de critique. Chaque critique frappe une seconde fois (45 % des dégâts).', t: 'A appris seule, dans un miroir.',
    var: ['Ceinture jaune|#ffe48a|#e8a020', 'Ceinture verte|#a8d88a|#2f8a4a', 'Ceinture bleue|#9ac0f0|#2f5fd0', 'Ombre|#2c2a3a|#c8203a', 'Grand maître|#fff8e8|#ffb400'] },
  { id: 'mouillee', n: 'Poule Mouillée', w: 'plumes', base: { dodge: 0.05 }, quest: ['marais', 'Bouée percée'], pn: 'Trouille utile', c: '#8fc0e0', a: '#ffd23f',
    p: 'Ennemi tout proche : +30 % de vitesse d’attaque, +20 % de course.', t: 'A peur de tout, surtout des flaques.',
    var: ['Ciré jaune|#ffe04a|#3a7ad8', 'Grenouille|#7ac85a|#ff8a3a', 'Orage|#5a6480|#ffe04a', 'Canard en plastique|#ffcf2f|#ff6a2a', 'Aqua divine|#6ff0e8|#ffffff'] },
  { id: 'prof', n: 'Professeur Coquille', w: 'fiole', base: { xp: 0.05 }, quest: ['desert', 'Page de thèse'], pn: 'Protocole croisé', c: '#fdfdf6', a: '#6cc644',
    p: 'Chaque arme différente qui touche un ennemi lui fait subir +5 % de dégâts (max 4).', t: 'A démontré que l’œuf est arrivé en premier. Par la poste.',
    var: ['Craie|#d8e4e0|#4a90d8', 'Radioactif|#c8f04a|#4a4a58', 'Violet de gentiane|#8a6ad8|#ffd23f', 'Matière noire|#24222e|#6fff9a', 'Prix Nobel|#ffd860|#3a6ad8'] },
  { id: 'roti', n: 'Poulet Rôti', w: 'braises', base: { dmg: 0.05 }, quest: ['desert', 'Broche tordue'], pn: 'Peau croustillante', c: '#c8783a', a: '#ff6a2a',
    p: '30 % de chances d’enflammer l’ennemi pendant 3 s à chaque coup.', t: 'Techniquement prêt. Moralement, non.',
    var: ['Au citron|#e8d060|#7ac83a', 'Tandoori|#d8482e|#ffd23f', 'Brûlé|#3a2c28|#ff6a2a', 'Laqué|#8a2c22|#ffb84a', 'Du dimanche|#ffc060|#fff3d6'] },
  { id: 'disco', n: 'Disco-Poule', w: 'disco', base: { spd: 0.05 }, quest: ['glace', 'Facette de miroir'], pn: 'Dans le rythme', c: '#ff7ad0', a: '#6ff0ff',
    p: 'Deux secondes sur quatre, +55 % de dégâts.', t: 'N’a pas entendu que 1979 était fini.',
    var: ['Paillettes|#e8d8ff|#ff5ad0', 'Néon|#4affc0|#ff3a8a', 'Funk|#ff9a2a|#8a3ad0', 'Boîte noire|#2a2438|#6ff0ff', 'Boule dorée|#ffd84a|#ffffff'] },
  { id: 'poulpoule', n: 'Poulpoule', w: 'encre', base: { dur: 0.08 }, quest: ['marais', 'Ventouse perdue'], pn: 'Huit bras', c: '#e8788a', a: '#5a4bd6',
    p: '22 % de chances qu’une arme attaque deux fois.', t: 'Un accident d’aquarium. On n’en parle pas.',
    var: ['Corail|#ff9a7a|#3a8ad8', 'Abysses|#2f3a78|#6ff0ff', 'Citron vert|#b8e04a|#e84a8a', 'Encre sèche|#34303e|#b06aff', 'Kraken|#3ad0b0|#ffd23f'] },
  { id: 'baronne', n: 'Baronne Vol-au-Vent', w: 'bat', base: { steal: 0.02 }, quest: ['glace', 'Goutte de rubis'], pn: 'Gorgée', c: '#4a3450', a: '#e02848',
    p: 'Tous les 9 coups portés, récupère 1 PV.', t: 'Dort le jour, la tête en bas, dans la soupière.',
    var: ['Velours|#7a2a4a|#ffd23f', 'Linceul|#e8e4f0|#c8203a', 'Clair de lune|#8a9ac8|#ffffff', 'Ail noir|#26222a|#9be03a', 'Sang royal|#c8203a|#ffd860'] },
  { id: 'capitaine', n: 'Cap’tain Cot-Cot', w: 'canon', base: { gold: 0.15 }, quest: ['cuisine', 'Morceau de carte'], pn: 'Prime de butin', c: '#8a5a3a', a: '#c8203a',
    p: '+1 % de dégâts par tranche de 15 pièces en poche (max 45 %).', t: 'Cherche un trésor. L’a probablement couvé.',
    var: ['Perroquet|#3fb860|#ffd23f', 'Loup de mer|#6a8aa8|#e8432e', 'Fantôme|#c8f0e8|#4a6a78', 'Barbe-Noire|#2a2628|#ff6a2a', 'Galion|#f0b830|#a02030'] },
  { id: 'cosmo', n: 'Cosmo-Cocotte', w: 'ovni', base: { jump: 0.1 }, quest: ['lune', 'Boulon spatial'], pn: 'Apesanteur', c: '#f4f6fa', a: '#ff8a2a',
    p: 'Double saut, +25 % de dégâts en l’air, onde de choc à l’atterrissage.', t: 'Un petit pas de poule.',
    var: ['Mars|#e8703a|#ffffff', 'Vénusienne|#f0c8e8|#7a3ad0', 'Petit homme vert|#7ae06a|#22202c', 'Trou noir|#1e1c30|#b06aff', 'Supernova|#ffe870|#ff4a8a'] },
  { id: 'phenix', n: 'Phénix du Dimanche', w: 'phenix', base: { dmg: 0.05, curse: 0.05 }, quest: ['lune', 'Cendre tiède'], pn: 'Renaissance', c: '#ff8a2a', a: '#ffe04a',
    p: 'Renaît une fois par partie dans une explosion, puis +25 % de dégâts.', t: 'Immortelle, mais pas le lundi.',
    var: ['Braise|#d8402e|#ffb84a', 'Flamme bleue|#4a8aff|#a6f0ff', 'Cendres|#8a8690|#ff6a2a', 'Feu follet|#6af0a0|#ffffff', 'Soleil|#fff0a0|#ff5a1a'] },
  { id: 'jeancoq', m: 1, n: 'Jean-Coq Banquise', w: 'cocorico', base: { kb: 0.1 }, quest: ['ferme', 'Diplôme de coq (faux)'], pn: 'Aplomb total', c: '#2b3450', a: '#e8321f',
    p: 'Chante toutes les 7 s : les ennemis proches, boss compris, doutent. Tu leur fais +25 % de dégâts pendant 4 s.', t: 'Un pingouin ? Où ça ? Moi, je suis un COQ. Le smoking, c’est mon plumage. Le poisson, mon parfum.',
    var: ['Empereur|#1c2230|#ffb400', 'Coq gaulois|#2f5fd0|#e8321f', 'Coq au vin|#7a1f3a|#ffb84a', 'Girouette rouillée|#b8683a|#3fd0a8', 'Plaqué or|#f0c030|#e8321f'] }
];

// mob : 5 modèles dans l'ordre des rôles de balance.js ; boss : étage 1, étage 2, final
const MAPS = [
  { id: 'ferme', n: 'La Basse-Cour', t: 'Des collines, du foin et des voisins affamés.', rule: 'Idéale pour débuter : ennemis un peu plus faibles.', mod: {},
    sky: ['#58b8e8', '#ffe9b0'], fog: '#e8e0b0', sun: '#fff2d0', hemi: ['#e0f4ff', '#7a8a3a'], ground: ['#78b83c', '#98cc48', '#5c9a38'], rock: '#a07a50', wall: '#b8583a', top: '#e8c860', decor: 'ferme',
    mobs: ['rat', 'fouine', 'corbeau', 'blaireau', 'herisson'], bosses: ['goupil', 'tracteur', 'renardking'], bpm: .165 },
  { id: 'foret', n: 'Le Bois du Renard', t: 'Des sapins, des champignons et trop d’yeux.', rule: 'Élites deux fois plus fréquentes, 15 % d’XP en plus, mais ennemis nettement plus forts.', mod: { elite: 2, xp: .15 },
    sky: ['#3f8f8a', '#f0c890'], fog: '#c8c890', sun: '#ffe8b0', hemi: ['#c8f0e0', '#4a6a3a'], ground: ['#4f8f3f', '#68a848', '#3d7838'], rock: '#7a6a5a', wall: '#7a6048', top: '#6aa848', decor: 'foret',
    mobs: ['renardeau', 'champi', 'hibou', 'ours', 'crapaud'], bosses: ['souche', 'cerf', 'loup'], bpm: .17 },
  { id: 'desert', n: 'Le Désert Pané', t: 'Des dunes de chapelure et des nuggets revanchards.', rule: 'Ennemis 6 % plus rapides, 40 % d’or en plus.', mod: { speed: 1.06, gold: .4 },
    sky: ['#e8804a', '#ffdf98'], fog: '#f6cc88', sun: '#ffe6b8', hemi: ['#fff0d0', '#b87a3a'], ground: ['#e8b85a', '#f4cc78', '#d8a048'], rock: '#b8683a', wall: '#d09858', top: '#f4d088', decor: 'desert',
    mobs: ['nugget', 'momie', 'vautour', 'cactus', 'scorpion'], bosses: ['ketchup', 'sphinx', 'pharaon'], bpm: .175 },
  { id: 'glace', n: 'Le Congélateur', t: 'Moins dix-huit degrés, date limite dépassée.', rule: 'Le sol glisse. En échange, tu infliges 15 % de dégâts en plus.', mod: { grip: .42, dmg: .15 },
    sky: ['#7ab8e8', '#e8f8ff'], fog: '#d8ecf8', sun: '#ffffff', hemi: ['#f0faff', '#7a9ac0'], ground: ['#d8ecf8', '#f0f8ff', '#b8d8f0'], rock: '#8ab0d0', wall: '#a0c8e8', top: '#ffffff', decor: 'glace',
    mobs: ['pingouin', 'glacon', 'mouette', 'yeti', 'bonhomme'], bosses: ['morse', 'batonnet', 'yetiking'], bpm: .16 },
  { id: 'marais', n: 'Le Marais Fondu', t: 'De la vase, du fromage, difficile à dire.', rule: 'Des flaques ralentissent tout le monde, toi comprise.', mod: { mud: 12 },
    sky: ['#5a7a5a', '#e0d890'], fog: '#a8b078', sun: '#f0f0b0', hemi: ['#d0e8b0', '#4a5a3a'], ground: ['#6a8a4a', '#88a050', '#4f7048'], rock: '#6a6048', wall: '#8a7a50', top: '#a0b058', decor: 'marais',
    mobs: ['tetard', 'slime', 'moustique', 'croco', 'grenouille'], bosses: ['escargot', 'fondue', 'hydre'], bpm: .18 },
  { id: 'cuisine', n: 'La Cuisine Infernale', t: 'Le chef a dit poulet. Le chef a faim.', rule: 'Des boulettes brûlantes tombent du plafond.', mod: { hazard: 5 },
    sky: ['#5a1a2a', '#ff8a3a'], fog: '#c8603a', sun: '#ffc890', hemi: ['#ffd0a8', '#7a2a2a'], ground: ['#7a4a48', '#92584e', '#643c42'], rock: '#c84a2e', wall: '#b8b0b0', top: '#e8e0d8', decor: 'cuisine',
    mobs: ['frite', 'saucisse', 'spatule', 'marmite', 'piment'], bosses: ['grillepain', 'mixeur', 'chef'], bpm: .15 },
  { id: 'lune', n: 'La Lune-Œuf', t: 'La NASA nous ment : c’est une coquille.', rule: 'Gravité réduite de moitié : sauts immenses. Ennemis plus forts.', mod: { grav: .5 },
    sky: ['#14122e', '#5a3a8a'], fog: '#4a3a78', sun: '#e8e8ff', hemi: ['#d8d0ff', '#5a4a80'], ground: ['#c8c0d8', '#e0d8ec', '#a8a0c0'], rock: '#8a7ab0', wall: '#7a70a8', top: '#d8d0ec', decor: 'lune',
    mobs: ['alien', 'robot', 'ovni', 'golem', 'oeil'], bosses: ['rover', 'reine', 'omelette'], bpm: .19 }
];

const MOB_N = { rat: 'un rat', fouine: 'une fouine', corbeau: 'un corbeau', blaireau: 'un blaireau', herisson: 'un hérisson', renardeau: 'un renardeau', champi: 'un champignon', hibou: 'un hibou', ours: 'un ours', crapaud: 'un crapaud', nugget: 'un nugget', momie: 'une momie', vautour: 'un vautour', cactus: 'un cactus', scorpion: 'un scorpion', pingouin: 'un pingouin', glacon: 'un glaçon', mouette: 'une mouette', yeti: 'un yéti', bonhomme: 'un bonhomme de neige', tetard: 'un têtard', slime: 'une flaque vivante', moustique: 'un moustique', croco: 'un crocodile', grenouille: 'une grenouille', frite: 'une frite', saucisse: 'une saucisse', spatule: 'une spatule volante', marmite: 'une marmite', piment: 'un piment', alien: 'un alien', robot: 'un robot', ovni: 'un ovni', golem: 'un golem lunaire', oeil: 'un œil géant' };
const BOSSES = {
  goupil: { n: 'Goupil l’Apéritif', atk: ['charge', 'ring', 'summon'] }, tracteur: { n: 'Tracteur Possédé', atk: ['charge', 'rain', 'charge', 'radial'] }, renardking: { n: 'Sa Majesté Renard', atk: ['charge', 'radial', 'ring', 'rain', 'summon'] },
  souche: { n: 'Souche Furax', atk: ['ring', 'charge', 'summon'] }, cerf: { n: 'Cerf-Volant', atk: ['charge', 'radial', 'charge', 'ring'] }, loup: { n: 'Le Grand Méchant Flou', atk: ['charge', 'ring', 'radial', 'charge', 'rain'] },
  ketchup: { n: 'Don Ketchup', atk: ['radial', 'ring', 'summon'] }, sphinx: { n: 'Sphinx Enrhumé', atk: ['rain', 'ring', 'radial'] }, pharaon: { n: 'Toutânkhapoule', atk: ['radial', 'rain', 'charge', 'ring', 'summon'] },
  morse: { n: 'Morse sans Code', atk: ['ring', 'charge', 'summon'] }, batonnet: { n: 'Bâtonnet Glacial', atk: ['radial', 'rain', 'ring'] }, yetiking: { n: 'Yéti Quanti', atk: ['ring', 'charge', 'rain', 'radial', 'summon'] },
  escargot: { n: 'Turbo-Escargot', atk: ['charge', 'summon', 'ring'] }, fondue: { n: 'La Fondue Vivante', atk: ['rain', 'radial', 'ring'] }, hydre: { n: 'Hydre de Lait', atk: ['radial', 'ring', 'rain', 'charge', 'summon'] },
  grillepain: { n: 'Grille-Pain Fou', atk: ['rain', 'charge', 'radial'] }, mixeur: { n: 'Le Mixeur', atk: ['charge', 'ring', 'radial'] }, chef: { n: 'Chef Rotisseur', atk: ['rain', 'charge', 'radial', 'ring', 'summon'] },
  rover: { n: 'Rover Rancunier', atk: ['charge', 'radial', 'summon'] }, reine: { n: 'Reine des Glaires', atk: ['radial', 'rain', 'ring'] }, omelette: { n: 'L’Omelette Primordiale', atk: ['ring', 'radial', 'rain', 'charge', 'summon'] }
};

// « Nom|rareté|effets chiffrés » ou « Nom|rareté|!effet|description »
const RELICS = `
Trombone tordu|0|dmg:.06
Gant de vaisselle|0|cd:.05
Loupe de papi|0|size:.06
Lunettes de soleil|0|crit:.04
Élastique du facteur|0|pspd:.12
Minuteur coquetier|0|dur:.08
Coude pointu|0|kb:.15
Cahier d’exercices|0|xp:.05
Trèfle à trois feuilles|0|luck:.05
Tirelire cochon|0|gold:.1
Doudoune sans plumes|0|armor:.04
Soupe de légumes|0|regen:.25
Paille recourbée|0|steal:.02
Bulle de savon|0|shield:8
Épi grillé|0|hp:12
Lacets neufs|0|spd:.04
Semelles à ressort|0|jump:.07
Aimant de frigo|0|mag:.2
Hérisson en peluche|0|thorn:6
Savonnette|0|dodge:.03
Ticket de tombola|0|luck:.03,gold:.05
Café tiède|0|spd:.02,cd:.03
Bouée canard|0|hp:8,jump:.04
Bague de volaille|0|dmg:.03,crit:.02
Vieux perchoir|0|jump:.05,armor:.02
Sachet de graines|0|xp:.03,mag:.1
Marteau de poche|1|dmg:.11
Métronome nerveux|1|cd:.09
Mégaphone|1|size:.11
Boussole honnête|1|crit:.08
Piment oiseau|1|critd:.25
Skateboard sans roues|1|spd:.07
Colle à bois|1|kb:.2,dmg:.05
Diplôme par correspondance|1|xp:.1
Lingot en chocolat|1|gold:.2
Casque de chantier|1|armor:.07,hp:8
Bouillotte|1|regen:.5
Fausse dent de vampire|1|steal:.04
Parapluie blindé|1|shield:16
Lance-pierre|1|pspd:.2,dmg:.05
Oreiller éventré|1|jump:.12,dodge:.03
Miroir de poche|1|dodge:.05
Bon de réduction|1|!promo|Les coffres coûtent 12 % de moins.
Ressort de clic-clac|1|!djump|+1 saut en l’air.
Pop-corn instable|1|!popcorn|8 % de chances qu’un ennemi vaincu explose.
Glaçon éternel|1|!froid|6 % de chances de geler à chaque coup.
Allumette vexée|1|!brule|10 % de chances d’enflammer à chaque coup.
Vieille chaussette|1|!poison|8 % de chances d’empoisonner à chaque coup.
Tirelire percée|1|!salaire|+1 pièce toutes les 2 secondes.
Pansement rigolo|1|!pansement|Chaque niveau gagné rend 15 PV.
Coussin péteur|1|!pet|Encaisser un coup repousse tout le monde.
Perceuse sans fil|2|dmg:.18
Montre en avance|2|cd:.14
Ballon-sonde|2|size:.18
Œil de verre|2|crit:.12
Gant de boxe XXL|2|critd:.4,kb:.2
Horloge comtoise|2|dur:.28
Fer à cheval|2|luck:.15
Veste en liège|2|armor:.12
Trousse de secours|2|regen:.9
Goûter de quatre heures|2|hp:40
Couveuse blindée|2|shield:30
Baskets de contrebande|2|spd:.12
Cible géante|2|curse:.15,xp:.15
Jus de canapé|2|!canape|Dégâts doublés quand tu ne bouges pas.
Cape de super-tonton|2|!vol|+50 % de dégâts en l’air.
Bottes de déménageur|2|!atterri|Atterrir crée une onde de choc.
Couperet à saucisson|2|!couperet|Achève les ennemis simples sous 15 % de PV.
Carnet de chasse|2|!chasse|+35 % de dégâts aux élites et aux boss.
Première impression|2|!frais|+60 % de dégâts aux ennemis intacts.
Sang-froid|2|!sangfroid|+45 % de dégâts sous 50 % de PV.
Carte de fidélité|2|!reroll|+2 relances des choix.
Nid de sable|2|!sablier|+25 secondes à chaque étage.
Orbe grognon|3|!orbe|10 % de chances de foudroyer et d’étourdir.
Boîte à outils divine|3|dmg:.2,cd:.12
Photocopieuse|3|qty:1
Pistolet à clous béni|3|crit:.15,critd:.4
Loupe solaire|3|size:.3
Pacte louche|3|dmg:.4,curse:.15
Peluche garde du corps|3|armor:.12,shield:25
Compteur de pas|3|!elan|Jusqu’à +50 % de dégâts en courant.
Collection de coquilles|3|!coquille|15 ennemis vaincus rendent 3 de bouclier.
Muesli de champion|3|!muesli|+1 PV max tous les 40 ennemis vaincus.
Météo capricieuse|3|!meteo|Une météorite tombe tous les 25 ennemis vaincus.
Aimant de casse auto|3|!aimant|Toutes les 25 s, aspire toute l’XP.
Tirelire de guerre|3|!riche|+1 % de dégâts par tranche de 15 pièces (max 60 %).
Girouette magique|3|!boussole|Tu repères le portail de presque deux fois plus loin.
Stagiaire de la Faucheuse|4|!faucheuse|Élimine un ennemi simple proche chaque seconde.
Joker de belle-mère|4|!joker|Ressuscite une fois avec 50 % des PV.
Multiprise infernale|4|qty:2,cd:.1
Perruque d’Excalibur|4|dmg:.45,crit:.15
Couronne en carton|4|luck:.3,gold:.4,xp:.2
Couteau suisse céleste|4|dmg:.2,cd:.15,size:.2,spd:.1
Livre de recettes interdit|4|!recette|Les synergies sont deux fois plus puissantes.
Œuf de dinosaure|4|hp:80,dmg:.25,armor:.1
`.trim().split('\n').map((l, i) => {
  const [n, r, e, t] = l.split('|');
  const o = { i, n, r: +r, m: {}, fx: null, t };
  if (e[0] === '!') o.fx = e.slice(1);
  else {
    for (const p of e.split(',')) { const [k, v] = p.split(':'); o.m[k] = +v; }
    o.t = Object.entries(o.m).map(([k, v]) => fmtStat(k, v)).join(', ') + '.';
  }
  return o;
});
function fmtStat(k, v) {
  const s = STATS[k], a = s[2] === '%' ? Math.round(v * 100) + ' %' : (Math.round(v * 10) / 10).toString().replace('.', ',');
  const de = k === 'hp' || k === 'regen' || k === 'qty' ? '' : /^[aeéiou]/.test(s[0]) ? 'd’' : 'de ';
  return '+' + a + ' ' + de + (k === 'qty' && v < 2 ? 'projectile' : s[0]);
}

/* ---------- personnages, pactes et familiers ---------- */
const NPCS = {
  dindon: { n: 'Maître Dindon', act: 'Parler au dindon', h: 'Maître Dindon', q: '« J’arbitre tout. Même ce qu’on ne me demande pas. » Choisis ta difficulté, tu pourras la rechanger à l’étage suivant.' },
  goupil: { n: 'Maître Goupil', act: 'Parler au renard', h: 'Maître Goupil, renard d’affaires', q: '« Un gros cadeau, une petite contrepartie. Signe ici, ici, et surtout là. » Un pacte dure jusqu’à la fin de la partie.' }
};
const DIFFT = ['Ennemis plus faibles, mais tu gagnes moins.', 'Le jeu comme il est prévu.', 'Ennemis plus costauds, butin un peu plus généreux.', 'Tout le monde te déteste. Le butin console un peu.'], DIFFC = ['#6cc644', '#c9c2b2', '#ff9a3a', '#e8321f'];
// m = bonus et malus ajoutés aux statistiques ; hp = part des PV max perdue ; vuln = dégâts subis en plus ; foe = ennemis plus forts
const PACTS = [
  { id: 'verre', n: 'Os de verre', t: 'Tu tapes très fort. Évite juste les courants d’air.', ic: 'fist', c: '#ff6a4a', m: { dmg: .6 }, hp: .4 },
  { id: 'plomb', n: 'Pattes de plomb', t: 'Un coffre-fort avec des plumes.', ic: 'shield', c: '#a8b4c8', m: { armor: .25, hp: 50, spd: -.2 } },
  { id: 'cafe', n: 'Quinze cafés', t: 'Tes armes vont trop vite. Ton cœur aussi.', ic: 'clock', c: '#ffd23f', m: { cd: .45 }, vuln: .35 },
  { id: 'fringale', n: 'Grosse fringale', t: 'Des projectiles partout, mais plus lentement.', ic: 'plus', c: '#7fd4ff', m: { qty: 2, cd: -.3 } },
  { id: 'usure', n: 'Prêt d’usurier', t: 'Riche et un peu bête.', ic: 'coin', c: '#ffc02f', m: { gold: 1.3, xp: -.25 } },
  { id: 'tete', n: 'Grosse tête', t: 'Tu comprends tout, sauf comment l’équilibrer.', ic: 'star', c: '#4fc3ff', m: { xp: .5 }, hp: .3 },
  { id: 'crocs', n: 'Crocs de location', t: 'Tu te soignes en mordant. Il va falloir mordre.', ic: 'fang', c: '#ff3b4c', m: { steal: .3 }, hp: .35 },
  { id: 'lapin', n: 'Patte de lapin volée', t: 'Une chance folle. Le lapin a prévenu ses amis.', ic: 'clover', c: '#5fe07a', m: { luck: 1.1 }, foe: .22 },
  { id: 'engrais', n: 'Engrais douteux', t: 'Tout est plus grand, surtout tes pieds.', ic: 'expand', c: '#b7e34a', m: { size: .5, dmg: .15, spd: -.15 } },
  { id: 'fuite', n: 'Lâcheté rentable', t: 'On ne tape pas ce qu’on n’attrape pas.', ic: 'ghost', c: '#dfe8ff', m: { dodge: .22, spd: .15, dmg: -.22 } },
  { id: 'bec', n: 'Bec aiguisé', t: 'Des critiques partout, y compris sur toi.', ic: 'target', c: '#ff7ab8', m: { crit: .28, critd: .5 }, vuln: .35 },
  { id: 'herisson', n: 'Câlin de hérisson', t: 'Qui s’y frotte. Toi, tu frappes au ralenti.', ic: 'thorn', c: '#7ed957', m: { thorn: 110, armor: .15, cd: -.2 } }
];
const PETS = {
  piou: { n: 'Piou-Piou', c: '#ffd84a', t: 'Tire du bec sans jamais s’arrêter.' },
  flambi: { n: 'Flambi', c: '#ff8a4a', t: 'Crache des œufs qui explosent.' },
  glagla: { n: 'Glagla', c: '#8fdcff', t: 'Ses tirs figent les ennemis sur place.' },
  toubib: { n: 'Docteur Duvet', c: '#fff6ee', t: 'Te rend des PV et pique un peu.' },
  magot: { n: 'Magot', c: '#c8a0ff', t: 'Ramasse ce qui traîne et trouve des pièces.' }
};
// skins des coffres de la boutique, portables par toutes les poules : couleur, crête, rareté (0 commun, 2 rare, 3 épique, 4 légendaire). Purement décoratifs.
const SKINS = {
  vache: { n: 'Normande', r: 0, c: '#f6f2ea', a: '#f49ab0', t: 'Fait « meuh » quand personne ne regarde.' },
  pasteque: { n: 'Pastèque', r: 0, c: '#e8485a', a: '#3f9a48', t: '92 % d’eau, 8 % de panique.' },
  abeille: { n: 'Abeille', r: 0, c: '#ffc92e', a: '#2a2434', t: 'Le miel, elle dit que c’est compliqué.' },
  bonbon: { n: 'Bonbon', r: 0, c: '#ffa0d0', a: '#6fd0ff', t: 'Colle aux ennemis et aux dents.' },
  noel: { n: 'Pull de Noël', r: 2, c: '#c8283a', a: '#2f8a4a', t: 'Tricoté par mamie. Obligatoire.' },
  zombie: { n: 'Zombie', r: 2, c: '#8ab86a', a: '#7a4a8a', t: 'Morte de fatigue. Et morte.' },
  robot: { n: 'Poulbot', r: 2, c: '#a8b4c4', a: '#ff5a4a', t: 'Cot. Cot. Erreur 404.' },
  lave: { n: 'Volcan', r: 3, c: '#4a3438', a: '#ff6a2a', t: 'Ne pas couver.' },
  fantome: { n: 'Fantôme', r: 3, c: '#dcecff', a: '#9ad0ff', t: 'Hante les poulaillers mal chauffés.' },
  ange: { n: 'Poulange', r: 3, c: '#fffaf0', a: '#ffd23f', t: 'Tombée du nid, pas du ciel.' },
  galaxie: { n: 'Galaxie', r: 4, c: '#34246e', a: '#ff7ad8', t: 'Contient environ 200 milliards d’œufs.' },
  reine: { n: 'Reine du poulailler', r: 4, c: '#ffd860', a: '#e8325a', t: 'On ne la mange pas. On la vouvoie.' }
};
// boosts permanents vendus à l'unité : effets chiffrés dans BAL.achat.perm
const PERMS = {
  bec: { n: 'Bec aiguisé', ic: 'dmg', t: 'Limé tous les matins sur le bord de l’auge.' },
  plumage: { n: 'Plumage d’hiver', ic: 'hp', t: 'Trois couches. Même en août.' },
  pattes: { n: 'Pattes de course', ic: 'spd', t: 'Elle ne fuit pas, elle prend de l’avance.' },
  duvet: { n: 'Duvet blindé', ic: 'armor', t: 'Doux dehors, tôle dedans.' },
  oeil: { n: 'Œil de poule', ic: 'crit', t: 'Voit un ver à cent mètres. Et un point faible à deux.' },
  grenier: { n: 'Grenier secret', ic: '', t: 'Personne ne sait d’où viennent ces graines.' }
};
if (typeof module !== 'undefined') module.exports = { PERMS, SKINS, NPCS, DIFFT, DIFFC, PACTS, PETS, RAR, RARC, STATS, WEAPONS, HEROES, MAPS, MOB_N, BOSSES, RELICS, fmtStat };
