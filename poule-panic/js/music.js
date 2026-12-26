// Poule Panic : musique originale. Les morceaux sont écrits ci-dessous ; `node tools/bake-music.js` les enregistre dans audio/*.mp3, que le jeu lit en boucle.
// Après une modification de la partition, relancer cet outil. Si un fichier ne se charge pas, le morceau est calculé sur place.
// Une ligne = une mesure de 16 pas. Note : lettre + octave (a4, c5, f#4), « - » prolonge, « . » se tait.
const Music = (() => {
  const BPM = 144, ST = 60 / BPM / 4, SEMI = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const hz = n => { const o = +n.slice(-1), s = SEMI[n[0]] + (n[1] === '#' ? 1 : 0); return 440 * 2 ** ((s - 9) / 12 + o - 4); };
  // refrain « cot cot cot codèt » : trois notes répétées, un saut, une réponse
  const A = [
    'a4 . a4 . a4 . c5 . e5 - - . d5 . c5 .', 'a4 . a4 . a4 . c5 . d5 - c5 - a4 - . .', 'g4 . g4 . g4 . c5 . e5 - - . d5 . c5 .', 'b4 - d5 - g5 - d5 . b4 . c5 . d5 - . .',
    'a4 . a4 . a4 . c5 . e5 - - . g5 . e5 .', 'f5 - e5 - c5 - a4 . c5 . a4 . c5 - . .', 'g4 . c5 . e5 . g5 - - . e5 . d5 . c5 .', 'b4 . b4 . c5 . d5 . a4 - - - . . e4 g4'];
  const B = [
    'c5 - - a4 . c5 . f5 - - e5 - c5 - a4 .', 'd5 - - b4 . d5 . g5 - - f5 - d5 - b4 .', 'e5 - - b4 . e5 . g5 - - e5 - b4 - g4 .', 'c5 . b4 . a4 . b4 . c5 - e5 - a5 - - .',
    'a5 - g5 . f5 . e5 . f5 - c5 - a4 - . .', 'g5 - f5 . e5 . d5 . e5 - d5 - b4 - . .', 'e5 . e5 . e5 . g5 . c6 - - b5 . g5 . e5', 'd5 . e5 . g5 . b4 . e5 - - - . . e4 g4'];
  const BOSS = [
    'a4 . a4 a4 . a4 . c5 . a4 . d#5 - d5 . c5', 'a4 . a4 a4 . a4 . c5 . a4 . e5 - d#5 . d5', 'f4 . f4 f4 . f4 . a4 . c5 . f5 - e5 . c5', 'e4 . e4 e4 . g#4 . b4 . e5 . g#5 - e5 . b4',
    'a4 . c5 . e5 . a5 - - . g#5 . e5 . c5 .', 'd5 . f5 . a5 . d5 - - . c5 . b4 . a4 .', 'b4 . b4 b4 . d5 . f5 . e5 . d5 - b4 . g#4', 'e5 - - . e5 . f5 . e5 . d#5 . e5 - g#5 -'];
  const CH = { Am: ['a', 'c', 'e'], F: ['f', 'a', 'c'], C: ['c', 'e', 'g'], G: ['g', 'b', 'd'], Em: ['e', 'g', 'b'], Dm: ['d', 'f', 'a'], E: ['e', 'g#', 'b'] };
  const SONGS = {
    menu: { bars: A, ch: 'Am F C G Am F C Em', soft: 1 }, play: { bars: [...A, ...B], ch: 'Am F C G Am F C G F G Em Am F G C E' }, boss: { bars: BOSS, ch: 'Am Am F E Am Dm E E', hard: 1 }
  };
  let ac = null, bus = null, noise = null, cur = null, want = ''; const busy = {}, buf = {}, etat = {}, PAD = .25; // PAD : marge avant et après la boucle dans les fichiers

  // écrit le morceau dans un tampon audio ; la fin des notes est rabattue sur le début, la boucle est sans couture
  async function bake(name, rate = 32000) {
    const S = SONGS[name], ch = S.ch.split(' '), len = S.bars.length * 16 * ST, tail = .6; let C; const OA = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    try { C = new OA(1, Math.ceil((len + tail) * rate), rate); } catch { C = new OA(1, Math.ceil((len + tail) * ac.sampleRate), ac.sampleRate); }
    const sr = C.sampleRate, nb = C.createBuffer(1, sr, sr), nd = nb.getChannelData(0); let q = 7; for (let i = 0; i < sr; i++) { q = q * 16807 % 2147483647; nd[i] = q / 1073741823.5 - 1; }
    const gain = (v, to = C.destination) => { const g = C.createGain(); g.gain.value = v; g.connect(to); return g; }, filt = (type, f, to, Q = .7) => { const b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; b.connect(to); return b; };
    const mix = gain(.9), echo = C.createDelay(1); echo.delayTime.value = ST * 3; const fb = gain(.28, echo); echo.connect(fb); const wet = gain(.3, mix); echo.connect(wet);
    const leadB = gain(S.soft ? 1.2 : 1.9, mix), leadF = filt('lowpass', S.hard ? 5600 : 5200, leadB); leadB.connect(echo); const bassF = filt('lowpass', S.hard ? 1000 : 760, mix), stabF = filt('bandpass', 1300, mix, .5), pluckF = filt('highpass', 500, mix), clapF = filt('bandpass', 1700, mix, .9), hatF = filt('highpass', 7600, mix), voxF = filt('bandpass', 1500, mix, 1.4);
    const osc = (type, f, t, d, v, to, o = {}) => { const s = C.createOscillator(), g = C.createGain(), a = o.a ?? .004; s.type = type; s.frequency.setValueAtTime(f, t); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + (o.ft ?? d)); if (o.det) s.detune.value = o.det; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); if (o.hold) g.gain.setValueAtTime(v * .8, t + Math.max(a, d - .05)); g.gain.exponentialRampToValueAtTime(.0006, t + d); s.connect(g).connect(to); s.start(t); s.stop(t + d + .02); };
    const nz = (t, d, v, to) => { const s = C.createBufferSource(), g = C.createGain(); s.buffer = nb; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(g).connect(to); s.start(t, (t * 7.3) % .8, d + .02); };
    const cot = (t, p, v, up) => { osc('sawtooth', 430 * p, t, up ? .2 : .07, v, voxF, { f2: (up ? 1050 : 640) * p, ft: up ? .11 : .05 }); osc('square', 860 * p, t, up ? .18 : .05, v * .3, voxF, { f2: (up ? 1900 : 1200) * p, ft: .1 }); };
    S.bars.forEach((line, b) => {
      const T = b * 16 * ST, k = CH[ch[b]], N = line.split(' '), last = b % 8 === 7, root = hz(k[0] + (['a', 'g', 'f', 'e'].includes(k[0]) ? 2 : 3));
      N.forEach((n, i) => { if (n === '-' || n === '.') return; let l = 1; while (N[i + l] === '-') l++; const f = hz(n), t = T + i * ST, d = l * ST * (l > 1 ? .95 : .82), o = { hold: 1 }; osc('square', f, t, d, .085, leadF, { ...o, det: -5 }); osc('square', f, t, d, .06, leadF, { ...o, det: 6 }); osc('triangle', f * 2, t, d * .8, .05, leadF, o); if (S.hard) osc('sawtooth', f / 2, t, d, .05, leadF, o); });
      for (let i = 0; i < 16; i++) {
        const t = T + i * ST;
        // basse qui rebondit d'une octave à l'autre
        if (S.hard ? i % 4 !== 1 : S.soft ? i % 8 === 0 || i % 8 === 6 : i % 2 === 0) { const f = root * (S.soft ? 1 : i % 4 === 2 ? 2 : 1), d = S.soft ? ST * 3 : ST * 1.6; osc('triangle', f, t, d, .17, bassF); osc(S.hard ? 'sawtooth' : 'square', f, t, d, S.soft ? .04 : .1, bassF); }
        // accordéon à contretemps, esprit fête de village
        if (i % 4 === 2) for (const n of k) { const f = hz(n + 4); osc('sawtooth', f, t, S.soft ? .16 : .11, .11, stabF, { det: 7 }); osc('square', f, t, .1, .07, stabF, { det: -7 }); }
        // banjo : arpège qui roule sur trois notes contre quatre temps
        if (!S.hard && (S.soft || b >= 4 || i % 4 !== 0)) { const n = k[[0, 2, 1, 2, 0, 1, 2, 1][(i + b) % 8]], f = hz(n + (i % 3 ? 5 : 4)); osc('sawtooth', f, t, .09, .05, pluckF, { a: .001 }); osc('triangle', f, t, .13, .07, pluckF, { a: .001 }); }
        if (S.soft) { if (i % 4 === 2) nz(t, .03, .05, hatF); if (i === 4 || i === 12) nz(t, .05, .09, clapF); continue; }
        // batterie
        if (i % 4 === 0 || S.hard && i === 14) { osc('sine', 165, t, .17, .42, mix, { f2: 42, ft: .12, a: .001 }); nz(t, .012, .12, clapF); }
        if (i === 4 || i === 12) { nz(t, .13, .75, clapF); nz(t + .012, .07, .35, clapF); osc('triangle', 210, t, .08, .16, mix, { f2: 130 }); }
        if (i % 4 === 2) nz(t, .07, .24, hatF); else if (i % 2 || S.hard) nz(t, .025, .12, hatF);
        if (last && i >= 12) { nz(t, .07, .2 + (i - 12) * .06, clapF); osc('sine', 260 - (i - 12) * 38, t, .13, .3, mix, { f2: 70 }); }
      }
      if (b % 8 === 0 && !S.soft) nz(T, .7, .16, hatF); // cymbale de départ
      if (!S.hard && b % 4 === 3) [12, 13, 14].forEach((i, j) => cot(T + i * ST, 1 + j * .06, .32)), cot(T + 15 * ST, 1.12, .38, 1); // la poule commente
      if (S.hard && b % 2) cot(T + 14 * ST, .8, .34, 1);
    });
    const R = await C.startRendering(), d = R.getChannelData(0), n = Math.round(len * sr), out = ac.createBuffer(1, n, sr), o = out.getChannelData(0); let pk = 0; for (let i = 0; i < n; i++) { o[i] = d[i] + (i + n < d.length ? d[i + n] : 0); pk = Math.max(pk, Math.abs(o[i])); } for (let i = 0; i < n; i++) o[i] = Math.tanh(o[i] * 2.1 / pk) * .92; return out;
  }
  // fichier d'abord, calcul sur place en secours
  const decode = d => new Promise((ok, no) => { const p = ac.decodeAudioData(d, ok, no); p?.catch?.(no); });
  function load(name) {
    return busy[name] ||= (async () => {
      etat[name] = 'chargement'; const len = SONGS[name].bars.length * 16 * ST;
      try { const r = await fetch(`audio/${name}.mp3`); if (!r.ok) throw 0; const b = await decode(await r.arrayBuffer()); if (b.duration < len + PAD) throw 0; buf[name] = { b, a: PAD, z: PAD + len }; }
      catch { const b = await bake(name); buf[name] = { b, a: 0, z: b.duration }; }
      etat[name] = 'prête'; if (want === name && !cur) start(name);
    })().catch(() => { etat[name] = 'échec'; busy[name] = null; });
  }
  function start(name) {
    const old = cur, t = ac.currentTime; if (old) { old.g.gain.setTargetAtTime(0, t, .15); old.s.stop(t + 1); cur = null; }
    const m = buf[name]; if (!m) return void load(name);
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = m.b; s.loop = true; s.loopStart = m.a; s.loopEnd = m.z; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (name === 'boss' ? .05 : .5)); s.connect(g).connect(bus); s.start(t + .02, m.a); cur = { s, g, name };
  }
  let lastR = 0, lastV = -1;
  return {
    BPM, SONGS, bake: (n, ctx, rate) => { ac = ctx; return bake(n, rate); },
    PAD, etat: () => !want ? 'coupée' : cur ? 'en lecture' : etat[want] || 'en attente',
    link(ctx, out) { cur = null; want = ''; lastV = -1; ac = ctx; bus = ac.createGain(); bus.gain.value = 0; bus.connect(out); },
    set(mode, rate, duck, on) {
      const v = on ? duck ? .17 : mode === 'menu' ? .36 : .42 : 0; if (v !== lastV) { lastV = v; bus.gain.setTargetAtTime(v, ac.currentTime, .12); }
      if (on && mode !== want) { want = mode; lastR = 0; start(mode); if (mode === 'play') load('boss'); }
      if (!on && cur) { cur.s.stop(ac.currentTime + .6); cur = null; want = ''; }
      if (cur && rate !== lastR) { cur.s.playbackRate.setTargetAtTime(rate, ac.currentTime, lastR ? .4 : .001); lastR = rate; }
    }
  };
})();
if (typeof module !== 'undefined') module.exports = { Music };
