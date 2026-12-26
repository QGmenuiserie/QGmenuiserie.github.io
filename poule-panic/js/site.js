// Version du jeu hébergée sur le site : le jeu à deux passe par Claude ou par l'application Android, il n'a pas de liaison ici.
window.PouleLan = {
  aide: 'Le jeu à deux n’est pas encore disponible sur cette page.',
  async open() { throw Object.assign(new Error('indisponible'), { texte: 'Le jeu à deux n’est pas encore disponible sur cette page. L’aventure en solo et les Vagues fonctionnent normalement.' }); }
};
