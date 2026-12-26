// Poule Panic : fabrique de géométries. Transforme les listes de pièces de models.js en maillages lisses, biseautés et colorés.
// Formes : b boîte biseautée, s boule, c cylindre, k cône, f plume, S feuillage, r rocher à facettes, o cristal, p jupe de sapin, L corps lissé le long d'une colonne.
const Geo = (() => {
  const T = THREE, colC = {}, col = h => colC[h] || (colC[h] = new T.Color(h));
  const SHINY = { '#231a2e': .55, '#ffd23f': .75, '#c8ccd4': .8, '#c8ccd8': .8, '#8a90a0': .6, '#d8dce4': .8, '#cfeaff': 1, '#4a4a58': .5, '#d8dce8': .8, '#e8a820': .7, '#ffc02f': .7, '#8fdcff': .8, '#9af0ff': .9, '#bfe8ff': 1, '#fff6d0': .6 };
  const hash = (x, y, z) => { const s = Math.sin(x * 12.99 + y * 78.23 + z * 37.72) * 43758.5; return s - Math.floor(s); };
  // maillage en anneaux : sert aux boules, cylindres et cônes
  function lathe(prof, n, sx, sy, sz, warp) { // prof : [rayon, hauteur, normale r, normale y]
    const p = [], m = [], ix = [], R = prof.length;
    for (let i = 0; i < R; i++) for (let j = 0; j < n; j++) { const a = j / n * TAU, s = Math.sin(a), c = Math.cos(a), [r, y, nr, ny] = prof[i], w = warp ? warp(a, y, i, j) : 1; p.push(s * r * sx * w, y * sy, c * r * sz * w); const nx = s * nr / sx, nn = ny / sy, nz = c * nr / sz, l = Math.hypot(nx, nn, nz) || 1; m.push(nx / l, nn / l, nz / l); }
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; if (prof[i][0] > 1e-4) ix.push(a, b, d); if (prof[i + 1][0] > 1e-4) ix.push(a, d, c); }
    return { p, m, ix };
  }
  const ball = (a, b, d, n) => { const k = Math.max(4, Math.round(n * .7)), pr = []; for (let i = 0; i <= k; i++) { const t = -PI / 2 + i / k * PI; pr.push([Math.max(0, Math.cos(t)), Math.sin(t), Math.cos(t), Math.sin(t)]); } return lathe(pr, n, a, b, d); };
  function box(a, b, d, fine) {
    const p = [], m = [], ix = [], h = [a / 2, b / 2, d / 2], r = Math.min(Math.min(a, b, d) * (fine ? .24 : 0), .13), G = fine ? [-1, -.999, .999, 1] : [-1, 1], n = G.length;
    for (let f = 0; f < 6; f++) { const u = f >> 1, v = (u + 1) % 3, w = (u + 2) % 3, sg = f % 2 ? 1 : -1, o = p.length / 3;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [0, 0, 0], N = [0, 0, 0], e = [0, 0, 0]; q[u] = sg * (h[u] - r); e[u] = sg; q[v] = Math.sign(G[i]) * (h[v] - r); q[w] = Math.sign(G[j]) * (h[w] - r); if (fine) { if (Math.abs(G[i]) === 1) e[v] = Math.sign(G[i]); if (Math.abs(G[j]) === 1) e[w] = Math.sign(G[j]); } const l = Math.hypot(...e); for (let k = 0; k < 3; k++) { N[k] = e[k] / l; q[k] += N[k] * r; } p.push(...q); m.push(...N); }
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) { const A = o + i * n + j, B = A + n, C = B + 1, D = A + 1; sg > 0 ? ix.push(A, B, C, A, C, D) : ix.push(A, C, B, A, D, C); } }
    return { p, m, ix };
  }
  function faceted(g) { const p = [], m = [], ix = []; for (let i = 0; i < g.ix.length; i += 3) { const v = [0, 1, 2].map(k => g.p.slice(g.ix[i + k] * 3, g.ix[i + k] * 3 + 3)), a = v[1].map((q, k) => q - v[0][k]), b = v[2].map((q, k) => q - v[0][k]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n); if (l < 1e-7) continue; for (const q of v) { ix.push(p.length / 3); p.push(...q); m.push(n[0] / l, n[1] / l, n[2] / l); } } return { p, m, ix }; }
  function smooth(g) { const m = new Array(g.p.length).fill(0), P = g.p; for (let i = 0; i < g.ix.length; i += 3) { const [a, b, c] = [g.ix[i] * 3, g.ix[i + 1] * 3, g.ix[i + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (const k of [a, b, c]) for (let q = 0; q < 3; q++) m[k + q] += n[q]; } for (let i = 0; i < m.length; i += 3) { const l = Math.hypot(m[i], m[i + 1], m[i + 2]) || 1; m[i] /= l; m[i + 1] /= l; m[i + 2] /= l; } g.m = m; return g; }
  const SE = Math.SQRT1_2;
  function shape(s, a, b, d, q, seed) { // q : finesse, 0 léger, 1 normal, 2 héros
    const big = Math.max(a, b, d), n = (big > .27 ? [10, 14, 22] : big > .11 ? [7, 10, 14] : [5, 6, 10])[q];
    if (s === 's') return ball(a, b, d, n);
    if (s === 'b') return box(a, b, d, q > 0 && big > .13 || q === 2);
    if (s === 'c') { const r = Math.min(Math.max(a, d), b / 2) * .22, kr = 1 - r / Math.max(a, d), ky = .5 - r / b; return lathe([[0, -.5, 0, -1], [kr, -.5, 0, -1], [1, -ky, 1, 0], [1, ky, 1, 0], [kr, .5, 0, 1], [0, .5, 0, 1]], Math.max(7, n), a, b, d); }
    if (s === 'k') { const t = Math.max(a, d) / b; return lathe([[0, -.5, 0, -1], [.88, -.5, 0, -1], [1, -.43, 1, 0], [.14, .43, 1, t], [.07, .49, .5, 1], [0, .5, 0, 1]], Math.max(6, n), a, b, d); }
    if (s === 'f') { const pr = [[0, -1, 0, -1], [.34, -.86, .8, -.5], [.8, -.45, 1, -.3], [1, .05, 1, .1], [.72, .6, 1, .5], [0, 1, 0, 1]]; return lathe(pr, q === 2 ? 10 : 6, a, b, d); }
    if (s === 'S') { const g = ball(1, 1, 1, q ? 14 : 9), P = g.p; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], w = 1 + .13 * Math.sin(x * 5 + seed) * Math.sin(y * 6 + seed * 2) * Math.sin(z * 5 + seed * 3) + .09 * Math.sin(x * 9 + z * 8 + seed); P[i] = x * w * a; P[i + 1] = y * w * b; P[i + 2] = z * w * d; } return smooth(g); }
    if (s === 'r') { const g = ball(1, 1, 1, 7), P = g.p; for (let i = 0; i < P.length; i += 3) { const w = .82 + .34 * hash(+P[i].toFixed(2) + seed, +P[i + 1].toFixed(2), +P[i + 2].toFixed(2)); P[i] *= w * a; P[i + 1] *= w * b; P[i + 2] *= w * d; } return faceted(g); }
    if (s === 'o') return faceted(lathe([[0, -1, 0, -1], [1, 0, 1, 0], [0, 1, 0, 1]], 6, a, b, d));
    if (s === 'p') { const m = q ? 20 : 12; return smooth(lathe([[0, -.3, 0, -1], [.6, -.42, 0, -1], [1, -.5, 1, 0], [.62, -.12, 1, .5], [.3, .22, 1, .5], [0, .5, 0, 1]], m, a, b, d, (t, y, i, j) => i === 2 ? (j % 2 ? .84 : 1.08) : i === 3 ? (j % 2 ? .95 : 1.03) : 1)); }
  }
  function loft(sp, seg, sub) { // sp : [z, y, rayon x, rayon] ; courbe lissée, sans couture
    const C = (k, t, i) => { const g = j => sp[Math.max(0, Math.min(sp.length - 1, j))][k], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); }, rings = [], p = [], ix = [];
    for (let i = 0; i < sp.length - 1; i++) for (let k = 0; k < sub; k++) rings.push([0, 1, 2, 3].map(q => C(q, k / sub, i))); rings.push(sp[sp.length - 1]);
    rings.forEach((r, i) => { const a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)], tz = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tz, ty) || 1, nz = -ty / l, ny = tz / l; for (let j = 0; j < seg; j++) { const t = j / seg * TAU, s = Math.sin(t), c = Math.cos(t); p.push(s * Math.max(.005, r[2]), r[1] + ny * c * Math.max(.005, r[3]), r[0] + nz * c * Math.max(.005, r[3])); } });
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; ix.push(a, d, b, a, c, d); }
    return smooth({ p, m: [], ix });
  }
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), one = new T.Vector3(1, 1, 1), lo = new T.Color();
  // o.q finesse, o.ao assombrissement vers le bas (hauteur en unités)
  function build(parts, o = {}) {
    const q = o.q ?? 1, ao = o.ao ?? 1.1, P = [], M = [], C = [], G = [], X = [];
    parts.forEach((t, pi) => {
      const [s, c] = t, base = P.length / 3; let g, gl, c2 = null;
      if (s === 'L') { g = loft(t[2], q === 2 ? 20 : q ? 12 : 8, q === 2 ? 4 : 2); gl = 0; c2 = t[3] && col(t[3]); _m.identity(); }
      else { const [, , x, y, z, a, b, d, rx = 0, ry = 0, rz = 0] = t; g = shape(s, Math.abs(a), Math.abs(b), Math.abs(d), q, pi * 1.7 + 1); gl = t[11] ?? SHINY[c] ?? (s === 'o' ? 1 : 0); _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), one); }
      const k = col(c), leaf = s === 'S' || s === 'p';
      for (let i = 0; i < g.p.length; i += 3) {
        const ly = g.p[i + 1]; _v.set(g.p[i], ly, g.p[i + 2]).applyMatrix4(_m); const y = _v.y; P.push(_v.x, _v.y, _v.z); _v.set(g.m[i], g.m[i + 1], g.m[i + 2]).transformDirection(_m); M.push(_v.x, _v.y, _v.z); lo.copy(k);
        if (c2) lo.lerp(c2, Math.max(0, Math.min(1, (_v.z * .8 - _v.y * .75) * 1.5 - .1)));
        let f = ao ? .7 + .3 * Math.min(1, Math.max(0, y / ao)) : 1; f *= .93 + .07 * _v.y; if (leaf) f *= .82 + .26 * Math.max(-.6, Math.min(1, ly / Math.max(.3, t[6]) + .1)); C.push(lo.r * f, lo.g * f, lo.b * f); G.push(gl);
      }
      for (const i of g.ix) X.push(base + i);
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(M, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('gloss', new T.Float32BufferAttribute(G, 1)); g.setIndex(X); return g;
  }
  return { build, col };
})();
