// Poule Panic : moteur de partie. Aucun affichage ici : le même code tourne dans le jeu et dans les simulations.
// createSim({ hero, map, seed, run, hooks, needPiece }) -> objet G (état + actions)
if (typeof module !== 'undefined' && typeof BAL === 'undefined') { Object.assign(globalThis, require('./balance.js'), require('./data.js')); const { DECOR, TREES } = require('./models.js'); Object.assign(globalThis, { DECOR, TREES }); }
const PI = Math.PI, TAU = PI * 2, hyp = Math.hypot;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const mulberry = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const HERO = Object.fromEntries(HEROES.map(h => [h.id, h])), MAP = Object.fromEntries(MAPS.map(m => [m.id, m]));

/* ---------- terrain ---------- */
const N = 160, HF = N / 2, LIM = 73, ROW = N + 1;
function sampleHeight(a, x, z) {
  x = clamp(x + HF, 0, N - .001); z = clamp(z + HF, 0, N - .001);
  const i = x | 0, j = z | 0, u = x - i, v = z - j, k = j * ROW + i, A = a[k], B = a[k + 1], C = a[k + ROW], D = a[k + ROW + 1];
  return u + v < 1 ? A + (B - A) * u + (C - A) * v : D + (C - D) * (1 - u) + (B - D) * (1 - v);
}
function makeWorld(map, seed, stage, pieces, duo = false) { // duo : les pièces de quête, propres à chaque joueur, sont posées en dernier pour que les deux téléphones aient la même carte
  const r = mulberry(seed), perm = Array.from({ length: 1024 }, r), hg = new Float32Array(ROW * ROW), eg = new Float32Array(ROW * ROW), mud = new Uint8Array(N * N), plats = [], things = [], muds = [];
  const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (a, b) => perm[((a * 73 + b * 191) % 1024 + 1024) % 1024]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = i - HF, z = j - HF, d = Math.max(Math.abs(x), Math.abs(z)), c = hyp(x, z);
    let h = noise(x / 27 + 40, z / 27 + 40) * 8.5 + noise(x / 11, z / 11) * 1.8;
    h = lerp(3.4, h, clamp((c - 5) / 9, 0, 1));
    const st = 1.7, k = Math.floor(h / st), f = h / st - k, terrace = clamp((noise(x / 19 + 90, z / 19 + 9) - .36) * 6, 0, 1) * clamp((c - 8) / 6, 0, 1);
    h = lerp(h, (k + clamp((f - .86) / .14, 0, 1)) * st, terrace);
    if (d > 74) h += (d - 74) * 2.4 + noise(x / 4, z / 4) * 5;
    hg[j * ROW + i] = h;
  }
  const at = (x, z) => sampleHeight(hg, x, z);
  const spot = (min, max = 68) => {
    for (let k = 0; k < 60; k++) {
      const a = r() * TAU, d = Math.sqrt(r()) * max * 1.25, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (Math.abs(x) > max || Math.abs(z) > max || hyp(x, z) < min) continue;
      const h = at(x, z); if (Math.max(Math.abs(at(x + 2.5, z) - h), Math.abs(at(x, z + 2.5) - h), Math.abs(at(x - 2.5, z) - h), Math.abs(at(x, z - 2.5) - h)) > 1) continue;
      if (things.some(t => hyp(t.x - x, t.z - z) < 7) || plats.some(p => hyp(p.x - x, p.z - z) < p.w + 3)) continue;
      return [x, z];
    }
    const a = r() * TAU, d = Math.max(min, 30); return [clamp(Math.cos(a) * d, -max, max), clamp(Math.sin(a) * d, -max, max)];
  };
  for (let k = 0; k < 11; k++) { // escaliers de plateformes, coffre au sommet pour les plus agiles
    const [x, z] = spot(14, 58), a = Math.floor(r() * 4) * PI / 2, dx = Math.cos(a), dz = Math.sin(a), base = at(x, z);
    [[0, 1.5, 1.7], [3.4, 1.6, 3.2], [7, 2.2, 4.7]].forEach(([o, s, h], q) => { if (q < 2 + k % 2) plats.push({ x: x + dx * o, z: z + dz * o, w: s, d: s, top: base + h, h: h + 3 }); });
    const l = plats[plats.length - 1]; if (k < BAL.chests.roof) things.push({ k: 'chest', x: l.x, z: l.z, y: l.top, free: k === 0 });
  }
  const put = (k, n, min, o = {}) => { for (let i = 0; i < n; i++) { const [x, z] = spot(min); things.push({ k, x, z, y: at(x, z), ...o }); } };
  if (stage < BAL.floors.length) { const [x, z] = spot(BAL.portal.minDist, 66); things.push({ k: 'portal', x, z, y: at(x, z), a: Math.atan2(-x, -z) }); }
  if (!duo) pieces.forEach(p => put('piece', 1, 34, p));
  put('chest', BAL.chests.ground, 9); put('shrine', BAL.shrines, 16); put('oven', BAL.ovens, 20); put('shop', BAL.shops, 18); put('pot', BAL.pots, 6);
  for (const who in NPCS) put('npc', BAL.npcs, 13, { who }); put('cage', BAL.cage.perFloor, 20); // toujours à la fin : les parties sauvegardées gardent leurs numéros d'objets
  things.forEach((t, i) => t.id = i);
  for (let k = 0; k < (map.mod.mud || 0); k++) { const [x, z] = spot(10), R = 3.5 + r() * 3; muds.push({ x, z, r: R }); for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) if (hyp(i, j) < R) { const a = Math.floor(x + HF) + i, b = Math.floor(z + HF) + j; if (a >= 0 && b >= 0 && a < N && b < N) mud[b * N + a] = 1; } }
  eg.set(hg); // sol des ennemis : ils grimpent par-dessus les plateformes
  for (const p of plats) for (let j = Math.ceil(p.z - p.d + HF); j <= p.z + p.d + HF; j++) for (let i = Math.ceil(p.x - p.w + HF); i <= p.x + p.w + HF; i++) { const q = j * ROW + i; if (eg[q] < p.top) eg[q] = p.top; }
  const decor = plant(map, hg, things, plats), solid = solidGrid(decor, things);
  if (duo) for (const p of pieces) for (let k = 0; k < 20; k++) { const [x, z] = spot(34); if (k < 19 && solid[gcell(x) * GN + gcell(z)].some(o => solidHit(o, x, z, .6))) continue; things.push({ k: 'piece', x, z, y: at(x, z), ...p, id: things.length }); break; }
  return { hg, eg, plats, things, muds, mud, noise, decor, solid, rand: r };
}

/* ---------- décor solide ---------- */
// Un obstacle est une gélule : un segment (demi-longueur l, direction ux uz) épaissi d'un rayon r, entre les hauteurs y et top.
// L'emprise au sol est déduite des pièces du modèle : un arbre bloque par son tronc, pas par son feuillage.
const prints = new Map();
function footprint(parts) {
  let f = prints.get(parts); if (f) return f; let x0 = 9, x1 = -9, z0 = 9, z1 = -9, top = 0;
  for (const [s, , x, y, z, a, b, d, rx = 0, ry = 0, rz = 0] of parts) {
    const h = s === 'b' ? [a / 2, b / 2, d / 2] : 'ckp'.includes(s) ? [a, b / 2, d] : [a, b, d], [A, B, C, D, E, F] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
    const e = [[C * E, C * F, D], [A * F + B * E * D, A * E - B * F * D, B * C], [B * F - A * E * D, B * E + A * F * D, A * C]].map(m => Math.abs(m[0]) * h[0] + Math.abs(m[1]) * h[1] + Math.abs(m[2]) * h[2]);
    top = Math.max(top, y + e[1]); if (y - e[1] > .35) continue; x0 = Math.min(x0, x - e[0]); x1 = Math.max(x1, x + e[0]); z0 = Math.min(z0, z - e[2]); z1 = Math.max(z1, z + e[2]);
  }
  const w = (x1 - x0) / 2, d = (z1 - z0) / 2, r = Math.max(.12, Math.min(w, d) * .92); f = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, r, l: Math.max(0, Math.max(w, d) - r), side: d > w, top }; prints.set(parts, f); return f;
}
// Semis du décor : familles [pièces, taille, liste de { x, y, z, a, s, sy, c1, c2 }]. La première partage la place avec les autres essences d'arbres.
function plant(map, hg, things, plats) {
  const r = mulberry(9), first = DECOR[map.decor][0], T = TREES[map.decor], wood = [[first[0], Math.max(14, first[1] - T.reduce((a, q) => a + q[1], 0))], ...T], tot = wood.reduce((a, q) => a + q[1], 0), all = [];
  const seed = (parts, n, rim, sc, tree) => {
    const f = footprint(parts), R = f.l + f.r, list = []; for (let i = 0; i < n; i++) {
      let x, z, t = 0; const s = sc + r() * .6; do { x = r() * 156 - 78; z = r() * 156 - 78; if (i < rim) { const e = (r() < .5 ? -1 : 1) * (75 + r() * 4); r() < .5 ? x = e : z = e; } }
      while (++t < 30 && (hyp(x, z) < 7 || things.some(o => hyp(o.x - x, o.z - z) < 3.5 + R) || plats.some(p => Math.abs(p.x - x) < p.w + 1.2 + R && Math.abs(p.z - z) < p.d + 1.2 + R) || i >= rim && all.some(o => hyp(o.x - x, o.z - z) < o.R + R * s + 1.1))); // toujours la place de passer entre deux obstacles
      if (t >= 30) continue; const o = { x, y: sampleHeight(hg, x, z) - .08, z, a: r() * TAU, s, sy: tree ? .85 + r() * .4 : 1, c1: r(), c2: r(), R: R * s }; list.push(o); all.push(o);
    } return { parts, tree, list };
  };
  return [...wood.map(([p, n]) => { const e = Math.round(44 * n / tot); return seed(p, n + e, e, .75, true); }), ...DECOR[map.decor].slice(1).map(([p, n]) => seed(p, n, 0, .75, false))];
}
// objets de la carte : [décalage x, décalage z, demi-longueur, rayon, hauteur]
const BODY = { chest: [[0, 0, .25, .48, 1.2]], shrine: [[0, 0, 0, .75, 3]], oven: [[0, 0, .45, .65, 1.6]], shop: [[0, .45, 1, .75, 2.9]], npc: [[0, 0, 0, .55, 2.6]], cage: [[0, 0, 0, 1, 2.6]], portal: [[-2.2, 0, 0, .55, 5], [2.2, 0, 0, .55, 5]] };
const GC = 4, GN = N / GC, gcell = v => clamp((v + HF) / GC | 0, 0, GN - 1);
function solidGrid(decor, things) {
  const cells = Array.from({ length: GN * GN }, () => []), add = o => { const m = o.l + o.r + 1; for (let i = gcell(o.x - m); i <= gcell(o.x + m); i++) for (let j = gcell(o.z - m); j <= gcell(o.z + m); j++) cells[i * GN + j].push(o); };
  const turn = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)];
  for (const { parts, list } of decor) { const f = footprint(parts); for (const o of list) { if (Math.max(Math.abs(o.x), Math.abs(o.z)) > LIM + 3) continue; const [dx, dz] = turn(f.x * o.s, f.z * o.s, o.a), [ux, uz] = f.side ? turn(0, 1, o.a) : turn(1, 0, o.a); add({ x: o.x + dx, z: o.z + dz, ux, uz, l: f.l * o.s, r: f.r * o.s, y: o.y, top: o.y + f.top * o.s * o.sy, hop: 1 }); } }
  for (const t of things) for (const [x, z, l, r, h] of BODY[t.k] || []) { const a = t.a || 0, [dx, dz] = turn(x, z, a), [ux, uz] = turn(1, 0, a); add({ x: t.x + dx, z: t.z + dz, ux, uz, l, r, y: t.y, top: t.y + h, t }); }
  return cells;
}
const HIT = { x: 0, z: 0, d: 0 }; // normale et distance au bord, réutilisées à chaque test
function solidHit(o, x, z, pad) { const px = x - o.x, pz = z - o.z, k = clamp(px * o.ux + pz * o.uz, -o.l, o.l), dx = px - o.ux * k, dz = pz - o.uz * k, R = o.r + pad, q = dx * dx + dz * dz; if (q >= R * R) return false; const d = Math.sqrt(q); if (d > 1e-4) { HIT.x = dx / d; HIT.z = dz / d; } else { HIT.x = -o.uz; HIT.z = o.ux; } HIT.d = R - d; return true; }

