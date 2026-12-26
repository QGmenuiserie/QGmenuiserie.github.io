// QG Games Studio : animation d'ouverture (environ 2 s). Tout est dessiné et synthétisé ici, seule la police est un fichier.
// StudioIntro.play(canvas, { sound: () => AudioContext ou null, onReveal, onEnd }) lance l'animation et renvoie { skip() }.
// StudioIntro.draw(ctx, largeur, hauteur, t) dessine l'image à l'instant t : même t, même image.
const StudioIntro = (() => {
  const C = { ink: '#2a1420', barn: '#e0402a', ray: '#ea5038', barn2: '#9a2014', yolk: '#ffc21f', yolk2: '#c97a06', shine: '#fff0a8', cream: '#fff8e8', shell2: '#ecd3a0', comb: '#ff5a48', beak: '#ff9a1f' };
  const T = { land: .22, wig: .33, burst: .56, hen: .74, word: .76, glint: 1.2, wink: 1.32, iris: 1.82, end: 2.1 }; // secondes
  const NAME = 'GAMES STUDIO', TAU = Math.PI * 2;
  const clamp = v => Math.max(0, Math.min(1, v)), prog = (t, a, d) => clamp((t - a) / d), out = p => 1 - (1 - p) ** 3;
  const back = p => p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2; // dépasse un peu puis revient
  const rnd = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  const eggAt = (a, rx, ry) => [Math.cos(a) * rx * (1 + .13 * Math.sin(a)), Math.sin(a) * ry]; // plus large en bas
  function arc(c, rx, ry, a = 0, b = TAU) { const n = 72; for (let i = 0; i <= n; i++) { const p = eggAt(a + (b - a) * i / n, rx, ry); i ? c.lineTo(...p) : c.moveTo(...p); } }

  const RX = 60, RY = 74, W = 42;
  const LETTER = {
    Q(c) { c.beginPath(); arc(c, RX, RY); c.closePath(); c.moveTo(44, 60); c.lineTo(72, 92); },
    G(c) { c.beginPath(); arc(c, RX, RY, -.62, -TAU + .12); c.lineTo(14, 9); }
  };
  function letter(c, k, glint) {
    const path = LETTER[k], stroke = (w, col, x, y) => { c.save(); c.translate(x, y); path(c); c.lineWidth = w; c.strokeStyle = col; c.stroke(); c.restore(); };
    c.lineCap = c.lineJoin = 'round';
    for (let d = 15; d >= 0; d -= 3) stroke(W + 13, C.ink, 0, d);
    for (let d = 14; d >= 2; d -= 2) stroke(W, C.yolk2, 0, d);
    stroke(W, C.yolk, 0, 0);
    c.beginPath(); arc(c, RX + 9, RY + 9, Math.PI * 1.03, Math.PI * 1.42); c.lineWidth = 8; c.strokeStyle = C.shine; c.stroke();
    if (glint > 0 && glint < 1) { // reflet : la lettre est redessinée en clair dans une bande oblique
      c.save(); const x = -130 + 260 * glint; c.beginPath(); c.moveTo(x, -110); c.lineTo(x + 30, -110); c.lineTo(x - 20, 125); c.lineTo(x - 50, 125); c.clip(); stroke(W, C.shine, 0, 0); c.restore();
    }
  }
  function hen(c, t) {
    const up = back(prog(t, T.hen, .24)); if (up <= 0) return;
    c.save(); c.beginPath(); arc(c, RX - W / 2 + 1, RY - W / 2 + 1); c.clip();
    c.translate(0, 96 * (1 - up) + 13); c.scale(.85, .85); c.rotate(.1 * Math.sin((t - T.hen) * 5) * clamp((T.iris - t) * 2));
    c.lineWidth = 4; c.strokeStyle = C.ink; c.fillStyle = C.comb;
    c.beginPath(); c.arc(-11, -30, 8, 0, TAU); c.moveTo(20, -30); c.arc(11, -30, 8, 0, TAU); c.moveTo(10, -36); c.arc(0, -36, 10, 0, TAU); c.stroke(); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-29, 60); c.bezierCurveTo(-32, 10, -30, -28, 0, -28); c.bezierCurveTo(30, -28, 32, 10, 29, 60); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = C.comb; c.beginPath(); c.ellipse(0, 17, 7, 10, 0, 0, TAU); c.fill(); c.stroke();
    const talk = t > T.hen + .2 && t < T.hen + .42 ? 5 : 0;
    c.fillStyle = C.beak; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-10, 3); c.quadraticCurveTo(0, -7, 10, 3); c.lineTo(0, 13 + talk); c.closePath(); c.fill(); c.stroke();
    const wink = t > T.wink && t < T.wink + .34;
    for (const s of [-1, 1]) {
      if (wink && s > 0) { c.beginPath(); c.moveTo(8, -9); c.quadraticCurveTo(15, -16, 21, -8); c.stroke(); continue; }
      c.fillStyle = C.ink; c.beginPath(); c.ellipse(s * 14, -9, 5.5, 7, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(s * 14 + 2, -12, 2.2, 0, TAU); c.fill();
    }
    c.restore();
  }
  const CRACK = [[-62, 4], [-40, -12], [-22, 10], [-4, -10], [16, 12], [36, -8], [62, 6]];
  function eggShape(c, crack) {
    c.beginPath(); arc(c, 56, 70); c.closePath(); c.fillStyle = C.cream; c.fill();
    c.save(); c.clip();
    c.fillStyle = C.shell2; c.beginPath(); c.moveTo(-70, 40); c.quadraticCurveTo(10, 74, 66, 0); c.lineTo(80, 90); c.lineTo(-70, 90); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-22, -30, 9, 17, .45, 0, TAU); c.fill(); c.restore();
    c.lineWidth = 7; c.strokeStyle = C.ink; c.lineJoin = c.lineCap = 'round'; c.beginPath(); arc(c, 56, 70); c.closePath(); c.stroke();
    if (crack > 0) { const n = crack * (CRACK.length - 1); c.lineWidth = 4.5; c.beginPath(); c.moveTo(...CRACK[0]); for (let i = 1; i <= Math.ceil(n); i++) { const f = Math.min(1, n - i + 1), a = CRACK[i - 1], b = CRACK[i]; c.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); } c.stroke(); }
  }
  function half(c, top) { c.save(); c.beginPath(); CRACK.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); const y = top ? -100 : 100; c.lineTo(90, y); c.lineTo(-90, y); c.closePath(); c.clip(); eggShape(c, 1); c.restore(); }
  function egg(c, t) {
    let y = 0, sx = 1, sy = 1, r = 0;
    if (t < T.land) { const p = t / T.land; y = -520 * (1 - p * p); sx = .93; sy = 1.08; }
    else { const u = t - T.land, h = u < .13 ? Math.sin(u / .13 * Math.PI) : 0; y = -18 * h; const q = Math.exp(-u * 9) * Math.cos(u * 26); sx = 1 + .24 * q; sy = 1 - .24 * q; }
    if (t > T.wig) r = .13 * Math.sin((t - T.wig) * 52) * (.4 + prog(t, T.wig, .22));
    c.fillStyle = '#0003'; const k = clamp(1 + y / 420); c.beginPath(); c.ellipse(0, 84, 58 * k * sx, 11 * k, 0, 0, TAU); c.fill();
    c.save(); c.translate(0, 72 + y); c.rotate(r); c.scale(sx, sy); c.translate(0, -72); eggShape(c, prog(t, T.wig, .2)); c.restore();
  }
  function shell(c, t) { // coquille en deux morceaux, devant le logo
    const u = (t - T.burst) * 1.9; if (u > 0 && u < 1.1) for (const s of [-1, 1]) { c.save(); c.translate(s * 230 * u, (s < 0 ? -330 : -210) * u + 760 * u * u); c.rotate(s * u * 5); half(c, s < 0); c.restore(); }
  }
  function feathers(c, t) { // plumes, derrière le logo pour ne jamais cacher la poule ni le nom
    const u = t - T.burst; if (u <= 0) return;
    for (let i = 0; i < 16; i++) {
      const a = rnd(i) * TAU, v = 110 + 130 * rnd(i + 40), e = 1 - Math.exp(-u * 3.2), life = 1.3 + rnd(i + 9) * .9; if (u > life) continue;
      c.save(); c.globalAlpha = clamp((life - u) * 3); c.translate(Math.cos(a) * v * e + Math.sin(u * 4 + i) * 9, Math.sin(a) * v * e * 1.15 + 46 * u * u); c.rotate(a + Math.sin(u * 3 + i) * .8);
      c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(0, -11, 15, 0); c.quadraticCurveTo(0, 9, -14, 0); c.fillStyle = i % 3 ? '#fff' : C.yolk; c.fill(); c.lineWidth = 3; c.strokeStyle = C.ink; c.stroke(); c.restore();
    }
  }
  function word(c, t) {
    c.font = '42px "Titan One","Arial Black",sans-serif'; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.lineJoin = 'round';
    const w = [...NAME].map(l => c.measureText(l).width + (l === ' ' ? 0 : 2)); let x = -w.reduce((a, b) => a + b) / 2;
    [...NAME].forEach((l, i) => {
      const p = prog(t, T.word + i * .022, .2), s = back(p);
      if (p > 0) { c.save(); c.translate(x + w[i] / 2, 176 - 46 * (1 - out(p))); c.scale(s, s); c.translate(-w[i] / 2, 0); c.strokeStyle = C.ink; c.lineWidth = 12; for (const d of [6, 3, 0]) c.strokeText(l, 0, d); c.fillStyle = C.cream; c.fillText(l, 0, 0); c.restore(); }
      x += w[i];
    });
  }
  function draw(c, w, h, t) {
    c.clearRect(0, 0, w, h); c.save();
    const cx = w / 2, cy = h * .46, far = Math.hypot(w, h);
    if (t > T.iris) { const p = prog(t, T.iris, T.end - T.iris); c.beginPath(); c.arc(cx, cy, far * .62 * (1 - p) ** 1.6 + .01, 0, TAU); c.clip(); }
    c.fillStyle = C.barn; c.fillRect(0, 0, w, h);
    c.translate(cx, cy); const s = Math.min(w / 418, h / 460); c.scale(s, s);
    c.fillStyle = C.ray; const open = out(prog(t, T.burst, .5)), R = far / s; // rayons, plus larges à l'éclosion
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * .16, b = .08 + .07 * open; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - b) * R, Math.sin(a - b) * R); c.lineTo(Math.cos(a + b) * R, Math.sin(a + b) * R); c.fill(); }
    if (t < T.burst) egg(c, t);
    else {
      const u = t - T.burst, pop = back(prog(t, T.burst, .26)), side = back(prog(t, T.burst + .07, .28)), beat = 1 + .035 * Math.sin(Math.PI * prog(t, T.glint, .3));
      if (u < .4) { c.globalAlpha = 1 - u / .4; c.lineWidth = 26 * (1 - u / .4); c.strokeStyle = C.cream; c.beginPath(); c.arc(0, 0, 60 + 420 * u, 0, TAU); c.stroke(); c.globalAlpha = 1; }
      feathers(c, t); c.save(); c.translate(0, -8); c.scale(beat, beat);
      c.save(); c.translate(94 * side, 0); c.rotate(.5 * (1 - side)); c.scale(pop, pop); if (side > .02) letter(c, 'G', prog(t, T.glint + .1, .3)); c.restore();
      c.save(); c.translate(-92 * side, 0); c.scale(pop, pop); c.fillStyle = C.barn2; c.beginPath(); arc(c, RX, RY); c.fill(); hen(c, t); letter(c, 'Q', prog(t, T.glint, .3)); c.restore();
      c.restore(); word(c, t); shell(c, t);
    }
    c.restore();
  }

  function score(ac) { // renvoie de quoi couper le son si on passe l'animation
    const bus = ac.createGain(), now = ac.currentTime + .03; bus.gain.value = .9; const lim = ac.createDynamicsCompressor(); bus.connect(lim); lim.connect(ac.destination);
    const buf = ac.createBuffer(1, 22050, 22050), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const env = (n, at, t, v) => { const g = ac.createGain(), s = now + at; g.gain.setValueAtTime(.0008, s); g.gain.exponentialRampToValueAtTime(v, s + .006); g.gain.exponentialRampToValueAtTime(.0008, s + t); n.connect(g).connect(bus); n.start(s); n.stop(s + t + .02); };
    const tone = (at, f, t, v, type = 'triangle', f2 = f) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, now + at); o.frequency.exponentialRampToValueAtTime(f2, now + at + t); env(o, at, t, v); };
    const hiss = (at, t, v, f, type = 'bandpass') => { const s = ac.createBufferSource(), q = ac.createBiquadFilter(); s.buffer = buf; q.type = type; q.frequency.value = f; s.connect(q); env({ connect: x => q.connect(x), start: x => s.start(x), stop: x => s.stop(x) }, at, t, v); };
    tone(0, 1500, T.land, .06, 'sine', 420); // chute
    tone(T.land, 170, .22, .4, 'sine', 55); hiss(T.land, .08, .15, 900); tone(T.land + .13, 150, .12, .16, 'sine', 70);
    for (let i = 0; i < 5; i++) hiss(T.wig + i * .045, .04, .16 + i * .03, 2400 + i * 350); // la coquille craque
    hiss(T.burst, .3, .3, 1800); tone(T.burst, 260, .16, .25, 'sine', 780); tone(T.burst, 98, .5, .3, 'sine', 65);
    [392, 523, 659].forEach((f, i) => tone(T.burst + .03 + i * .05, f, .3, .13)); 
    tone(T.hen + .16, 520, .07, .13, 'sawtooth', 820); tone(T.hen + .22, 780, .13, .08, 'square', 380); // « cot »
    for (let i = 0; i < NAME.length; i++) if (NAME[i] !== ' ') tone(T.word + .05 + i * .022, 620 + i * 45, .05, .06);
    [523, 659, 784, 1046].forEach(f => tone(T.glint, f, 1.1, .09)); tone(T.glint, 131, 1, .2, 'sine'); // accord final
    [1568, 2093, 2637].forEach((f, i) => tone(T.glint + .1 + i * .07, f, .35, .05, 'sine'));
    return () => { bus.gain.setTargetAtTime(0, ac.currentTime, .03); setTimeout(() => bus.disconnect(), 300); };
  }

  function play(canvas, { sound, onReveal, onEnd } = {}) {
    const c = canvas.getContext('2d'); let raf = 0, t0 = null, last = 0, jump = 0, done = false, hush = null, open = false;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; // mouvements réduits : logo fixe
    const finish = () => { if (done) return; done = true; cancelAnimationFrame(raf); onEnd?.(); };
    const frame = now => {
      if (t0 === null) { t0 = now; const ac = sound?.(); if (ac?.state === 'running') hush = score(ac); }
      const t = last = (now - t0) / 1000 + jump, k = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); }
      if (t >= T.end) return finish(); if (t >= T.iris && !open) { open = true; onReveal?.(); }
      try { c.setTransform(k, 0, 0, k, 0, 0); draw(c, w, h, calm && t < T.iris ? T.iris : t); } catch { return finish(); } // jamais bloquer l'entrée du jeu
      raf = requestAnimationFrame(frame);
    };
    const font = document.fonts ? document.fonts.load('45px "Titan One"', NAME) : Promise.resolve(); // jamais plus d'une seconde d'attente
    Promise.race([font, new Promise(r => setTimeout(r, 1000))]).catch(() => { }).then(() => { if (!done) raf = requestAnimationFrame(frame); });
    return { skip() { if (done) return; if (t0 === null) return finish(); if (last < T.iris) { jump += T.iris - last; hush?.(); } } };
  }
  return { play, draw, T };
})();
