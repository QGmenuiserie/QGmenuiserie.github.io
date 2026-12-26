// Poule Panic : effets sonores, tous synthétisés (aucun fichier). La musique est composée dans music.js.
const Sound = (() => {
  let ac = null, noise = null, out = null, combo = 0, comboT = 0; const last = {}, opt = { son: true, zik: true };
  const r = (a, b) => a + Math.random() * (b - a);
  // L'iPhone coupe le son des pages web quand il est en mode silencieux et ne l'autorise qu'après un toucher complet (doigt levé).
  // On se déclare donc comme un lecteur de musique, avec en plus une piste muette en boucle pour les iOS qui ignorent cette déclaration.
  let mute = null, stuck = 0;
  function hush() { // un dixième de seconde de silence, en WAV
    const n = 800, b = new DataView(new ArrayBuffer(44 + n)), w = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); b.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); w(36, 'data'); b.setUint32(40, n, true); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
    const a = new Audio(URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }))); a.loop = true; a.setAttribute('playsinline', ''); return a;
  }
  function build() { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); out.connect(ac.destination); Music.link(ac, out); noise = ac.createBuffer(1, 11025, 22050); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  function wake(full) { // full : le doigt vient d'être levé, iOS accepte de lancer le son
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { }
    if (full && (opt.son || opt.zik)) try { mute ||= hush(); if (mute.paused) mute.play().catch(() => { }); } catch { }
    if (!ac) try { build(); } catch { ac = null; return; }
    if (ac.state === 'running') { stuck = 0; return; }
    if (full && ++stuck > 3) { stuck = 0; try { ac.close(); } catch { } try { build(); } catch { ac = null; return; } } // moteur bloqué, par exemple après un appel : on repart à neuf
    ac.resume().catch(() => { });
  }
  function tone(f, t, type = 'square', v = .05, f2 = f, at = 0) { const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), s + t); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0008, s + t); o.connect(g).connect(out); o.start(s); o.stop(s + t); }
  function hiss(t, v, f, type = 'lowpass', at = 0) { const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(), n = ac.currentTime + at; s.buffer = noise; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + t); s.connect(q).connect(g).connect(out); s.start(n); s.stop(n + t); }
  const arp = (n, t, ty, v, d) => n.forEach((f, i) => tone(f, t, ty, v, f, i * d));
  // le « cot » : deux harmoniques qui glissent, base des cris de poule
  const cluck = (p = 1, at = 0, v = .06) => { tone(520 * p, .07, 'sawtooth', v, 820 * p, at); tone(780 * p, .09, 'square', v * .5, 380 * p, at + .05); };
  // petit cri de poussin : deux notes qui grimpent
  const chirp = (p = 1, at = 0, v = .05) => { tone(2100 * p, .06, 'sine', v, 3000 * p, at); tone(2600 * p, .08, 'sine', v * .8, 3500 * p, at + .07); };
  const thump = (f, t, v, at = 0) => tone(f, t, 'sine', v, f * .35, at);
  const FX = {
    pop: [.045, () => { const p = r(.85, 1.2); tone(420 * p, .05, 'square', .02, 900 * p); hiss(.05, .035, 2600 * p, 'bandpass'); }], elite: [.2, () => { hiss(.35, .16, 1100); thump(190, .28, .2); arp([523, 659, 784], .12, 'square', .035, .05); }],
    bossdie: [1, () => { for (let i = 0; i < 5; i++) { hiss(.4, .16, 1300 - i * 180, 'lowpass', i * .13); thump(170 - i * 14, .35, .2, i * .13); } tone(900, 1.1, 'sawtooth', .05, 60, .1); }],
    block: [.12, () => { tone(1250, .12, 'triangle', .06, 1900); tone(1880, .2, 'sine', .035, 1700, .02); }], heart: [.5, () => { thump(95, .13, .26); thump(80, .16, .2, .17); }],
    piou: [.13, () => tone(r(1900, 2400), .045, 'sine', .016, 2900)], cage: [.1, () => { tone(r(520, 640), .16, 'triangle', .085, 420); tone(1730, .1, 'square', .018, 1500); hiss(.06, .07, 1800, 'bandpass'); }],
    free: [.5, () => { tone(1500, .05, 'square', .05, 700); hiss(.12, .1, 3200, 'bandpass', .04); for (let i = 0; i < 5; i++) chirp(.9 + i * .08, .15 + i * .13); arp([523, 659, 784, 1046, 1318], .22, 'square', .04, .08); arp([262, 392, 523], .5, 'triangle', .07, .13); }],
    lose1: [.5, () => { arp([494, 440, 370, 294], .24, 'triangle', .085, .14); chirp(.62, .1, .04); }], pact: [.5, () => { arp([196, 233, 277, 370], .4, 'sawtooth', .035, .07); thump(110, .5, .2, .28); hiss(.5, .06, 900, 'lowpass', .28); arp([1480, 1760, 2217], .3, 'sine', .035, .06); }],
    diff: [.3, () => { hiss(.05, .12, 2400, 'bandpass'); tone(2300, .28, 'sine', .05, 2350); tone(2420, .28, 'sine', .05, 2370); }], step: [.16, () => hiss(.045, .028, r(500, 800))], portal: [.6, () => { arp([392, 494, 587, 740, 880, 1175], .4, 'sine', .055, .07); hiss(.9, .04, 5200, 'highpass'); }],
    hit: [.06, () => { thump(r(210, 290), .06, .06); hiss(.03, .03, r(1200, 2000), 'bandpass'); }], gem: [.045, () => { const n = performance.now(); combo = n - comboT < 420 ? Math.min(combo + 1, 19) : 0; comboT = n; const f = 660 * 2 ** ([0, 2, 4, 7, 9][combo % 5] / 12 + Math.floor(combo / 5) * .5); tone(f, .09, 'triangle', .04, f * 1.02); tone(f * 2, .05, 'sine', .014); }], coin: [.05, () => { tone(1319, .05, 'square', .02); tone(1976, .16, 'square', .02, 1976, .05); }],
    jump: [.1, () => { tone(300, .13, 'square', .03, 680); hiss(.1, .03, 2400, 'highpass'); if (Math.random() < .3) cluck(1.25, .02, .025); }], hurt: [.15, () => { cluck(1.5, 0, .1); cluck(1.2, .09, .08); }], boom: [.1, () => { hiss(.06, .12, 3000, 'bandpass'); hiss(.34, .17, 850); thump(140, .26, .2); }], pot: [.08, () => hiss(.14, .1, 2600, 'bandpass')],
    lvl: [.1, () => arp([523, 659, 784, 1046], .14, 'square', .042, .07)], chest: [.1, () => arp([392, 523, 659, 880, 1046], .16, 'triangle', .08, .08)], rare: [.1, () => arp([523, 784, 1046, 1318, 1568], .2, 'triangle', .08, .08)],
    legend: [.5, () => { arp([392, 523, 659, 784, 1046, 1318, 1568, 2093], .4, 'triangle', .09, .09); arp([196, 262, 330, 392], .8, 'sawtooth', .04, .18); hiss(1.2, .05, 6000, 'highpass'); }], syn: [.3, () => { arp([440, 554, 659, 880], .22, 'square', .045, .06); arp([880, 1108, 1318], .3, 'triangle', .05, .1); }],
    horn: [.5, () => { tone(440, .16, 'sawtooth', .09, 560); tone(660, .16, 'sawtooth', .09, 700, .17); tone(880, .7, 'sawtooth', .1, 520, .34); }], win: [1, () => arp([523, 523, 659, 784, 1046, 1318], .25, 'square', .05, .13)], lose: [1, () => { arp([392, 330, 262, 196], .35, 'triangle', .1, .22); cluck(.7, 1, .08); }],
    clang: [.1, () => tone(1400, .25, 'triangle', .05, 1100)], steam: [.2, () => hiss(.5, .09, 3200, 'highpass')], tap: [.03, () => tone(700, .04, 'square', .025, 900)], cluck: [.2, () => cluck(r(.9, 1.15))],
    coq: [.5, () => { tone(520, .1, 'sawtooth', .06, 600); tone(520, .1, 'sawtooth', .06, 600, .13); tone(700, .16, 'sawtooth', .07, 900, .26); tone(820, .3, 'sawtooth', .07, 230, .44); tone(190, .22, 'square', .05, 130, .74); }], // un cocorico qui finit en cri de pingouin
    swing: [.09, () => hiss(.12, .05, 1800, 'bandpass')], shoot: [.08, () => tone(620, .05, 'triangle', .028, 340)], zap: [.1, () => tone(1500, .09, 'sawtooth', .025, 200)]
  };
  const WS = { swing: 'swing', beam: 'zap', chain: 'zap', nova: 'steam', proj: 'shoot', homing: 'shoot', bounce: 'shoot', boom: 'swing', radial: 'shoot', lob: 'shoot', drone: 'shoot' };
  return {
    opt, wake, play(n) { if (!ac || !opt.son || !FX[n]) return; const t = performance.now() / 1000; if (t - (last[n] || 0) < FX[n][0]) return; last[n] = t; FX[n][1](); }, weapon(k) { if (WS[k]) this.play(WS[k]); }, get ctx() { return ac; }, sleep() { ac?.suspend(); mute?.pause(); }, resume() { if (ac) ac.resume().catch(() => { }); },
    etat: () => !ac ? 'en attente d’un toucher' : ac.state !== 'running' ? 'bloquée par le téléphone' : Music.etat(),
    // mode : menu, play, boss ; rate : allure (plus vif et plus aigu) ; duck : en sourdine derrière une fenêtre
    music(mode, rate = 1, duck = false) { if (!ac) return; Music.set(mode, rate, duck, opt.zik); }
  };
})();