/* ---------- partie ---------- */
const HOOKS = ['burst', 'txt', 'sfx', 'banner', 'shake', 'attack', 'piece', 'synergy', 'relic', 'floor', 'over', 'weapon', 'hurt', 'choice', 'pet', 'down', 'mate', 'fallen', 'got'];
function createSim(opts) {
  const R = mulberry((opts.seed ^ 0x5bd1e995) || 1), rnd = (a = 1, b) => b === undefined ? R() * a : a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)];
  let on = {}; for (const h of HOOKS) on[h] = opts.hooks?.[h] || (() => {});
  // co : partie à deux. L'hôte fait vivre les ennemis ; l'invité les reçoit, et lui envoie ses dégâts. Chacun calcule sa propre poule.
  // Dès que l'un des deux choisit une amélioration, la partie s'arrête chez les deux (stuck) jusqu'à ce que chacun ait fini.
  let co = opts.duo ? { host: opts.duo === 'host', mate: null, out: [], hits: new Map(), by: new Map(), dead: new Set(), fid: 0, rv: 0, bothT: 0, age: 0, gap: .08, asked: -1 } : null, gh = false;
  const guest = () => co !== null && !co.host, going = () => G.state === 'play' || co !== null && G.state === 'choice', stuck = () => co !== null && (G.state === 'choice' || !!co.mate?.busy), ask = (...m) => { co.out.push(m); }, beg = (...m) => { const k = m.join(); if (co.last === k && G.T - co.lastT < 1) return; co.last = k; co.lastT = G.T; ask(...m); }, // beg : demande de l'invité, pas répétée à chaque appui
    say = (sfx, ...b) => { on.sfx(sfx); on.banner(...b); if (co && co.host) ask('say', sfx, ...b); };
  const needPiece = opts.needPiece || (() => false);
  const G = { state: 'play', foes: [], shots: [], bad: [], zones: [], falls: [], rings: [], loot: [], arcs: [], beams: [], things: [], S: {}, P: null, pl: null, world: null, boss: null, portalOpen: false, portalSeen: false, near: null, T: 0, choice: null, guard: null, pets: [], cages: [0, 0], inp: { x: 0, z: 0, jump: 0 }, autoJump: false, rhythm: false, procs: 0, bossProcs: 0, dmgBy: {}, rarities: [0, 0, 0, 0, 0] };
  let S, P, pl, W, M, H, PV, fx = {}, foes = G.foes, spawnAcc = 0, eliteT = 0, swarmT = 0, endT = 0, pend = 0, hazardT = 3, secT = 0, magT = 0, uid = 1;
  const cells = Array.from({ length: 1764 }, () => []);
  const F = k => fx[k] || 0, terr = (x, z) => sampleHeight(W.hg, x, z), eterr = (x, z) => sampleHeight(W.eg, x, z);
  const waves = () => P.mode === 'vagues', mins = () => waves() ? BAL.waves.minutes(Math.max(1, P.wave)) : P.tot / 60, mt = k => co && co.mate ? co.mate[k] || 0 : 0, hard = () => (1 + (S.curse + mt('curse')) * BAL.curse.foe) * BAL.enemy.difficulty * BAL.diffs[P.diff].foe * (BAL.maps[P.map] || 1) * (1 + P.foe + mt('foe')) * (waves() ? BAL.waves.foe(P.wave) : 1), floorK = k => waves() ? 1 : BAL.floors[P.stage - 1][k], armor = () => Math.min(BAL.caps.armor, S.armor);
  const mkW = (id, d = 1) => ({ id, lvl: 1, d, cd: 1, q: 0, r: 1, t: .3 });
  const inMud = (x, z) => W.muds.length && W.mud[clamp(z + HF | 0, 0, N - 1) * N + clamp(x + HF | 0, 0, N - 1)];
  const floorTime = () => waves() ? Infinity : BAL.floors[P.stage - 1].time + 25 * (F('sablier') + mt('sab'));

  function boot() {
    const extra = { mode: '', wave: 0, wt: 0, wl: 0, wn: 0, up: {}, perm: [], want: '', rp: 0, boost: '', x2: 0, x2u: 0, again: 0, down: null, ko: '', co: 0, diff: opts.diff ?? 1, foe: 0, vuln: 0, pacts: [], pets: [] };
    if (opts.run) P = Object.assign(opts.run, { ...extra, ...opts.run });
    else P = { v: 1, hero: opts.hero, map: opts.map, stage: 1, el: 0, tot: 0, lvl: 1, xp: 0, gold: 0, earned: 0, kills: 0, wk: {}, weapons: [mkW(HERO[opts.hero].w)], tomes: {}, relics: {}, bonus: {}, syn: {}, hp: 1, opened: 0, rr: 0, joker: 0, reborn: 0, muesli: 0, used: [], seed: opts.seed, bossDead: false, bosses: 0, pieces: [], ...extra, mode: opts.mode || '', up: { ...opts.up }, perm: [...opts.perm || []], want: WEAPONS[opts.want] ? opts.want : '', boost: opts.boost || '' };
    G.P = P; H = HERO[P.hero]; M = MAP[P.map]; PV = BAL.passive[P.hero];
    if (waves()) { if (P.wl > 0 || P.wn > 0) P.wave--; P.wl = P.wn = 0; P.wt = P.wave ? BAL.waves.rest : BAL.waves.first; } // une vague interrompue est rejouée
    if (co) P.co = 1; else if (P.ko) { P.down = P.ko; P.ko = ''; } // partie à deux reprise seul
    enterFloor(!opts.run); if (P.down) G.state = 'down'; // partie quittée pendant l'offre de seconde chance
  }
  const LISTS = ['shots', 'bad', 'zones', 'falls', 'rings', 'arcs', 'beams', 'pets'];
  const body = x => ({ x, y: terr(x, 0) + .1, z: 0, vx: 0, vy: 0, vz: 0, dir: 0, g: true, jumps: 0, inv: 1.5, sh: S.shield, shT: 0, still: 0, walk: 0, sq: 0, hits: 0, calm: 0, steam: 0, knit: 1, knitT: 0, scare: false, co: 0 });
  function enterFloor(fresh) {
    const pieces = waves() ? [] : HEROES.filter(h => h.quest && h.quest[0] === P.map && needPiece(h.id, P.stage - 1)).map(h => ({ hero: h.id, i: P.stage - 1 }));
    W = G.world = makeWorld(M, P.seed, waves() ? BAL.floors.length : P.stage, pieces, !!P.co); G.things = W.things; G.things.forEach(t => { if (P.used.includes(t.id)) t.used = true; });
    foes = G.foes = []; for (const k of ['shots', 'bad', 'zones', 'falls', 'rings', 'loot', 'arcs', 'beams']) G[k] = [];
    G.boss = null; G.portalOpen = P.bossDead; G.portalSeen = false; G.near = null; G.guard = null; spawnAcc = 0; swarmT = 0; endT = 0; eliteT = 35; hazardT = 5;
    recompute(); if (fresh) P.hp = S.max;
    pl = G.pl = body(co ? co.host ? -1 : 1 : 0); G.pets = P.pets.map(mkPet); if (co) { co.by.clear(); co.dead.clear(); co.hits.clear(); co.rv = co.bothT = 0; if (co.mate) { for (const k of LISTS) if (k !== 'pets') co.mate.L[k] = []; Object.assign(co.mate, { x: -pl.x, z: 0, y: pl.y, ko: false }); } }
    grid(); on.floor(P.stage); if (waves()) on.banner('Vagues sans fin', 'Tiens le plus longtemps possible.', 3.5); else on.banner(`Étage ${P.stage}`, ['Survis jusqu’au boss, puis trouve le portail.', 'Même programme, en moins aimable.', 'Dernier étage. Le boss final arrive.'][P.stage - 1], 3.5);
  }
  function recompute() {
    S = G.S = {}; for (const k in STATS) S[k] = 0;
    const add = (m, n = 1) => { for (const k in m) S[k] += m[k] * n; };
    add(H.base); for (const k in P.up) S[k] += BAL.shop.up[k] * P.up[k]; for (const id of P.perm) for (const [k, v] of Object.entries(BAL.achat.perm[id] || {})) if (k in S) S[k] += v; add(P.bonus); add(BAL.diffs[P.diff].m); for (const k in P.tomes) S[k] += P.tomes[k].v; fx = G.fx = {};
    for (const i in P.relics) { const r = RELICS[i]; add(r.m, P.relics[i]); if (r.fx) fx[r.fx] = P.relics[i]; }
    if (P.hero === 'kung') S.crit += PV.crit; if (P.hero === 'capitaine') S.gold += PV.gold;
    S.xp += M.mod.xp || 0; S.gold += M.mod.gold || 0; for (const k of ['xp', 'gold', 'luck']) S[k] += Math.max(0, S.curse) * BAL.curse[k];
    S.max = Math.round(BAL.hero.hp + S.hp + P.muesli); if (P.hp > S.max) P.hp = S.max;
    for (const w of P.weapons) { const [t, n] = WEAPONS[w.id].syn; if (!P.syn[w.id] && w.lvl >= BAL.synergy.weaponLvl && (P.tomes[t]?.l || 0) >= BAL.synergy.tomeLvl) { P.syn[w.id] = 1; if (quiet) continue; on.synergy(w.id); on.sfx('syn'); on.banner(n, `Synergie découverte : ${WEAPONS[w.id].n} + ${STATS[t][3]}`, 3.5); } }
  }
  // Aperçu d'un choix : on l'applique à une copie de la partie, avec les vrais calculs du moteur, puis on remet tout en place.
  let quiet = false;
  function snap() {
    const w = {}, m = Math.max(.25, 1 + S.dmg + (M.mod.dmg || 0)); for (const q of P.weapons) { const s = wstat(q), D = WEAPONS[q.id]; w[q.id] = { lvl: q.lvl, d: s.d * m * (P.syn[q.id] ? 1 + BAL.synergy.dmg * (F('recette') ? 2 : 1) : 1), rate: q.cd * haste() / D.cd, q: s.q, size: q.r * s.k }; }
    return { S: { ...S }, w, syn: { ...P.syn }, fx: { ...fx }, chest: chestCost(), rerolls: rerollsLeft(), foe: hard() / BAL.enemy.difficulty, vuln: 1 + P.vuln };
  }
  function preview(i) {
    const c = G.choice, o = c?.opts[i]; if (!o) return null; const P0 = P, S0 = S, fx0 = fx, a = snap(), inc = (r, n) => { P.relics[r] = (P.relics[r] || 0) + n; if (P.relics[r] <= 0) delete P.relics[r]; }; let b; quiet = true;
    try {
      P = G.P = JSON.parse(JSON.stringify(P0));
      if (o.apply) o.apply(); else if (c.type === 'relic') inc(o.id, -1); else if (c.type === 'burn') { inc(o.id, -1); inc(c.copy.i, 1); } else inc(o.id, 1);
      recompute(); b = snap();
    } finally { P = G.P = P0; S = G.S = S0; fx = G.fx = fx0; quiet = false; }
    return c.type === 'relic' ? { a: b, b: a } : { a, b }; // une relique de coffre est déjà acquise quand la carte s'affiche
  }
  const need = () => BAL.xp.need(P.lvl);
  function heal(v) { if (P.ko) return; P.hp = Math.min(S.max, P.hp + v); }
  function gainXp(v) {
    P.xp += v * Math.max(.2, 1 + S.xp); let up = 0; while (P.xp >= need()) { P.xp -= need(); P.lvl++; up++; }
    if (up) { if (F('pansement')) heal(15 * F('pansement') * up); pend += up; on.sfx('lvl'); on.burst(pl.x, pl.y + 1, pl.z, '#ffd23f', 18, 6); shove(pl.x, pl.z, 5, 7); }
  }
  function finish(win, cause) { if (G.state === 'over') return; G.state = 'over'; G.win = win; G.cause = cause; on.sfx(win ? 'win' : 'lose'); on.over(win, cause); }
  // récompenses de pub : la seconde chance et les drops doublés, une fois par partie
  function again() { if (G.state !== 'down') return false; const A = BAL.ads.again; P.again = 1; P.down = null; P.hp = S.max * A.hp; pl.inv = A.inv; G.state = 'play'; G.bad.length = 0; shove(pl.x, pl.z, A.push, 20); on.sfx('syn'); on.burst(pl.x, pl.y + 1, pl.z, '#ffd23f', 40, 9); on.banner('Seconde chance !', 'Tu repars avec la moitié de tes PV.', 2.5); return true; }
  function giveUp() { if (G.state !== 'down') return; const c = P.down; P.down = null; finish(false, c); }
  const xpOn = () => P.boost === 'xp' && P.tot < BAL.ads.xpTime;
  function doubleDrops() { if (P.x2u || G.state === 'over') return false; P.x2u = 1; P.x2 = BAL.ads.drops.time; on.sfx('syn'); on.banner('Drops doublés !', `Expérience et or ×${BAL.ads.drops.mult} pendant ${P.x2} secondes.`, 2.5); return true; }
  const proc = () => { if (gh) return; G.procs++; if (G.boss) G.bossProcs++; };

  function hurt(d, src, cause) {
    if (pl.inv > 0 || P.ko || G.state !== 'play') return;
    if (R() < Math.min(BAL.caps.dodge, S.dodge)) { on.txt(pl.x, pl.y + 2.2, pl.z, 'Raté !', '#8fe3ff', 16); pl.inv = .25; return; }
    if (P.hero === 'mamie' && pl.knit > 0) { pl.knit--; pl.inv = .6; proc(); on.txt(pl.x, pl.y + 2.2, pl.z, 'Tricoté !', '#ff9ac8', 20); on.burst(pl.x, pl.y + 1, pl.z, '#ff9ac8', 16, 6); on.sfx('clang'); return; }
    d *= (1 - armor()) * (1 + P.vuln); let ab = 0; if (pl.sh > 0) { ab = Math.min(pl.sh, d); pl.sh -= ab; d -= ab; }
    if (ab >= .5) { on.txt(pl.x - .5, pl.y + 2.5, pl.z, 'Bouclier −' + Math.round(ab), '#6fd0ff', 19); on.sfx('block'); } if (d >= .5) on.txt(pl.x + .5, pl.y + 2, pl.z, '−' + Math.round(d), '#ff5a4a', 25);
    pl.shT = 5; pl.calm = 0; P.hp -= d; pl.inv = BAL.hero.invuln; if (d > 0) { on.shake(.3); on.sfx('hurt'); on.hurt(d); }
    if (P.hero === 'minute') pl.steam += PV.perHurt;
    if (S.thorn && src) dmg(src, S.thorn, { kb: 1, fx: 1 });
    if (F('pet')) { shove(pl.x, pl.z, 6, 12); on.burst(pl.x, pl.y, pl.z, '#b7e34a', 20, 8); }
    if (P.hp > 0) return;
    if (P.hero === 'phenix' && !P.reborn) { P.reborn = 1; P.hp = S.max * PV.hp; pl.inv = 3; proc(); on.banner('Renaissance !', 'Le dimanche ne fait que commencer.', 2.5); on.shake(1); boom(pl.x, pl.y, pl.z, PV.r, PV.boom + P.lvl * 8, '#ff8a2a', { kb: 4, fx: 1 }); }
    else if (F('joker') > P.joker) { P.joker++; P.hp = S.max / 2; pl.inv = 3; on.banner('Joker !', 'Belle-maman te relève.', 2.5); shove(pl.x, pl.z, 9, 20); }
    else if (co) { P.hp = 0; P.ko = cause; co.rv = 0; on.sfx('lose'); on.burst(pl.x, pl.y + 1, pl.z, '#fff3d6', 30, 7); on.fallen(cause); on.banner('Plumée !', 'Ton ami peut te relever en restant à côté de toi.', 4); }
    else { P.hp = 0; if (opts.second && !P.again) { P.down = cause; G.state = 'down'; on.sfx('lose'); on.down(cause); } else finish(false, cause); }
  }

  /* ---------- dégâts ---------- */
  const cell = v => clamp((v + 84) / 4 | 0, 0, 41);
  const busy = []; // cases occupées : on ne vide que celles-là
  function grid() { for (const c of busy) c.length = 0; busy.length = 0; for (const e of foes) { const c = cells[cell(e.x) * 42 + cell(e.z)]; if (!c.length) busy.push(c); c.push(e); } }
  function around(x, z, r, fn) {
    const m = r + 3, a = cell(x - m), b = cell(x + m), c = cell(z - m), d = cell(z + m);
    for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const l = cells[i * 42 + j]; for (let k = 0; k < l.length; k++) { const e = l[k]; if (e.hp > 0) { const X = e.x - x, Z = e.z - z, Q = r + e.r; if (X * X + Z * Z > Q * Q * 1.0001) continue; const q = hyp(X, Z); if (q < Q) fn(e, q); } } }
  }
  function targets(n, r, x = pl.x, z = pl.z) { const a = []; around(x, z, r, (e, d) => a.push([d, e])); a.sort((p, q) => p[0] - q[0]); const o = []; for (let i = 0; i < n && i < a.length; i++) o.push(a[i][1]); return o; }
  const push = (e, f, x = pl.x, z = pl.z) => { if (e.boss) return; const d = hyp(e.x - x, e.z - z) || 1; if (e.elite) f *= .35; e.kx += (e.x - x) / d * f; e.kz += (e.z - z) / d * f; };
  const shove = (x, z, r, f) => around(x, z, r, e => push(e, f, x, z));
  function mult(e, w) {
    let m = Math.max(.25, 1 + S.dmg + (M.mod.dmg || 0));
    if (w && P.syn[w]) m *= 1 + BAL.synergy.dmg * (F('recette') ? 2 : 1);
    if (F('canape') && pl.still > .4) m *= 1 + F('canape'); if (F('vol') && !pl.g) m *= 1 + .5 * F('vol');
    if (F('sangfroid') && P.hp < S.max / 2) m *= 1 + .45 * F('sangfroid'); if (F('elan') && pl.still === 0) m *= 1 + .5 * F('elan') * Math.min(1, S.spd + .5);
    if (F('riche')) m *= 1 + Math.min(.6, Math.floor(P.gold / BAL.gold.rich) / 100) * F('riche');
    if (F('chasse') && (e.elite || e.boss)) m *= 1 + .35 * F('chasse'); if (F('frais') && e.hp >= e.max) m *= 1 + .6 * F('frais');
    if (P.hero === 'disco' && G.rhythm) { m *= 1 + PV.dmg; proc(); }
    else if (P.hero === 'cosmo' && !pl.g) { m *= 1 + PV.air; proc(); }
    else if (P.hero === 'capitaine' && P.gold >= PV.per) { m *= 1 + Math.min(PV.max, Math.floor(P.gold / PV.per) / 100); proc(); }
    else if (P.hero === 'phenix' && P.reborn) m *= 1 + PV.dmg;
    else if (P.hero === 'jeancoq' && e.doubt > G.T) m *= 1 + PV.vuln;
    else if (P.hero === 'prof' && w) { // marques : une par arme différente
      const k = e.mk || (e.mk = {}); k[w] = G.T + PV.dur; let n = 0; for (const i in k) if (k[i] > G.T) n++; e.marks = Math.min(PV.max, n); m *= 1 + PV.perMark * e.marks; proc();
    }
    return m;
  }
  function dmg(e, base, o = {}) {
    if (gh || e.hp <= 0 || e.born > 0) return;
    let d = base * mult(e, o.w), cr = 0, c = S.crit + BAL.hero.critBase; while (c > 0 && cr < 3 && R() < c) { d *= BAL.hero.critMult + S.critd; cr++; c -= 1; }
    d *= rnd(.9, 1.1); if (e.boss) d /= 1 + P.lvl * BAL.boss.armorPerLvl;
    const by = o.w || o.src || 'autre'; G.dmgBy[by] = (G.dmgBy[by] || 0) + Math.min(d, e.hp);
    e.hp -= d; e.fl = .09; e.hk = .2; if (o.w) e.lw = o.w; if (guest()) { rep(e).d += d; if (e.boss && e.hp < 1) e.hp = 1; }
    if (cr || R() < .3) on.burst(e.x, e.y + e.h * .6, e.z, cr ? '#ffd23f' : '#ffffff', cr ? 5 : 2, 4);
    if (o.kb !== 0) push(e, (o.kb || .8) * 3.2 * (1 + S.kb), o.x ?? pl.x, o.z ?? pl.z);
    if (o.slow) e.slow = Math.max(e.slow, .5); if (o.stun && !e.boss) e.stun = Math.max(e.stun, o.stun);
    if (R() < S.steal * .5) heal(1); if (o.heal && R() < .12) heal(1);
    on.txt(e.x + rnd(-.4, .4), e.y + e.h, e.z, Math.max(1, Math.round(d)), cr ? (cr > 1 ? '#ff5a3c' : '#ffd23f') : '#ffffff', cr ? 30 : 21); on.sfx('hit');
    if (!o.fx) onHit(e, base, d, cr, o);
    if (F('couperet') && !e.elite && !e.boss && e.hp < e.max * .15 * F('couperet')) e.hp = 0;
    if (e.hp <= 0) kill(e);
  }
  function onHit(e, base, d, cr, o) { // effets déclenchés par un coup (jamais par un autre effet : pas de boucle)
    if (P.hero === 'rousse' && ++pl.hits % PV.hits === 0) { proc(); G.zones.push({ x: pl.x, z: pl.z, r: 1.1, boom: PV.r * (1 + S.size), t: 14, d: PV.dmg * (1 + P.lvl * .09), c: '#fff3d6', mine: .4, fx: 1, w: 'oeuf', egg: 1 }); if (e.boss || hyp(e.x - pl.x, e.z - pl.z) < 7) { const z = G.zones[G.zones.length - 1]; z.x = lerp(pl.x, e.x, .7); z.z = lerp(pl.z, e.z, .7); } }
    if (P.hero === 'baronne' && ++pl.hits % PV.hits === 0) { proc(); heal(PV.heal); on.burst(pl.x, pl.y + 1, pl.z, '#ff3b4c', 3, 3); }
    if (P.hero === 'roti' && R() < PV.chance) { proc(); e.dot = PV.dur; e.dd = base * PV.ratio; e.dc = '#ff6a2a'; e.dw = o.w; }
    if (P.hero === 'kung' && cr && e.hp > 0) { proc(); dmg(e, base * PV.ratio * BAL.hero.critMult, { fx: 1, kb: 0, w: o.w }); }
    if (F('orbe') && R() < .1 * F('orbe')) { G.beams.push({ a: [e.x, e.y + 9, e.z], b: [e.x, e.y + .5, e.z], w: .25, c: '#ffe04a', t: .14 }); dmg(e, 18 + P.lvl, { fx: 1, stun: 1.2, kb: 0 }); }
    if (F('froid') && R() < .06 * F('froid') && !e.boss) e.stun = 1;
    if (F('brule') && R() < .1 * F('brule')) { e.dot = 3; e.dd = base * .5; e.dc = '#ff6a2a'; e.dw = o.w; }
    if (F('poison') && R() < .08 * F('poison')) { e.dot = 5; e.dd = base * .4; e.dc = '#9be03a'; e.dw = o.w; }
  }
  function kill(e, far) { // far : achevé par l'ami. Le butin tombe pour les deux, l'élimination compte pour ceux qui l'ont touché.
    if (e.dead || gh) return; e.dead = true; const own = !far || e.lw; if (own) { P.kills++; if (e.lw) P.wk[e.lw] = (P.wk[e.lw] || 0) + 1; } if (guest() && !far) { rep(e).k = 1; co.dead.add(e.id); }
    on.burst(e.x, e.y + e.h * .4, e.z, e.boss ? '#ffd23f' : '#fff3d6', e.boss ? 60 : e.elite ? 24 : 6, e.boss ? 14 : 6); on.sfx(e.boss ? 'bossdie' : e.elite ? 'elite' : 'pop');
    if (e.boss) { const o = foes.find(q => q.boss && q !== e && q.hp > 0); if (!o) return bossDown(e); G.boss = o; on.shake(.7); for (let i = 0; i < 8; i++) drop(e.x + rnd(-2, 2), e.y, e.z + rnd(-2, 2), 1, Math.ceil((4 + P.stage * 3) * Math.max(.3, 1 + S.gold))); return on.banner('Et d’un !', 'Il en reste un.', 2.5); }
    const g = Math.max(.3, 1 + S.gold); drop(e.x, e.y, e.z, 0, e.xp);
    if (R() < BAL.gold.mob) drop(e.x, e.y, e.z, 1, Math.ceil((1 + mins() * BAL.gold.perMin) * g)); if (R() < BAL.drops.heal) drop(e.x, e.y, e.z, 2, BAL.drops.healValue); if (R() < BAL.drops.magnet) drop(e.x, e.y, e.z, 3, 0);
    if (e.elite) { G.things.push({ k: 'chest', x: e.x, z: e.z, y: eterr(e.x, e.z), free: true, id: -uid++ }); for (let i = 0; i < 6; i++) drop(e.x + rnd(-1.5, 1.5), e.y, e.z + rnd(-1.5, 1.5), 1, Math.ceil(2 * g)); }
    if (!own) return;
    if (F('popcorn') && R() < .08 * F('popcorn')) boom(e.x, e.y, e.z, 2.8, 16 + P.lvl * 2, '#ffe9a0', { fx: 1 });
    if (F('coquille') && P.kills % 15 === 0) pl.sh = Math.min(S.shield + 40, pl.sh + 3 * F('coquille'));
    if (F('muesli') && P.kills % 40 === 0) { P.muesli += F('muesli'); S.max += F('muesli'); }
    if (F('meteo') && P.kills % 25 === 0) G.falls.push({ x: e.x, z: e.z, t: .6, d: 40 + P.lvl * 3, r: 3.4, sh: 'ball', c: '#ff7a3a', fx: 1 });
  }
  function drop(x, y, z, k, v) { if (k < 2) v *= 1 + (P.x2 > 0 ? BAL.ads.drops.mult - 1 : 0) + ((k ? P.boost === 'or' : xpOn()) ? BAL.ads.boost - 1 : 0); if (co && k < 2) { v *= k ? BAL.coop.gold : BAL.coop.xp; if (k) v = Math.floor(v) + (R() < v % 1 ? 1 : 0); if (!v) return; } if (G.loot.length > 380 && k === 0) { const l = G.loot[R() * G.loot.length | 0]; if (l.k === 0) { l.v += v; return; } } G.loot.push({ x, y: y + .5, z, k, v, vy: 5, m: false }); }
  function boom(x, y, z, r, d, c, o = {}) { around(x, z, r, e => dmg(e, d, { x, z, ...o })); on.burst(x, y + .4, z, c, 14, r * 3); G.rings.push({ x, y, z, r: .3, max: r, sp: r * 6, c }); on.sfx('boom'); }

  /* ---------- armes ---------- */
  const mechQ = { proj: 1, homing: 1, bounce: 1, boom: 1, chain: 1, lob: 1, rain: 1, mine: 1, orbit: 1, radial: 2, drone: 0, pool: 0, tornado: 1 };
  function wstat(w) {
    const D = WEAPONS[w.id], sy = P.syn[w.id] ? (F('recette') ? 2 : 1) : 0, sz = 1 + S.size + sy * BAL.synergy.size;
    return { d: D.d * w.d * (1 + (w.lvl - 1) * .06), r: (D.r || 1) * w.r * sz, q: Math.max(1, Math.floor(D.q + w.q + S.qty + sy * BAL.synergy.extra * (mechQ[D.k] || 0))), sp: (D.sp || 0) * (1 + S.pspd), life: (D.life || 0) * (1 + S.dur), k: sz };
  }
  const haste = () => { let c = Math.max(.35, 1 + S.cd); if (P.hero === 'colonel') c += Math.min(PV.max, Math.floor(pl.calm / PV.every) * PV.step); if (P.hero === 'mouillee' && pl.scare) c += PV.cd; return c; };
  function fire(w, dt) {
    const D = WEAPONS[w.id]; w.t -= dt * w.cd * haste(); if (D.k === 'drone') w.a = (w.a || 0) + dt * 1.6; if (w.t > 0) return;
    const s = wstat(w), id = w.id, ang = e => Math.atan2(e.x - pl.x, e.z - pl.z);
    const shoot = (dx, dz, dy, e = {}) => G.shots.push({ x: pl.x, y: pl.y + 1.1, z: pl.z, vx: dx * s.sp, vy: dy * s.sp, vz: dz * s.sp, t: 1.5 * (1 + S.dur * .5), r: s.r, d: s.d, pi: D.pi || 0, sh: D.sh, c: D.c, hit: new Set(), kb: D.kb, fr: D.freeze, heal: D.heal, dice: D.dice, home: D.k === 'homing', bn: D.k === 'bounce', bm: D.k === 'boom' ? .5 : 0, w: id, ...e });
    let tg = null; const aim = (r, n = 1) => tg = targets(n, r), rise = (e, y = 1.1) => (e.y + e.h * .5 - pl.y - y) / (hyp(e.x - pl.x, e.z - pl.z) || 1);
    switch (D.k) {
      case 'swing': { aim(s.r + 1); if (!tg.length) return; const a0 = ang(tg[0]); for (let i = 0; i < Math.min(s.q, 6); i++) G.arcs.push({ a: a0 + (i % 2 ? PI : 0) + (i >> 1) * 1.2, arc: D.arc, r: s.r, c: D.c, t: .2, d: i * .09, dm: s.d, kb: D.kb, w: id }); break; }
      case 'proj': { aim(20, s.q); if (!tg.length) return; for (let i = 0; i < s.q; i++) { const e = D.spread ? tg[0] : tg[i % tg.length], a = ang(e) + (D.spread ? (i / (s.q - 1 || 1) - .5) * D.spread : Math.floor(i / tg.length) * .12); shoot(Math.sin(a), Math.cos(a), rise(e)); } break; }
      case 'homing': case 'bounce': { aim(18, s.q); if (!tg.length) return; for (let i = 0; i < s.q; i++) { const e = tg[i % tg.length], a = ang(e) + (D.k === 'homing' ? rnd(-1, 1) : 0); shoot(Math.sin(a), Math.cos(a), rise(e)); } break; }
      case 'boom': { aim(16, s.q); if (!tg.length) return; for (let i = 0; i < s.q; i++) { const a = ang(tg[i % tg.length]) + (i >= tg.length ? i * .5 : 0); shoot(Math.sin(a), Math.cos(a), 0, { pi: 99, t: 3 }); } break; }
      case 'radial': { aim(12); if (!tg.length) return; const o = rnd(.5); for (let i = 0; i < s.q; i++) { const a = i / s.q * TAU + o; shoot(Math.sin(a), Math.cos(a), 0); } break; }
      case 'chain': { aim(s.r); if (!tg.length) return; let p = [pl.x, pl.y + 1.2, pl.z], cur = tg[0]; const done = new Set(); for (let i = 0; i < s.q + 1 && cur; i++) { done.add(cur); const q = [cur.x, cur.y + cur.h * .5, cur.z]; G.beams.push({ a: p, b: q, w: .13, c: D.c, t: .15 }); dmg(cur, s.d, { kb: .4, w: id }); p = q; cur = targets(12, 6.5, cur.x, cur.z).find(e => !done.has(e)); } break; }
      case 'beam': { aim(s.r); if (!tg.length) return; const a0 = ang(tg[0]), ww = D.w * s.k; for (let i = 0; i < s.q; i++) { const a = a0 + (i ? Math.ceil(i / 2) * (i % 2 ? .4 : -.4) : 0), dx = Math.sin(a), dz = Math.cos(a); around(pl.x, pl.z, s.r, e => { const ex = e.x - pl.x, ez = e.z - pl.z, t = ex * dx + ez * dz; if (t > -.5 && Math.abs(ex * dz - ez * dx) < ww + e.r) dmg(e, s.d, { kb: D.kb, w: id }); }); const ex = pl.x + dx * s.r, ez = pl.z + dz * s.r; G.beams.push({ a: [pl.x, pl.y + 1, pl.z], b: [ex, Math.max(pl.y + 1, terr(ex, ez) + .6), ez], w: ww * .7, c: D.c, t: .16 }); } break; }
      case 'pool': { aim(D.far ? 14 : 11, 14); if (!tg.length) return; for (let i = 0; i < s.q; i++) { const e = i ? pick(tg) : tg[D.far ? tg.length >> 1 : 0]; G.zones.push({ x: e.x, z: e.z, r: s.r, t: s.life, d: s.d, c: D.c, tk: 0, slow: D.slow, pull: D.pull, w: id }); } break; }
      case 'trail': { if (!pl.g) return; for (let i = 0; i < Math.min(s.q, 4); i++) { const a = pl.dir + PI + (i ? (i % 2 ? .9 : -.9) : 0), q = i ? s.r : .2; G.zones.push({ x: pl.x + Math.sin(a) * q, z: pl.z + Math.cos(a) * q, r: s.r * .8, t: s.life, d: s.d, c: D.c, tk: 0, fire: 1, w: id }); } break; }
      case 'tornado': { const near = targets(6, 15); for (let i = 0; i < s.q; i++) { const e = near.length ? pick(near) : null, a = e ? ang(e) : rnd(TAU), v = D.sp * (1 + S.pspd); G.zones.push({ x: pl.x, z: pl.z, r: s.r, t: s.life, d: s.d, c: D.c, tk: 0, vx: Math.sin(a) * v, vz: Math.cos(a) * v, tor: 1, w: id }); } break; }
      case 'aura': around(pl.x, pl.z, s.r * (1 + (s.q - 1) * .08), e => dmg(e, s.d * (1 + (s.q - 1) * .2), { kb: .25, w: id })); break;
      case 'orbit': { const q = Math.min(12, s.q); for (let i = 0; i < q; i++) { const a = G.T * 2.6 * (1 + S.pspd * .4) + i / q * TAU; around(pl.x + Math.sin(a) * s.r, pl.z + Math.cos(a) * s.r, s.k, e => dmg(e, s.d, { kb: 1, w: id })); } break; }
      case 'rain': { aim(15, 30); if (!tg.length) return; if (D.one) tg.sort((a, b) => b.hp - a.hp); for (let i = 0; i < s.q; i++) { const e = D.one ? tg[i % tg.length] : pick(tg); G.falls.push({ x: e.x, z: e.z, t: .55 + i * .08, d: s.d, r: s.r, sh: D.one ? 'hay' : 'ball', c: D.c, st: D.stun, w: id }); } break; }
      case 'lob': { aim(13, 10); if (!tg.length) return; for (let i = 0; i < s.q; i++) { const e = i ? pick(tg) : tg[0], tt = .65; G.shots.push({ x: pl.x, y: pl.y + 1.2, z: pl.z, vx: (e.x - pl.x) / tt, vz: (e.z - pl.z) / tt, vy: (terr(e.x, e.z) - pl.y - 1.2) / tt + 11 * tt, gy: 22, t: tt, r: 0, d: s.d, lob: s.r, pool: D.pool ? D.pool * (1 + S.dur) : 0, sh: 'lob', c: D.c, w: id }); } break; }
      case 'mine': for (let i = 0; i < s.q; i++) { const a = rnd(TAU), q = i ? rnd(1, 3) : 0; G.zones.push({ x: pl.x + Math.sin(a) * q, z: pl.z + Math.cos(a) * q, r: 1.1, boom: s.r, t: s.life, d: s.d, c: D.c, mine: .5, w: id }); } if (G.zones.length > 90) G.zones.splice(0, G.zones.length - 90); break;
      case 'nova': { aim(s.r); if (!tg.length) return; for (let i = 0; i < Math.min(s.q, 5); i++) G.rings.push({ x: pl.x, y: pl.y, z: pl.z, r: .5 - i * 2.4, max: s.r, sp: 16, c: D.c, d: s.d, kb: D.kb, hit: new Set(), w: id }); break; }
      case 'drone': { aim(16, s.q); if (!tg.length) return; for (let i = 0; i < s.q; i++) { const e = tg[i % tg.length], x = pl.x + Math.sin(w.a) * 1.7, z = pl.z + Math.cos(w.a) * 1.7, d = hyp(e.x - x, e.z - z) || 1; shoot((e.x - x) / d, (e.z - z) / d, (e.y + e.h * .5 - pl.y - 2.2) / d, { x, z, y: pl.y + 2.2 }); } break; }
    }
    on.weapon(D.k); on.attack(id, tg && tg[0] ? ang(tg[0]) : pl.dir, clamp(D.cd / (w.cd * haste()) * .8, .15, .38));
    w.t = D.cd; if (P.hero === 'poulpoule' && !w.echo && R() < PV.chance) { w.echo = 1; w.t = Math.min(.12, D.cd); proc(); } else w.echo = 0;
  }

  /* ---------- familiers ---------- */
  const mkPet = (q, i) => ({ q, i, x: pl.x - .8 + i * 1.6, y: pl.y, z: pl.z + 1.2, t: rnd(.5, 1), h: rnd(2, 4), face: 0, hop: 0, ph: i * 2 });
  const petPow = q => (1 + P.lvl * BAL.pets.perLvl) * (1 + (q.l - 1) * BAL.pets.perUp);
  function adopt() { // au-delà de deux, le nouveau venu renforce le moins expérimenté
    const free = Object.keys(PETS).filter(k => !P.pets.some(q => q.k === k)); let q, up = P.pets.length >= BAL.pets.max;
    if (up) { q = P.pets.reduce((a, b) => b.l < a.l ? b : a); q.l++; } else { q = { k: pick(free), l: 1 }; P.pets.push(q); G.pets.push(mkPet(q, G.pets.length)); }
    on.sfx('free'); on.pet(q.k, q.l); on.banner(up ? `${PETS[q.k].n} passe niveau ${q.l} !` : `${PETS[q.k].n} te suit !`, up ? 'Le poussin libéré lui a appris des choses.' : PETS[q.k].t, 3.5);
  }
  function petsTick(dt) {
    for (const p of G.pets) {
      const K = BAL.pets.kinds[p.q.k], pow = petPow(p.q), a = pl.dir + PI + (p.i ? .75 : -.75), tx = pl.x + Math.sin(a) * 1.9, tz = pl.z + Math.cos(a) * 1.9, d = hyp(tx - p.x, tz - p.z), v = Math.min(d * 5, 13) * dt;
      if (d > 18) { p.x = tx; p.z = tz; p.y = pl.y; } else if (d > .12) { p.x += (tx - p.x) / d * Math.min(d, v); p.z += (tz - p.z) / d * Math.min(d, v); p.face = Math.atan2(tx - p.x, tz - p.z); }
      p.run = d > .5; p.ph += dt * (p.run ? 13 : 3); p.hop = Math.max(0, p.hop - dt * 3); let f = terr(p.x, p.z); if (pl.y > f + 1) for (const q of W.plats) if (Math.abs(p.x - q.x) < q.w && Math.abs(p.z - q.z) < q.d && q.top > f) f = q.top; p.y += clamp(f - p.y, -12 * dt, 12 * dt);
      if (K.every && (p.h -= dt) < 0) {
        p.h = K.every; if (K.heal && P.hp < S.max) { heal(K.heal * (1 + (p.q.l - 1) * BAL.pets.perUp)); on.burst(pl.x, pl.y + 1, pl.z, '#7dff9a', 6, 3); p.hop = 1; }
        if (K.gold) { const g = Math.ceil(K.gold * p.q.l * (1 + mins() * .2) * Math.max(.3, 1 + S.gold)); P.gold += g; P.earned += g; on.txt(p.x, p.y + 1.4, p.z, '+' + g, '#ffd23f', 18); on.sfx('coin'); p.hop = 1; }
      }
      if (K.reach && !gh) for (const l of G.loot) if (!l.m && hyp(l.x - p.x, l.z - p.z) < K.reach) l.m = true;
      if ((p.t -= dt) > 0) continue; const e = targets(1, 13, p.x, p.z)[0]; if (!e) { p.t = .15; continue; } p.t = K.cd; p.hop = 1; p.face = Math.atan2(e.x - p.x, e.z - p.z);
      const q = hyp(e.x - p.x, e.z - p.z) || 1, sp = 19; G.shots.push({ x: p.x, y: p.y + .7, z: p.z, vx: (e.x - p.x) / q * sp, vz: (e.z - p.z) / q * sp, vy: (e.y + e.h * .5 - p.y - .7) / q * sp, t: 1, r: .4, d: K.d * pow, pi: 0, sh: 'ball', c: PETS[p.q.k].c, hit: new Set(), kb: .5, fr: K.stun, bo: K.r, fx: 1, src: 'familier' }); on.sfx('piou');
    }
  }
  // sauvetage : la cage encaisse un nombre de coups limité pendant que les ennemis affluent
  function startGuard(t) { if (guest()) return beg('guard', t.id); openGuard(t); }
  function openGuard(t) { const C = BAL.cage; t.busy = true; G.near = null; G.guard = { t: C.time, hp: C.hits * (co ? BAL.coop.rate : 1), max: C.hits * (co ? BAL.coop.rate : 1), x: t.x, y: t.y, z: t.z, cage: t, w: .4, fl: 0 }; on.sfx('horn'); on.banner('Protège le poussin !', `La serrure cède dans ${C.time} secondes.`, 3); }
  function guardTick(dt) {
    const g = G.guard; if (!g) return; g.t -= dt; g.fl -= dt; if (guest()) return; const C = BAL.cage;
    if (g.t > 1 && (g.w -= dt) < 0) { g.w = C.every; const n = C.wave + P.stage - 1, av = BAL.enemy.slots.filter(s => s.from <= mins()).length, a0 = rnd(TAU); for (let i = 0; i < n; i++) { const a = a0 + rnd(-.7, .7) + (i % 2 ? PI : 0), d = rnd(13, 17); spawn(Math.floor(R() ** 1.6 * av), { x: g.x + Math.sin(a) * d, z: g.z + Math.cos(a) * d, guard: 1 }); } }
    if (g.hp > 0 && g.t > 0) return; if (co) ask('cage', g.hp > 0 ? 1 : 0); endGuard();
  }
  function endGuard() {
    const g = G.guard; use(g.cage); G.guard = null; on.burst(g.x, g.y + 1, g.z, g.hp > 0 ? '#ffe04a' : '#8a7a70', 40, 9); for (const e of foes) e.gd = 0;
    G.cages[g.hp > 0 ? 0 : 1]++; if (g.hp > 0) { shove(g.x, g.z, 9, 16); adopt(); } else { on.sfx('lose1'); on.banner('Poussin emporté…', 'La cage n’a pas tenu. Il en reste peut-être une autre.', 3.5); }
  }

  /* ---------- ennemis ---------- */
  function spawn(slot, o = {}) {
    if (guest()) return; const E = BAL.enemy, D = E.slots[slot], m = mins(); let x = o.x, z = o.z;
    if (x === undefined) for (let t = 0, c = lead(); t < 8; t++) { const a = rnd(TAU), d = rnd(21, 30); x = c.x + Math.sin(a) * d; z = c.z + Math.cos(a) * d; if (Math.abs(x) < LIM && Math.abs(z) < LIM) break; }
    x = clamp(x, -LIM, LIM); z = clamp(z, -LIM, LIM); const id = co ? newId() : 0, sc = o.elite ? 2 : co ? size(id) : rnd(.9, 1.12), hp = D.hp * E.hpScale(m) * hard() * floorK('hp') * (o.elite ? E.elite.hp : E.mob.hp) * (o.hp || 1) * (co ? BAL.coop.hp : 1);
    const e = mob(slot, x, z, sc, hp, o); foes.push(e); if (co) { e.id = id; e.sl = slot; co.by.set(id, e); }
  }
  // en duo, la taille d'un ennemi se déduit de son numéro : pas besoin de l'envoyer
  const size = id => .9 + .22 * (id * .618 % 1), newId = () => { do co.fid = (co.fid + 1) % 4096; while (co.by.has(co.fid)); return co.fid; };
  function mob(slot, x, z, sc, hp, o) {
    const E = BAL.enemy, D = E.slots[slot], m = mins();
    return { k: M.mobs[slot], x, z, y: eterr(x, z) + (D.fly || 0), hp, max: hp, v: D.v * rnd(.9, 1.1) * E.speedScale(m) * (M.mod.speed || 1), d: D.d * E.dmgScale(m) * hard() * floorK('d') * (o.elite ? E.elite.d : E.mob.d), r: D.r * sc, h: 1.6 * sc, sc, elite: !!o.elite, xp: D.xp * (o.elite ? E.elite.xp : 1), kx: 0, kz: 0, stun: 0, slow: 0, fl: 0, dot: 0, ph: rnd(6), fly: D.fly || 0, shoot: D.shoot ? rnd(1, 3) : 0, born: .25, face: 0, hk: 0, bt: -1, gd: o.guard || (G.guard && !o.elite && R() < BAL.cage.lure ? 1 : 0), gt: 0 };
  }
  // Mode Vagues : repos, puis une vague à éliminer entièrement, et ainsi de suite sans fin
  function nextWave() { if (!waves() || P.wt <= 0 || !going()) return false; if (guest()) { beg('wave', P.wave); return true; } P.wt = 0; P.wave++; P.wl = P.wn = Math.round(BAL.waves.count(P.wave) * (co ? BAL.coop.rate : 1)); spawnAcc = 0; const n = waveHorn(P.wn); for (let i = 0; i < n; i++) spawn(Math.floor(R() * slotsNow()), { elite: true }); return true; }
  function waveHorn(k) { const n = BAL.waves.elites(P.wave); on.sfx('horn'); on.banner(`Vague ${P.wave}`, P.wave % 5 ? `${k + n} ennemis.` : `Vague d’élite : ${n} colosses !`, 2.5); return n; }
  const slotsNow = () => BAL.enemy.slots.filter(s => s.from <= mins()).length;
  function waveDirector(dt) {
    const W0 = BAL.waves; P.el += dt; if (P.wt > 0) { const t = P.wt; P.wt -= dt; if (P.wt <= 0) { P.wt = t; nextWave(); } else if (t > 3 && P.wt <= 3) on.sfx('clang'); return; }
    if (P.wl > 0) { spawnAcc += dt * W0.rate(P.wave); while (spawnAcc > 1 && P.wl > 0) { spawnAcc--; if (foes.length >= (co ? BAL.coop.cap : W0.cap)) break; spawn(Math.floor(R() ** 1.25 * slotsNow())); P.wl--; } return; }
    if (foes.some(e => e.hp > 0) || G.guard) return; // vague terminée
    P.wn = 0; P.wt = W0.rest; waveEnd();
  }
  function waveEnd() {
    const W0 = BAL.waves; heal(S.max * W0.heal); for (const l of G.loot) l.m = true; on.sfx('win'); const re = P.wave % W0.restock === 0;
    if (re) for (const k in W0.back) for (const t of G.things.filter(t => t.k === k && t.used && t.id >= 0).sort(() => R() - .5).slice(0, W0.back[k])) { t.used = false; t.p = 0; t.no = t.skip = t.offer = t.items = undefined; P.used.splice(P.used.indexOf(t.id), 1); }
    on.banner(`Vague ${P.wave} terminée !`, re ? 'De nouveaux coffres sont apparus.' : `${W0.rest} secondes pour souffler.`, 3); on.pet();
  }
  function director(dt) {
    if (guest()) { P.el += dt; if (P.wt > 0) P.wt = Math.max(.01, P.wt - dt); return; }
    if (waves()) { waveDirector(dt); return; }
    const E = BAL.enemy, F0 = BAL.floors[P.stage - 1], before = P.el; P.el += dt; const m = mins(), left = floorTime() - P.el;
    for (const t of E.swarm.at) if (before < t && P.el >= t) { swarmT = E.swarm.dur; say('horn', 'Panique !', 'Ils arrivent de partout.', 3); }
    if (!P.bossDead && !G.boss && P.el >= F0.boss) summonBoss();
    if (G.portalOpen && left < 30 && left + dt >= 30) { say('horn', '30 secondes !', 'Trouve le portail.', 3); }
    if (left <= 0 && endT <= 0) { on.banner('', '', 0); return finish(false, 'temps'); }
    let rate = E.rate(m) * (1 + (S.curse + mt('curse')) * BAL.curse.rate) * (co ? BAL.coop.rate : 1), cap = E.cap(m); if (G.boss) rate *= BAL.boss.minionRate; else if (G.portalOpen) rate *= E.afterBoss; if (swarmT > 0) { swarmT -= dt; rate *= E.swarm.rate; cap = E.swarm.cap; } if (co) cap = Math.min(BAL.coop.cap, cap * BAL.coop.rate);
    if (endT > 0) rate = 0; spawnAcc += dt * rate; const av = E.slots.filter(s => s.from <= m).length;
    while (spawnAcc > 1) { spawnAcc--; if (foes.length < cap) spawn(Math.floor(R() ** 1.25 * av)); }
    if (!G.boss && endT <= 0 && (eliteT -= dt) < 0) { eliteT = E.elite.every / (M.mod.elite || 1) / (co ? BAL.coop.rate : 1); spawn(Math.floor(R() * av), { elite: true }); say('', '', 'Un ennemi d’élite approche.', 2); }
    if (M.mod.hazard && (hazardT -= dt) < 0) { hazardT = M.mod.hazard * rnd(.7, 1.2); for (const q of co ? alive() : [pl]) threat('falls', { x: q.x + q.vx * .6 + rnd(-3, 3), z: q.z + q.vz * .6 + rnd(-3, 3), t: 1.3, d: 9 * E.dmgScale(m), r: 2.4, sh: 'ball', c: '#ff5a2a', foe: 1, cause: 'une boulette brûlante' }); }
  }
  function enemies(dt) {
    const far = guest(); for (const e of foes) {
      if (e.hp <= 0) continue; if (e.born > 0) e.born -= dt; e.fl -= dt; e.hk = Math.max(0, e.hk - dt); e.bt -= dt;
      if (e.dot > 0) { const b = Math.floor(e.dot * 2); e.dot -= dt; if (Math.floor(e.dot * 2) < b) { on.burst(e.x, e.y + e.h * .6, e.z, e.dc, 2, 2); dmg(e, e.dd, { fx: 1, kb: 0, w: e.dw }); if (e.hp <= 0) continue; } }
      if (far) { follow(e, dt); continue; } if (e.boss) { bossAI(e, dt); continue; }
      const gd = e.gd ? G.guard : null, tg = prey(e.x, e.z); let dx = (gd || tg).x - e.x, dz = (gd || tg).z - e.z, d = hyp(dx, dz) || 1;
      if (d > 46 && !e.elite) { const a = Math.atan2(tg.vx, tg.vz) + rnd(-1, 1), q = rnd(22, 28); e.x = clamp(tg.x + Math.sin(a) * q, -LIM, LIM); e.z = clamp(tg.z + Math.cos(a) * q, -LIM, LIM); e.y = eterr(e.x, e.z); continue; }
      dx /= d; dz /= d; let v = e.v; if (e.stun > 0) { e.stun -= dt; v = 0; } if (e.slow > 0) { e.slow -= dt; v *= .5; } if (!e.fly && inMud(e.x, e.z)) v *= .65;
      if (e.shoot && v) { if (d < 11) v *= .15; if (d < 15 && (e.shoot -= dt) < 0) { e.shoot = 3.2; threat('bad', { x: e.x, y: e.y + .9, z: e.z, vx: dx * 8, vz: dz * 8, t: 3, r: .4, d: e.d, k: e.k }); } }
      let sx = 0, sz = 0; const l = cells[cell(e.x) * 42 + cell(e.z)];
      for (let i = 0, n = Math.min(l.length, 8); i < n; i++) { const o = l[(i + (e.ph * 7 | 0)) % l.length]; if (o === e) continue; const ox = e.x - o.x, oz = e.z - o.z, q = ox * ox + oz * oz, rr = (e.r + o.r) * .95; if (q < rr * rr && q > .0001) { const w = Math.sqrt(q); sx += ox / w * (rr - w); sz += oz / w * (rr - w); } }
      e.x = clamp(e.x + (dx * v + e.kx) * dt + sx * .3, -LIM - 2, LIM + 2); e.z = clamp(e.z + (dz * v + e.kz) * dt + sz * .3, -LIM - 2, LIM + 2);
      for (const o of solids(e.x, e.z)) if (e.y < o.top && e.y > o.y - 2 && !gone(o) && solidHit(o, e.x, e.z, Math.min(.6, e.r * BAL.solid.foe))) { // il contourne, et garde le même côté jusqu'au bout
        const q = dx * HIT.x + dz * HIT.z, c = dx * -HIT.z + dz * HIT.x, k = q < -.2 ? v * dt * .8 : 0; if (!(e.sdT > G.T)) e.sd = c > .02 || c > -.02 && e.ph % 2 < 1 ? 1 : -1; e.sdT = G.T + .5; const w = k * e.sd; e.x += HIT.x * HIT.d - HIT.z * w; e.z += HIT.z * HIT.d + HIT.x * w;
      }
      const f = Math.exp(-7 * dt); e.kx *= f; e.kz *= f; const g = eterr(e.x, e.z) + e.fly; e.y += clamp(g - e.y, -10 * dt, 7 * dt); e.face = Math.atan2(dx, dz); e.ph += dt * (4 + v);
      if (gd) { if (d < e.r + 1.3 && e.stun <= 0 && e.born <= 0 && (e.gt -= dt) < 0) { e.gt = 1.1; e.bt = .28; gd.hp -= e.elite ? 3 : 1; gd.fl = .15; on.sfx('cage'); on.burst(gd.x, gd.y + 1, gd.z, '#ffb84a', 4, 4); } }
      if (gd || tg !== pl) { dx = pl.x - e.x; dz = pl.z - e.z; d = hyp(dx, dz) || 1; } touch(e, d);
    }
    let n = 0; for (const e of foes) if (e.hp > 0) foes[n++] = e; else if (co) co.by.delete(e.id); foes.length = n;
  }
  const touch = (e, d) => { if (d < e.r + .5 && Math.abs(e.y - e.fly - pl.y) < 1.25 * e.sc && e.stun <= 0 && e.born <= 0) { if (!(e.bt > -.35)) e.bt = .28; hurt(e.d, e, e.k); } };
  const press = (b, d = hyp(pl.x - b.x, pl.z - b.z)) => { if (d < b.r + .4 && pl.y - b.y < b.h * .8 && b.born <= 0) { if (b.bt < -.4) b.bt = .28; hurt(b.d, b, b.k); } };

  /* ---------- boss ---------- */
  function summonBoss() {
    const i = P.stage - 1; for (let k = 0, n = co ? BAL.coop.bosses : 1; k < n; k++) { const c = lead(), a = rnd(TAU), b = bossAt(clamp(c.x + Math.sin(a) * 15, -66, 66), clamp(c.z + Math.cos(a) * 15, -66, 66), BAL.boss.hp[i] * hard() * floorK('hp') * (co ? BAL.coop.boss : 1)); if (co) { b.id = newId(); co.by.set(b.id, b); b.ai = k; b.tm += k * .9; } }
  }
  function bossAt(x, z, hp) {
    const i = P.stage - 1, id = M.bosses[i], sc = [2, 2.2, 2.7][i], b = { k: id, boss: true, final: i === 2, n: BOSSES[id].n, x, z, y: eterr(x, z), hp, max: hp, v: BAL.boss.v[i] * (M.mod.speed || 1), d: BAL.boss.d[i] * hard() * floorK('d'), r: .85 * sc, h: 2.1 * sc, sc, kx: 0, kz: 0, stun: 0, slow: 0, fl: 0, dot: 0, ph: 0, born: .9, face: 0, hk: 0, bt: -1, st: 'walk', tm: 2.2, ai: 0, go: 0 };
    if (!G.boss) G.boss = b; foes.push(b); on.sfx('horn'); on.shake(.8); on.banner(co ? `${b.n} ×${BAL.coop.bosses}` : b.n, i === 2 ? 'Boss final. Abats-le avant la fin du temps.' : 'Saute par-dessus les ondes de choc !', 3.2); return b;
  }
  function bossAI(b, dt) {
    const tg = prey(b.x, b.z), atk = BOSSES[b.k].atk, dx = tg.x - b.x, dz = tg.z - b.z, d = hyp(dx, dz) || 1, rage = b.hp < b.max * BAL.boss.enrage, ang = rage ? BAL.boss.enrageSpeed : 1; b.tm -= dt; b.ph += dt * 5; b.rage = rage; if (b.st !== 'charge') b.face = Math.atan2(dx, dz);
    const move = (x, z, v) => { b.x = clamp(b.x + x * v * dt, -LIM, LIM); b.z = clamp(b.z + z * v * dt, -LIM, LIM); }, done = () => { b.st = 'walk'; b.tm = rnd(1.4, 2.3) / ang; b.go = 0; };
    if (b.st === 'walk') { if (d > 45) { b.x = tg.x - dx / d * 24; b.z = tg.z - dz / d * 24; } if (d > 2) move(dx / d, dz / d, b.v * ang); if (b.tm < 0) { b.st = atk[b.ai++ % atk.length]; b.tm = { charge: .75, ring: .65, radial: .6, rain: .4, summon: .5 }[b.st]; b.go = 0; } }
    else if (b.tm < 0) {
      if (b.st === 'charge') { if (!b.go) { b.go = 1; b.tm = .85; b.cx = dx / d; b.cz = dz / d; b.face = Math.atan2(dx, dz); } else done(); }
      else if (b.st === 'ring') { threat('rings', { x: b.x, y: b.y, z: b.z, r: 1, max: 20, sp: 10, c: '#ff5a3c', foe: b.d, k: b.k }); on.shake(.5); on.sfx('boom'); on.burst(b.x, b.y, b.z, '#ffd9a0', 20, 9); if (++b.go > (b.hp < b.max * .5 ? 2 : 1)) done(); else b.tm = .9; }
      else if (b.st === 'radial') { burstOf(b.x, b.y, b.z, b.final ? 18 : 14, b.go, b.d * .75, b.k); if (co) ask('star', P.stage, r2(b.x), r2(b.y), r2(b.z), b.final ? 18 : 14, b.go, r2(b.d * .75), b.k); if (++b.go > 2) done(); else b.tm = .55; }
      else if (b.st === 'rain') { threat('falls', { x: tg.x + tg.vx * .5 + rnd(-1, 1), z: tg.z + tg.vz * .5 + rnd(-1, 1), t: 1, d: b.d, r: 2.6, sh: 'ball', c: '#ff5a3c', foe: 1, cause: b.k }); if (++b.go > 6) done(); else b.tm = .3; }
      else { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; spawn(b.final ? i % 2 : 0, { x: b.x + Math.sin(a) * 3.5, z: b.z + Math.cos(a) * 3.5 }); } done(); }
    } else if (b.st === 'charge' && b.go) { move(b.cx, b.cz, 17); if (R() < .5) on.burst(b.x, b.y, b.z, '#e8d0a0', 1, 3); }
    b.y += clamp(eterr(b.x, b.z) - b.y, -9 * dt, 9 * dt); press(b, tg === pl ? d : undefined);
  }
  const r2 = v => Math.round(v * 100) / 100;
  function burstOf(x, y, z, n, go, d, k) { for (let i = 0; i < n; i++) { const a = (i + go * .5) / n * TAU; G.bad.push({ x, y: y + 1.1, z, vx: Math.sin(a) * 7.5, vz: Math.cos(a) * 7.5, t: 4, r: .5, d, k }); } on.sfx('shoot'); }
  // attaque ennemie : l'hôte la fait aussi partir chez l'invité
  function threat(l, o) { G[l].push(o); if (co) { const q = { ...o }; for (const k in q) if (typeof q[k] === 'number') q[k] = r2(q[k]); ask('threat', P.stage, l, q); } }
  function bossDown(b) {
    G.boss = null; P.bossDead = true; if (co) for (const e of foes) e.dead = true; P.bosses++; on.sfx('win'); on.shake(1);
    for (const e of foes) if (!e.boss) { e.hp = 0; drop(e.x, e.y, e.z, 0, e.xp); on.burst(e.x, e.y + .5, e.z, '#fff', 3, 4); }
    for (const l of G.loot) l.m = true; G.bad = []; G.rings = G.rings.filter(r => !r.foe); G.falls = G.falls.filter(f => !f.foe);
    if (b.final) { endT = 3; pl.inv = 9; on.banner('Victoire !', b.n + ' est plié.', 4); return; }
    G.portalOpen = true; const g = Math.ceil((40 + P.stage * 30) * Math.max(.3, 1 + S.gold)); for (let i = 0; i < 10; i++) drop(b.x + rnd(-2, 2), b.y, b.z + rnd(-2, 2), 1, Math.ceil(g / 10));
    G.things.push({ k: 'chest', x: b.x, z: b.z, y: eterr(b.x, b.z), free: true, min: 2, id: -uid++ }); on.banner('Boss vaincu !', 'Un portail s’est ouvert quelque part. Trouve-le avant la fin du temps.', 4.5);
  }
  function nextFloor() { if (guest()) beg('next', P.stage); else moveTo(P.stage + 1, 1 + Math.floor(R() * 1e9)); }
  function moveTo(stage, seed) { P.stage = stage; P.el = 0; P.used = []; P.bossDead = false; P.seed = seed; if (P.ko) { P.ko = ''; P.hp = S.max * BAL.coop.revive.hp; } heal(S.max * .3); enterFloor(false); }

  /* ---------- objets de la carte ---------- */
  const chestCost = () => Math.round(BAL.gold.chestBase * BAL.gold.chestGrowth ** P.opened * (1 - Math.min(.6, .12 * F('promo'))));
  const use = t => { t.used = true; if (t.id >= 0 && (!co || G.things.includes(t))) P.used.push(t.id); if (G.near === t) G.near = null; };
  function openChest(t) { use(t); on.sfx('chest'); on.burst(t.x, t.y + 1, t.z, '#ffd23f', 24, 7); relicChoice(rollRelic(t.min || 0)); }
  function interact() {
    if (stuck()) return;
    const t = G.near; if (!t || G.state !== 'play' || P.ko) return;
    if (t.k === 'portal') nextFloor();
    else if (t.k === 'chest') { const c = chestCost(); if (!t.free) { if (P.gold < c) return; P.gold -= c; P.opened++; } openChest(t); }
    else if (t.k === 'cage') { if (!G.boss) startGuard(t); } else if (t.k === 'npc') npcChoice(t); else if (t.k === 'shop') shop(t); else if (t.k === 'oven') oven(t);
  }
  function mapThings(dt) {
    let best = 9; G.near = null; const see = F('boussole') ? BAL.portal.sightCompass : BAL.portal.sight;
    for (const t of G.things) {
      if (t.used || t.busy || t.k === 'cage' && G.guard) continue; const d = hyp(t.x - pl.x, t.z - pl.z), dy = Math.abs(t.y - pl.y);
      if (t.k === 'pot') { if (d < 1.5 && dy < 2) potBreak(t); else if (d < 14) for (const s of G.shots) if (hyp(s.x - t.x, s.z - t.z) < 1) { potBreak(t); break; } }
      else if (t.k === 'piece') { if (d < 1.9 && dy < 3) { use(t); P.pieces.push([t.hero, t.i]); on.sfx('chest'); on.burst(t.x, t.y + 1, t.z, '#6ff0ff', 40, 9); on.piece(t.hero, t.i); on.banner(HERO[t.hero].quest[1], `Pièce de quête de ${HERO[t.hero].n}`, 3); } }
      else if (t.k === 'shrine') { if (d < 3.2 && dy < 3) { t.p = (t.p || 0) + dt; if (t.p > 3.5) { use(t); on.sfx('lvl'); shrineChoice(); return; } } else if (t.p) t.p = Math.max(0, t.p - dt * .5); }
      else if (t.k === 'portal') { if (!G.portalSeen && d < see) { G.portalSeen = true; on.sfx('syn'); on.banner('Portail repéré !', G.portalOpen ? 'Il est ouvert. Fonce !' : 'Il s’ouvrira après le boss. Retiens l’endroit.', 3); } if (G.portalOpen && d < 4 && dy < 4 && d < best) { best = d; G.near = t; } }
      else { const D = t.k === 'chest' ? 2.4 : 3.2; if (d < D && dy < 3) { if (t.k === 'chest' && t.free) { openChest(t); return; } if (d < best) { best = d; G.near = t; } } }
    }
  }
  function potBreak(t) { use(t); on.burst(t.x, t.y + .5, t.z, '#d9a066', 12, 5); on.sfx('pot'); for (let i = 0; i < 3; i++) drop(t.x + rnd(-.8, .8), t.y, t.z + rnd(-.8, .8), 0, 1 + Math.floor(mins() / 3)); drop(t.x, t.y, t.z, 1, Math.ceil(3 * Math.max(.3, 1 + S.gold))); if (R() < .14) drop(t.x, t.y, t.z, 2, 25); }

  /* ---------- choix ---------- */
  function rar(bonus = 0) { const Q = BAL.rarity, l = Math.max(.3, 1 + S.luck * Q.luckGain + bonus), w = Q.weight.map((v, i) => v * l ** Q.luckExp[i]); let t = R() * w.reduce((a, b) => a + b); for (let i = 0; i < 5; i++) if ((t -= w[i]) < 0) return i; return 0; }
  function open(c) { G.choice = c; G.state = 'choice'; G.inp.jump = 0; on.choice(c); }
  function close() { G.choice = null; G.state = 'play'; const h = S.max; recompute(); if (S.max > h) P.hp += S.max - h; if (co && pend > 0) { pend--; levelChoice(); } } // à deux, les niveaux gagnés d'un coup se choisissent à la suite, sans relancer la partie entre deux
  const synHint = (w, t) => { const [k, n] = WEAPONS[w].syn; return k === t ? { w, t, n } : null; };
  // une statistique au plafond n'est plus proposée, sauf si son tome sert encore à une synergie
  const full = k => BAL.caps[k] && S[k] >= BAL.caps[k] - 1e-6 && !((P.tomes[k]?.l || 0) < BAL.synergy.tomeLvl && P.weapons.some(w => WEAPONS[w.id].syn[0] === k && !P.syn[w.id]));
  function npcChoice(t) {
    if (t.who === 'dindon') return open({ type: 'npc', t, opts: BAL.diffs.map((D, i) => ({ kind: 'd', id: i, n: D.n, r: i, tag: i === P.diff ? 'En ce moment' : 'Difficulté', d: DIFFT[i], c: DIFFC[i], off: i === P.diff, apply: () => { if (guest() && !quiet) { co.asked = i; ask('diff', i); } else P.diff = i; } })).filter(o => !o.off) });
    t.offer ||= PACTS.filter(q => !P.pacts.includes(q.id)).map(q => [R(), q]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(q => q[1]);
    open({ type: 'npc', t, opts: t.offer.map(q => ({ kind: 'p', id: q.id, n: q.n, r: 3, tag: 'Jusqu’à la fin', d: q.t, ic: q.ic, c: q.c, apply: () => { for (const k in q.m) P.bonus[k] = (P.bonus[k] || 0) + q.m[k]; if (q.hp) P.bonus.hp = (P.bonus.hp || 0) - Math.round(S.max * q.hp); P.vuln += q.vuln || 0; P.foe += q.foe || 0; P.pacts.push(q.id); } })) });
  }
  function offers() {
    const pool = [], have = P.weapons.map(w => w.id), tk = Object.keys(P.tomes), out = [], pw = BAL.rarity.power;
    P.weapons.forEach(w => pool.push(['wu', w, 1.5])); if (have.length < BAL.slots.weapons) for (const id in WEAPONS) if (!have.includes(id)) pool.push(['wn', id, id === P.want ? .13 * BAL.seek : .13]);
    tk.forEach(k => full(k) || pool.push(['t', k, 1.25])); if (tk.length < BAL.slots.tomes) for (const k in STATS) if (!P.tomes[k] && !full(k)) pool.push(['t', k, .22]);
    while (out.length < 3 && pool.length) {
      let t = R() * pool.reduce((a, p) => a + p[2], 0), i = 0; while (i < pool.length - 1 && (t -= pool[i][2]) > 0) i++;
      const [k, v] = pool.splice(i, 1)[0], r = rar(), m = pw[r]; G.rarities[r]++;
      if (k === 'wn') { const D = WEAPONS[v]; out.push({ kind: 'wn', id: v, n: D.n, r, tag: 'Nouvelle arme', d: D.t + (r ? ` Dégâts +${Math.round((m - 1) * 40)} %.` : ''), syn: tk.map(q => synHint(v, q)).find(Boolean), apply: () => P.weapons.push(mkW(v, 1 + (m - 1) * .4)) }); }
      else if (k === 'wu') {
        const D = WEAPONS[v.id], ch = [['d', .16, 'dégâts'], ['cd', .1, 'cadence'], ['r', .09, 'taille']], a = pick(ch), b = pick(ch.filter(c => c !== a)), q = r >= 3 || r === 2 && R() < .55, nq = r > 3 ? 2 : 1, L = [`+${Math.round(a[1] * m * 100)} % de ${a[2]}`]; if (r) L.push(`+${Math.round(b[1] * m * 50)} % de ${b[2]}`); if (q) L.push(`+${nq} projectile${nq > 1 ? 's' : ''}`);
        out.push({ kind: 'wu', id: v.id, n: D.n, r, tag: `Niveau ${v.lvl + 1}`, d: L.join(', ') + '.', syn: P.syn[v.id] ? null : tk.map(q => synHint(v.id, q)).find(Boolean), apply: () => { const w = P.weapons.find(q => q.id === v.id); w.lvl++; w[a[0]] *= 1 + a[1] * m; if (r) w[b[0]] *= 1 + b[1] * m * .5; if (q) w.q += nq; } });
      } else { const s = STATS[v], g = s[1] * m, o = P.tomes[v]; out.push({ kind: 't', id: v, n: s[3], r, tag: o ? `Niveau ${o.l + 1}` : 'Nouveau tome', d: fmtStat(v, g) + (v === 'curse' ? ' : ennemis plus nombreux et plus forts.' : '.'), syn: have.filter(w => !P.syn[w]).map(w => synHint(w, v)).find(Boolean), apply: () => { const q = P.tomes[v] || (P.tomes[v] = { l: 0, v: 0 }); q.l++; q.v += g; } }); }
    }
    return out;
  }
  const rerollsLeft = () => BAL.xp.rerolls + 2 * F('reroll') - P.rr;
  const rerollCost = () => rerollsLeft() > 0 ? 0 : Math.round(BAL.xp.paid.base * BAL.xp.paid.growth ** P.rp);
  function levelChoice() { open({ type: 'level', opts: offers(), left: rerollsLeft(), cost: rerollCost() }); }
  // conseil : l'intérêt d'une amélioration selon ton équipement, et la meilleure des trois
  function score(o) {
    const A = BAL.advice; let v = o.kind === 'wu' ? A.up : o.kind === 'wn' ? P.weapons.length < 3 ? A.first : A.fourth : A.stats[o.id] || 3; v *= BAL.rarity.power[o.r] ** .7;
    if (o.syn) v *= A.syn; if (o.kind === 't' && P.tomes[o.id] || o.kind === 'wu' && o.id === P.weapons[0].id) v *= A.again; return v;
  }
  function advise() { const c = G.choice; if (!c || c.type !== 'level' && c.type !== 'shrine') return -1; const l = c.opts.map(score); return l.indexOf(Math.max(...l)); }
  function shrineChoice() {
    const ks = Object.keys(STATS).filter(k => k !== 'curse' && k !== 'qty' && !full(k)).map(k => [R(), k]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(p => p[1]);
    open({ type: 'shrine', opts: ks.map(k => { const r = rar(BAL.rarity.shrineBonus), v = STATS[k][1] * .7 * BAL.rarity.power[r]; return { kind: 's', id: k, n: fmtStat(k, v), r, tag: 'Bonus', d: 'Jusqu’à la fin de la partie, sans prendre d’emplacement.', apply: () => P.bonus[k] = (P.bonus[k] || 0) + v }; }) });
  }
  function rollRelic(min = 0) { const r = Math.max(min, rar()); return pick(RELICS.filter(x => x.r === r && !(waves() && (x.fx === 'sablier' || x.fx === 'boussole')))); } // ces deux-là ne servent pas sans portail
  const give = r => { P.relics[r.i] = (P.relics[r.i] || 0) + 1; const h = S.max; recompute(); if (S.max > h) P.hp += S.max - h; on.relic(r.i); };
  const relicOpt = r => ({ kind: 'r', id: r.i, n: r.n, r: r.r, tag: 'Relique', d: r.t });
  const plain = opts.plain || (r => r.r < BAL.relicShow); // reliques annoncées sans arrêter la partie
  function relicChoice(r) { if (plain(r)) { const a = snap(); give(r); on.got(r, { a, b: snap() }); return; } give(r); open({ type: 'relic', opts: [relicOpt(r)] }); }
  function shop(t) { t.items ||= [0, 1, 2].map(() => { const r = rollRelic(); return { r, p: Math.round((BAL.gold.shopBase + r.r * BAL.gold.shopPerRarity) * (1 + P.opened * BAL.gold.shopGrowth)) }; }); open({ type: 'shop', t, opts: t.items.map(i => ({ ...relicOpt(i.r), price: i.p, sold: i.sold, off: i.sold || P.gold < i.p })) }); }
  const owned = () => Object.keys(P.relics).map(i => RELICS[i]);
  function oven(t) { const l = owned(), c = r => (r.r + 1) * BAL.gold.copyPerRarity; open({ type: 'oven', t, opts: l.filter(r => P.gold >= c(r) && l.some(o => o !== r && o.r === r.r)).map(r => ({ ...relicOpt(r), price: c(r), rel: r })) }); }
  function choose(i) {
    const c = G.choice; if (!c) return; const o = c.opts[i]; if (!o || o.off) return;
    if (c.type === 'shop') { const it = c.t.items[i]; P.gold -= it.p; it.sold = true; on.sfx('chest'); give(it.r); if (c.t.items.every(x => x.sold)) { use(c.t); return close(); } return shop(c.t); }
    if (c.type === 'oven') return open({ type: 'burn', t: c.t, copy: o.rel, price: o.price, opts: owned().filter(r => r !== o.rel && r.r === o.rel.r).map(r => ({ ...relicOpt(r), rel: r })) });
    if (c.type === 'burn') { P.gold -= c.price; if (--P.relics[o.rel.i] <= 0) delete P.relics[o.rel.i]; use(c.t); give(c.copy); on.sfx('chest'); close(); return on.banner('Ding !', `${c.copy.n} ×${P.relics[c.copy.i]}`, 2); }
    o.apply?.(); if (c.type === 'npc') { use(c.t); close(); on.sfx(o.kind === 'p' ? 'pact' : 'diff'); return on.banner(o.n, o.kind === 'p' ? 'C’est signé.' : o.d, 2.5); } close();
  }
  function skip() { const c = G.choice; if (!c) return; if (c.type === 'level') { P.gold += BAL.xp.skipGold; P.earned += BAL.xp.skipGold; } if (c.type !== 'relic') close(); else choose(0); }
  function reroll() { if (G.choice?.type !== 'level') return; const c = rerollCost(); if (P.gold < c) return; if (c) { P.gold -= c; P.rp++; } else P.rr++; levelChoice(); }

  const solids = (x, z) => W.solid[gcell(x) * GN + gcell(z)], gone = o => o.t && o.t.used && o.t.k !== 'shrine';
  /* ---------- joueur ---------- */
  function player(dt) {
    const B = BAL.hero, inp = co && P.ko ? { x: 0, z: 0, jump: 0 } : G.inp; let ix = inp.x, iz = inp.z, l = hyp(ix, iz); if (l > 1) { ix /= l; iz /= l; l = 1; }
    const wet = pl.g && inMud(pl.x, pl.z), v = B.speed * Math.max(.4, 1 + S.spd + (pl.scare ? PV.spd : 0)) * (wet ? .65 : 1), tx = ix * v, tz = iz * v, k = 1 - Math.exp(-(pl.g ? 14 * (M.mod.grip || 1) : 7) * dt); pl.vx += (tx - pl.vx) * k; pl.vz += (tz - pl.vz) * k; let wall = false;
    if (l > .1) { pl.still = 0; pl.dir = Math.atan2(tx, tz); pl.walk += dt * v * 1.7; } else pl.still += dt;
    const blocked = (x, z) => { for (const p of W.plats) if (Math.abs(x - p.x) < p.w + .3 && Math.abs(z - p.z) < p.d + .3 && pl.y < p.top - .6) return true; return false; };
    const mv = (dx, dz) => { const L = hyp(dx, dz); if (L < 1e-5) return; const nx = pl.x + dx, nz = pl.z + dz; if (Math.abs(nx) > LIM || Math.abs(nz) > LIM || blocked(nx, nz) || terr(nx + dx / L * .5, nz + dz / L * .5) - pl.y > .8) { wall = true; return; } pl.x = nx; pl.z = nz; };
    const ox = pl.x, oz = pl.z, near = solids(pl.x, pl.z); mv(pl.vx * dt, 0); mv(0, pl.vz * dt);
    for (let k = 0; k < 2; k++) for (const o of near) { // on glisse le long des obstacles ; ceux qui sont bas se sautent
      if (gone(o) || pl.y >= o.top - .5 || pl.y < o.y - 2 || !solidHit(o, pl.x, pl.z, BAL.solid.hero)) continue;
      const nx = pl.x + HIT.x * HIT.d, nz = pl.z + HIT.z * HIT.d, q = pl.vx * HIT.x + pl.vz * HIT.z; if (o.hop && o.top - pl.y < BAL.solid.hop && ix * HIT.x + iz * HIT.z < -.45) wall = true;
      if (blocked(nx, nz) || terr(nx, nz) - pl.y > .8) { pl.x = ox; pl.z = oz; } else { pl.x = nx; pl.z = nz; } if (q < 0) { pl.vx -= HIT.x * q; pl.vz -= HIT.z * q; }
    }
    if (wall && G.autoJump && pl.g && l > .5) inp.jump = .1; pl.wall = wall;
    const extra = F('djump') + (P.hero === 'cosmo' ? PV.jumps : 0);
    if (inp.jump > 0) { inp.jump -= dt; if (pl.g || pl.co > 0 || pl.jumps < extra) { if (!(pl.g || pl.co > 0)) { pl.jumps++; on.burst(pl.x, pl.y, pl.z, '#fff', 8, 4); } pl.vy = B.jump * Math.sqrt(1 + S.jump); pl.g = false; pl.co = 0; inp.jump = 0; pl.sq = -.25; on.sfx('jump'); } }
    let f = terr(pl.x, pl.z); for (const p of W.plats) if (Math.abs(pl.x - p.x) < p.w && Math.abs(pl.z - p.z) < p.d && pl.y >= p.top - .6 && p.top > f) f = p.top; for (const o of near) if (o.hop && o.r > .4 && o.top > f && pl.y >= o.top - .5 && !gone(o) && solidHit(o, pl.x, pl.z, 0)) f = o.top; pl.fl = f;
    if (pl.g) { if (pl.y - f > .7) { pl.g = false; pl.co = .1; pl.vy = 0; } else pl.y += clamp(f - pl.y, -14 * dt, 14 * dt); }
    else {
      pl.co -= dt; pl.vy -= B.gravity * (M.mod.grav || 1) * dt; pl.y += pl.vy * dt;
      if (pl.y <= f && pl.vy <= 0) {
        const hard = pl.vy < -5; pl.y = f; pl.g = true; pl.jumps = 0; pl.sq = .3; pl.vy = 0;
        if (hard && F('atterri')) boom(pl.x, pl.y, pl.z, 3.6, 14 * F('atterri') + P.lvl, '#e8d0a0', { kb: 3, fx: 1 });
        if (hard && P.hero === 'cosmo') { proc(); boom(pl.x, pl.y, pl.z, PV.r, PV.land + P.lvl * 2, '#6fff9a', { kb: 2, fx: 1, w: 'ovni' }); }
      } else if (pl.y < f) pl.y = f;
    }
    pl.sq *= Math.exp(-10 * dt); pl.inv -= dt; heal(S.regen * dt); if ((pl.shT -= dt) < 0 && pl.sh < S.shield) pl.sh = Math.min(S.shield, pl.sh + S.shield * dt * .4);
  }
  function passive(dt) { // passifs liés au temps ou à la proximité
    pl.calm += dt;
    if (P.hero === 'colonel' && pl.calm >= PV.every && targets(1, 14).length) proc();
    if (P.hero === 'minute' && (pl.steam += dt) >= PV.every) { pl.steam = 0; if (targets(1, PV.r).length) proc(); G.rings.push({ x: pl.x, y: pl.y, z: pl.z, r: .5, max: PV.r * (1 + S.size), sp: 18, c: '#ffffff', d: PV.dmg * (1 + P.lvl * .09), kb: 3, hit: new Set(), w: 'vapeur', fx: 1 }); on.sfx('steam'); on.burst(pl.x, pl.y + 1.5, pl.z, '#ffffff', 16, 6); }
    if (P.hero === 'jeancoq' && (pl.steam += dt) >= PV.every) { // le doute est posé avant l'onde : le chant en profite aussi
      pl.steam = 0; const r = PV.r * (1 + S.size); let n = 0; around(pl.x, pl.z, r, e => { e.doubt = G.T + PV.dur; if (e.boss || n < 3) { n++; on.txt(e.x, e.y + e.h + .7, e.z, ['Un coq ?', 'Hein ?!', 'Mais… c’est un…'][n % 3], '#ffe04a', 20); } }); if (n) proc();
      G.rings.push({ x: pl.x, y: pl.y, z: pl.z, r: .5, max: r, sp: 20, c: '#ffe04a', d: PV.dmg * (1 + P.lvl * .09), kb: 2, hit: new Set(), w: 'cocorico', fx: 1 }); on.sfx('coq'); on.txt(pl.x, pl.y + 2.9, pl.z, 'COCORICO !', '#ff5a4a', 26);
    }
    if (P.hero === 'mamie' && pl.knit < PV.max && (pl.knitT += dt) > PV.every) { pl.knitT = 0; pl.knit++; }
    if (P.hero === 'mouillee') { const s = targets(1, PV.r).length > 0; if (s) proc(); pl.scare = s; }
    G.rhythm = P.hero === 'disco' && G.T % PV.cycle < PV.on;
  }

  /* ---------- pas de simulation ---------- */
  const keep = (a, f) => { let n = 0; for (let i = 0; i < a.length; i++) if (f(a[i])) a[n++] = a[i]; a.length = n; };
  function tick(dt) {
    if (!going() || stuck()) return; const bx = xpOn(); G.T += dt; P.tot += dt; if (bx && !xpOn()) on.banner('', 'Fin du bonus d’expérience.', 2.5); if (P.x2 > 0) P.x2 = Math.max(0, P.x2 - dt); if (endT > 0 && (endT -= dt) <= 0) return finish(true, null);
    if (co) { together(dt); if (!going()) return; }
    player(dt); grid(); director(dt); if (!going()) return; if (co) ghost(dt); if (!P.ko) { passive(dt); for (const w of P.weapons) fire(w, dt); petsTick(dt); } guardTick(dt);
    if ((secT += dt) > 1) { secT -= 1; for (let i = 0; i < F('faucheuse'); i++) { const e = targets(5, 14).find(e => !e.elite && !e.boss); if (e) { G.beams.push({ a: [e.x, e.y + 5, e.z], b: [e.x, e.y, e.z], w: .2, c: '#b35be0', t: .2 }); e.hp = 0; kill(e); } } if (F('salaire') && Math.floor(P.tot) % 2 === 0) { P.gold += F('salaire'); P.earned += F('salaire'); } }
    if (F('aimant') && (magT += dt) > 25) { magT = 0; for (const l of G.loot) if (l.k === 0) l.m = true; }
    combat(dt); enemies(dt); if (!going() || P.ko) return; loot(dt); if (G.state !== 'play') return; mapThings(dt); if (pend > 0 && G.state === 'play') { pend--; levelChoice(); }
  }
  function combat(dt) { // coups, tirs, flaques, chutes et ondes, y compris ceux des ennemis
    for (const a of G.arcs) { if (a.d > 0) { a.d -= dt; continue; } if (!a.h) { a.h = 1; around(pl.x, pl.z, a.r, e => { let q = Math.atan2(e.x - pl.x, e.z - pl.z) - a.a; q = Math.abs(Math.atan2(Math.sin(q), Math.cos(q))); if (q < a.arc / 2 + .25) dmg(e, a.dm, { kb: a.kb, w: a.w }); }); } a.t -= dt; } keep(G.arcs, a => a.t > 0);
    for (const s of G.shots) {
      s.t -= dt;
      if (s.home) { const e = targets(1, 14, s.x, s.z)[0]; if (e) { const d = hyp(e.x - s.x, e.z - s.z) || 1, v = WEAPONS[s.w].sp * (1 + S.pspd) * 1.1, k = 1 - Math.exp(-7 * dt); s.vx += ((e.x - s.x) / d * v - s.vx) * k; s.vz += ((e.z - s.z) / d * v - s.vz) * k; s.vy += ((e.y + e.h * .5 - s.y) * 4 - s.vy) * k; } }
      if (s.bm) { s.bm -= dt; if (s.bm <= 0) { if (!s.back) { s.back = 1; s.hit.clear(); } s.bm = -1; const d = hyp(pl.x - s.x, pl.z - s.z) || 1, v = 17 * (1 + S.pspd), k = 1 - Math.exp(-13 * dt); s.vx = lerp(s.vx, (pl.x - s.x) / d * v, k); s.vz = lerp(s.vz, (pl.z - s.z) / d * v, k); s.vy = (pl.y + 1 - s.y) * 3; if (d < 1.4) s.t = 0; } }
      if (s.gy) s.vy -= s.gy * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; const g = terr(s.x, s.z) + .6; if (!s.lob && s.y < g) s.y = g;
      if (s.lob) { if (s.t <= 0) { if (s.pool) G.zones.push({ x: s.x, z: s.z, r: s.lob, t: s.pool, d: s.d, c: s.c, tk: 0, w: s.w }); else boom(s.x, s.y, s.z, s.lob, s.d, s.c, { w: s.w }); } continue; }
      around(s.x, s.z, s.r, e => {
        if (s.t <= 0 || s.hit.has(e) || s.y < e.y - 1 || s.y > e.y + e.h + 1) return; s.hit.add(e); dmg(e, s.d * (s.dice ? 1 + (R() * 6 | 0) * .5 : 1), { kb: s.kb, x: s.x - s.vx, z: s.z - s.vz, stun: s.fr, heal: s.heal, w: s.w, fx: s.fx, src: s.src }); if (s.bo) { boom(s.x, s.y, s.z, s.bo, s.d, s.c, { fx: 1, src: s.src }); s.t = 0; }
        if (s.bn) { const n = targets(8, 9, s.x, s.z).find(o => !s.hit.has(o)); if (n) { const d = hyp(n.x - s.x, n.z - s.z) || 1, v = hyp(s.vx, s.vz); s.vx = (n.x - s.x) / d * v; s.vz = (n.z - s.z) / d * v; s.vy = (n.y + n.h * .5 - s.y) / d * v; } } if (s.pi-- <= 0) s.t = 0;
      });
    } keep(G.shots, s => s.t > 0);
    for (const b of G.bad) { b.t -= dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y += clamp(terr(b.x, b.z) + .9 - b.y, -6 * dt, 9 * dt); if (hyp(b.x - pl.x, b.z - pl.z) < b.r + .4 && b.y > pl.y - .3 && b.y < pl.y + 2) { hurt(b.d, null, b.k); b.t = 0; } } keep(G.bad, b => b.t > 0);
    for (const z of G.zones) {
      z.t -= dt;
      if (z.mine !== undefined) { z.mine -= dt; if (z.mine < 0) { let h = false; around(z.x, z.z, z.r, () => h = true); if (h || z.t <= 0) { boom(z.x, terr(z.x, z.z), z.z, z.boom, z.d, z.c, { kb: 2, w: z.w, fx: z.fx }); z.t = 0; } } continue; }
      if (z.tor && gh) { z.x += z.vx * dt; z.z += z.vz * dt; } else if (z.tor) { z.x += z.vx * dt; z.z += z.vz * dt; if (Math.abs(z.x) > LIM) z.vx *= -1; if (Math.abs(z.z) > LIM) z.vz *= -1; around(z.x, z.z, z.r, e => { if (!e.boss && !e.elite) { e.kx += z.vx * dt * 8; e.kz += z.vz * dt * 8; } }); }
      if (z.pull && !gh) around(z.x, z.z, z.r * 1.7, (e, d) => { if (e.boss) return; const q = d || 1, k = e.elite ? .3 : 1; if (guest()) { const f = z.pull * dt * k * Math.min(1, d) * 7; e.kx += (z.x - e.x) / q * f; e.kz += (z.z - e.z) / q * f; return; } e.x += (z.x - e.x) / q * z.pull * dt * k * Math.min(1, d); e.z += (z.z - e.z) / q * z.pull * dt * k * Math.min(1, d); });
      if ((z.tk -= dt) < 0) { z.tk = .4; around(z.x, z.z, z.r, e => dmg(e, z.d, { kb: 0, slow: z.slow, w: z.w })); }
    } keep(G.zones, z => z.t > 0);
    for (const f of G.falls) { f.t -= dt; if (f.t <= 0) { const y = terr(f.x, f.z); if (f.foe) { on.burst(f.x, y, f.z, f.c, 14, 7); on.sfx('boom'); if (hyp(f.x - pl.x, f.z - pl.z) < f.r && pl.y - y < 2) hurt(f.d, null, f.cause); } else boom(f.x, y, f.z, f.r, f.d, f.c, { stun: f.st, w: f.w, fx: f.fx }); on.shake(.15); } } keep(G.falls, f => f.t > 0);
    for (const r of G.rings) { const o = r.r; r.r += r.sp * dt; if (r.d) around(r.x, r.z, Math.max(0, Math.min(r.r, r.max)), e => { if (!r.hit.has(e)) { r.hit.add(e); dmg(e, r.d, { kb: r.kb, x: r.x, z: r.z, w: r.w, fx: r.fx }); } }); if (r.foe) { const d = hyp(pl.x - r.x, pl.z - r.z); if (d > o - .5 && d < r.r + .3 && pl.y - terr(pl.x, pl.z) < .75) hurt(r.foe, null, r.k); } } keep(G.rings, r => r.r < r.max);
    for (const b of G.beams) b.t -= dt; keep(G.beams, b => b.t > 0);
  }
  function loot(dt) {
    const mr = BAL.hero.pickup * (1 + S.mag);
    for (const l of G.loot) {
      const dx = pl.x - l.x, dy = pl.y + .8 - l.y, dz = pl.z - l.z, d = hyp(dx, dz); if (!l.m && d < mr && Math.abs(dy) < 4) l.m = true;
      if (l.m) {
        l.s = Math.min(34, (l.s || 5) + 40 * dt); const q = hyp(d, dy) || 1, st = Math.min(q, l.s * dt); l.x += dx / q * st; l.y += dy / q * st; l.z += dz / q * st;
        if (q < 1) { l.got = true; if (l.k === 0) { gainXp(l.v); on.sfx('gem'); } else if (l.k === 1) { P.gold += l.v; P.earned += l.v; on.sfx('coin'); } else if (l.k === 2) { heal(l.v); on.sfx('lvl'); } else { for (const o of G.loot) if (o.k === 0) o.m = true; on.sfx('chest'); } }
      } else { l.vy -= 20 * dt; l.y += l.vy * dt; const g = eterr(l.x, l.z) + .4; if (l.y < g) { l.y = g; l.vy = 0; } }
    } keep(G.loot, l => !l.got);
  }

  /* ---------- partie à deux ---------- */
  // Ce que chaque téléphone décide seul : sa poule, ses coups, son butin, ses choix. L'hôte décide du reste : ennemis, boss, temps, étages, vagues, cage, difficulté.
  const alive = () => { const m = co.mate, l = P.ko ? [] : [pl]; if (m && !m.ko) l.push(m); return l.length ? l : [pl]; };
  const lead = () => { if (!co) return pl; const l = alive(); return l[l.length > 1 && R() < .5 ? 1 : 0]; };
  const prey = (x, z) => { const m = co && co.mate; if (!m || m.ko) return pl; return P.ko || hyp(m.x - x, m.z - z) < hyp(pl.x - x, pl.z - z) ? m : pl; };
  const rep = e => { let q = co.hits.get(e.id); if (!q) co.hits.set(e.id, q = { id: e.id, d: 0, x: 0, z: 0, s: 0, w: 0, k: 0 }); return q; }; // ce que l'invité a fait à cet ennemi depuis le dernier envoi
  function together(dt) {
    const m = co.mate, C = BAL.coop.revive; co.age += dt; if (!m) return; m.age += dt;
    const k = 1 - Math.exp(-14 * dt), a = Math.min(m.age, .25), run = hyp(m.vx, m.vz) > .8; m.x += (m.nx + m.vx * a - m.x) * k; m.z += (m.nz + m.vz * a - m.z) * k; m.y += (m.ny - m.y) * k; m.fl = Math.min(m.y, m.g ? m.y : terr(m.x, m.z)); if (run) { m.still = 0; m.walk += dt * hyp(m.vx, m.vz) * 1.7; } else m.still += dt;
    if (!P.ko) { co.bothT = 0; return; }
    if (m.ko) { if ((co.bothT += dt) > .7) finish(false, P.ko); return; } co.bothT = 0;
    co.rv = hyp(m.x - pl.x, m.z - pl.z) < C.r ? co.rv + dt : Math.max(0, co.rv - dt * .5); if (co.rv < C.time) return;
    P.ko = ''; co.rv = 0; P.hp = S.max * C.hp; pl.inv = 3; shove(pl.x, pl.z, 7, 18); on.sfx('syn'); on.burst(pl.x, pl.y + 1, pl.z, '#ffd23f', 40, 9); on.banner('Relevée !', 'Tu repars avec la moitié de tes PV.', 2.5);
  }
  // les armes de l'ami, rejouées ici pour l'image seulement : aucun dégât, aucun butin, aucun son
  const soft = Object.fromEntries(HOOKS.map(h => [h, () => {}]));
  function ghost(dt) {
    const m = co.mate; if (!m || !m.P || m.ko) return; const real = on, keepS = [P, S, pl, H, PV, fx], mine = LISTS.map(k => G[k]), beat = G.rhythm; soft.burst = (x, y, z, c, n, v) => real.burst(x, y, z, c, Math.ceil(n / 2), v); soft.attack = (...a) => real.mate(...a);
    try { gh = true; on = soft; P = m.P; S = m.S; pl = m; H = HERO[P.hero]; PV = BAL.passive[P.hero]; fx = m.fx; for (const k of LISTS) G[k] = m.L[k]; passive(dt); if (G.shots.length < 120) for (const w of P.weapons) fire(w, dt); petsTick(dt); combat(dt); }
    finally { for (const k of LISTS) m.L[k] = G[k]; LISTS.forEach((k, i) => G[k] = mine[i]); [P, S, pl, H, PV, fx] = keepS; on = real; gh = false; G.rhythm = beat; }
  }
  // chez l'invité, un ennemi va où l'hôte le dit. Les coups reçus ici (recul, étourdissement) partent dans le prochain envoi.
  function follow(e, dt) {
    const a = Math.min(co.age, .3), k = 1 - Math.exp(-11 * dt), x = e.x, z = e.z; if (e.kx || e.kz || e.stun > e.st0 + .01 || e.slow > 0) { const q = rep(e); q.x += e.kx; q.z += e.kz; if (e.stun > e.st0 + .01) q.s = Math.max(q.s, e.stun); if (e.slow > 0) q.w = 1; e.kx = e.kz = e.slow = 0; }
    if (e.stun > 0) e.stun -= dt; e.st0 = e.stun; e.x += (e.nx + e.mx * a - e.x) * k; e.z += (e.nz + e.mz * a - e.z) * k; const g = eterr(e.x, e.z) + (e.fly || 0); e.y += clamp(g - e.y, -10 * dt, 9 * dt);
    if (e.boss) { e.ph += dt * 5; return press(e); } const v = hyp(e.x - x, e.z - z) / dt; if (v > .4) { const f = Math.atan2(e.x - x, e.z - z) - e.face; e.face += Math.atan2(Math.sin(f), Math.cos(f)) * Math.min(1, dt * 10); } e.ph += dt * (4 + Math.min(v, 6)); touch(e, hyp(pl.x - e.x, pl.z - e.z));
  }
  const Duo = {
    // équipement de l'ami : de quoi dessiner sa poule et rejouer ses attaques
    load(l) {
      const old = co.mate, m = co.mate ||= Object.assign(body(-pl.x), { L: Object.fromEntries(LISTS.map(k => [k, []])), age: 9, ko: false, hp: 1, max: 1, rv: 0, curse: 0, foe: 0, sab: 0 }); if (!old) { m.nx = m.x; m.ny = m.y; m.nz = 0; }
      l.h[0] = HERO[l.h[0]] ? l.h[0] : 'rousse'; l.w = l.w.filter(w => WEAPONS[w[0]]); l.p = l.p.filter(q => PETS[q[0]]); m.look = l.h; const t = {}; for (const w of m.P?.weapons || []) t[w.id] = w; m.P = { hero: l.h[0], lvl: l.l, weapons: l.w.map(([id, lvl, d, cd, q, r]) => ({ t: .3, ...t[id], id, lvl, d, cd, q, r })), syn: Object.fromEntries(l.y.map(k => [k, 1])), pets: l.p.map(([k, n]) => ({ k, l: n })), relics: {}, tomes: {}, bonus: {}, wk: {}, gold: 0, earned: 0, hp: 1, kills: 0, tot: 0, mode: '', diff: 1, stage: 1 };
      m.S = Object.fromEntries(Object.keys(STATS).map(k => [k, 0])); Object.assign(m.S, l.s, { max: 1 }); m.fx = l.f ? { recette: l.f } : {}; m.L.pets = m.P.pets.map((q, i) => Object.assign(m.L.pets[i] || mkPet(q, i), { q }));
    },
    mine(look) { const w = WEAPONS, s = {}; for (const k of ['size', 'qty', 'pspd', 'dur', 'cd']) if (S[k]) s[k] = r2(S[k]); return { h: look, l: P.lvl, w: P.weapons.filter(q => w[q.id]).map(q => [q.id, q.lvl, 1, r2(q.cd), q.q, r2(q.r)]), y: Object.keys(P.syn), p: P.pets.map(q => [q.k, q.l]), s, f: F('recette') }; },
    pos([x, y, z, vx, vz, dir, fl, hp, max, lvl, rv, curse, foe, sab]) { const m = co.mate; if (!m) return; if (hyp(x - m.x, z - m.z) > 9) { m.x = x; m.y = y; m.z = z; } Object.assign(m, { nx: x, ny: y, nz: z, vx, vz, dir, g: !!(fl & 1), ko: !!(fl & 2), busy: !!(fl & 4), hp, max, lvl, rv, curse, foe, sab, age: 0 }); if (m.ko) m.vx = m.vz = 0; },
    stat(w) { const k = [P, S, fx], m = co.mate; P = m.P; S = m.S; fx = m.fx; const s = wstat(w); [P, S, fx] = k; return s; },
    me: () => [r2(pl.x), r2(pl.y), r2(pl.z), r2(pl.vx), r2(pl.vz), r2(pl.dir), (pl.g ? 1 : 0) | (P.ko ? 2 : 0) | (G.state === 'choice' ? 4 : 0), Math.ceil(P.hp), S.max, P.lvl, r2(co.rv / BAL.coop.revive.time), r2(S.curse), r2(P.foe), F('sablier')],
    // hôte : applique les coups de l'invité
    take(l) { for (const q of l) { const e = co.by.get(q.id); if (!e || e.hp <= 0) continue; if (q.d) { e.hp -= q.d; e.fl = .09; e.hk = .2; } if (!e.boss) { e.kx += q.x; e.kz += q.z; if (q.s) e.stun = Math.max(e.stun, q.s); } if (q.w) e.slow = Math.max(e.slow, .5); if (q.k && !e.boss) e.hp = 0; if (e.hp <= 0) { kill(e, true); } } },
    // invité : l'état du monde vu par l'hôte. list : ennemis [numéro, sorte, élite, étourdi, x, z, PV] ; due(id) : dégâts déjà faits ici et pas encore comptés là-bas
    see(h, list, due) {
      const [stage, seed, el, tot, diff, dead] = h.t; if (stage < P.stage) return; if (stage !== P.stage || seed !== P.seed) moveTo(stage, seed); if (Math.abs(P.el - el) > .3) P.el = el; if (Math.abs(P.tot - tot) > .3) P.tot = tot;
      if (diff !== P.diff) { P.diff = diff; recompute(); if (co.asked !== diff) { on.sfx('diff'); on.banner(BAL.diffs[diff].n, 'Difficulté choisie par ton ami.', 2.5); } co.asked = -1; }
      if (waves()) { const [w, wt, wl] = h.w; if (w > P.wave) { P.wave = w; P.wt = 0; P.wl = wl; waveHorn(wl); } else if (wt > 0 && P.wt <= 0 && w > 0) waveEnd(); P.wt = wt; P.wl = wl; }
      const gap = clamp(co.age, .03, .5), move = (e, x, z) => { if (hyp(x - e.x, z - e.z) > 7) { e.x = x; e.z = z; e.mx = e.mz = 0; } else { e.mx = clamp((x - e.nx) / gap, -20, 20); e.mz = clamp((z - e.nz) / gap, -20, 20); } e.nx = x; e.nz = z; }; co.age = 0;
      for (const b of foes.filter(e => e.boss && e.hp > 0)) if (!h.b.some(q => q[0] === b.id) && (dead || h.b.length)) { b.hp = 0; kill(b, true); }
      if (dead) for (const [id, e] of co.by) if (e.hp <= 0) co.by.delete(id);
      for (const [id, x, z, hp, max, st, go, face, rage] of h.b) { let b = co.by.get(id); if (!b) { b = bossAt(x, z, max); b.id = id; co.by.set(id, b); b.st0 = 0; b.nx = x; b.nz = z; } move(b, x, z); b.hp = Math.max(1, hp - due(id)); b.st = st; b.go = go; b.face = face; b.rage = !!rage; }
      const here = new Set(); for (const [id, slot, elite, stun, x, z, hp] of list) {
        here.add(id); let e = co.by.get(id); if (!e) { if (co.dead.has(id)) continue; e = mob(slot, x, z, elite ? 2 : size(id), hp, { elite }); Object.assign(e, { id, nx: x, nz: z, mx: 0, mz: 0, st0: 0, gd: 0 }); foes.push(e); co.by.set(id, e); }
        if (e.hp <= 0) continue; move(e, x, z); e.hp = clamp(hp - due(id), .5, e.max); if (stun && e.stun <= 0) e.stun = e.st0 = .15;
      }
      for (const e of [...co.by.values()]) if (!e.boss && !here.has(e.id) && e.hp > 0) { e.hp = 0; kill(e, true); } for (const id of co.dead) if (!here.has(id)) co.dead.delete(id);
      const g = G.guard; if (h.g) { const [id, t, hp] = h.g, c = G.things.find(o => o.id === id); if (!g && c && !c.used) openGuard(c); if (G.guard) { if (hp < G.guard.hp) { G.guard.fl = .15; on.sfx('cage'); } G.guard.t = t; G.guard.hp = hp; } }
      if (h.e && G.state !== 'over') finish(!!h.e[0], h.e[1]);
    },
    hear(k, ...a) { // événements de l'autre téléphone, chacun reçu une seule fois et dans l'ordre
      if (G.state === 'over') return; if (k === 'load') return Duo.load(a[0]);
      if (co.host) {
        if (k === 'next') { if (a[0] === P.stage && G.portalOpen) nextFloor(); } else if (k === 'wave') { if (a[0] === P.wave) nextWave(); } else if (k === 'diff') { if (BAL.diffs[a[0]] && a[0] !== P.diff) { P.diff = a[0]; recompute(); on.sfx('diff'); on.banner(BAL.diffs[P.diff].n, 'Difficulté choisie par ton ami.', 2.5); } }
        else if (k === 'guard') { const t = G.things.find(o => o.id === a[0] && o.k === 'cage'); if (t && !t.used && !G.guard && !G.boss) startGuard(t); }
      } else if (k === 'say') { on.sfx(a[0]); on.banner(...a.slice(1)); } else if (k === 'threat') { if (a[0] === P.stage && ['bad', 'falls', 'rings'].includes(a[1])) G[a[1]].push(a[2]); } else if (k === 'star') { if (a[0] === P.stage) burstOf(...a.slice(1)); }
      else if (k === 'cage' && G.guard) { G.guard.hp = a[0] ? Math.max(1, G.guard.hp) : 0; endGuard(); }
    },
    // l'ami est parti : on continue seul, avec les ennemis déjà là
    part() { if (!co) return; const ko = P.ko; for (const e of foes) { e.kx = e.kz = 0; if (e.boss) e.tm = 1.5; } co = G.co = null; if (G.state === 'over') return; if (ko) { P.ko = ''; if (opts.second && !P.again) { P.down = ko; G.state = 'down'; on.down(ko); } else finish(false, ko); } }
  };
  Object.assign(G, { co, duo: Duo, going, stuck, xpOn, waves, nextWave, again, giveUp, doubleDrops, full, adopt, startGuard, armor, preview, snap, advise, score, rerollCost, tick, choose, skip, reroll, interact, chestCost, recompute, need, wstat, haste, give, summonBoss, nextFloor, solidAt: (x, z, pad = 0) => { for (const o of solids(x, z)) if (!gone(o) && solidHit(o, x, z, pad)) return o; return null; }, hurt, dmg, targets, around, spawn, owned, floorTime, terr, eterr, finish, timeLeft: () => floorTime() - P.el, mkW, rollRelic, rar });
  boot(); return G;
}
if (typeof module !== 'undefined') module.exports = { createSim, makeWorld, sampleHeight, footprint, HERO, MAP, N, HF, LIM };
