// Version du jeu hébergée sur le site : le code ami relie les deux téléphones en direct (WebRTC), sans compte.
// Le service public de PeerJS sert seulement à ce qu'ils se trouvent ; ensuite, la partie passe d'un téléphone à l'autre.
// L'invité garde le même numéro pendant toute la partie : si la liaison tombe, il se reconnecte tout seul et reprend sa place.
(() => {
  const S = { found: 14, link: 22, retry: 3, slow: 10, mute: 6 }, now = () => performance.now() / 1000; // délais en secondes
  const oops = t => Object.assign(new Error('liaison'), { texte: t });
  let lib = null; const load = () => lib ||= new Promise((yes, no) => { const s = document.createElement('script'); s.src = 'lib/peerjs.min.js'; s.onload = yes; s.onerror = () => { lib = null; s.remove(); no(oops('Pas de connexion Internet. Vérifie ton réseau, puis réessaie.')); }; document.head.append(s); });

  window.PouleLan = {
    aide: 'Pas besoin de compte : ton ami ouvre la même page et tape ton code. Le même Wi-Fi est le plus sûr.',
    async open(code, host) {
      await load();
      return new Promise((yes, no) => {
        const room = 'poulepanic-' + code.toLowerCase(), me = Math.random().toString(36).slice(2, 12), t0 = now();
        let peer = null, conn = null, mate = null, up = false, met = false, heard = 0, tried = 0;
        const L = {
          dead: false,
          send(o) { if (!L.dead && conn?.open && !(conn.dataChannel?.bufferedAmount > 60000)) conn.send(o); }, // réseau saturé : l'envoi suivant contient tout
          close() { if (L.dead) return; L.dead = true; clearInterval(tick); document.removeEventListener('visibilitychange', check); peer?.destroy(); }
        };
        const ready = () => { if (!up) { up = true; yes(L); } }, fail = t => { if (!up && !L.dead) { L.close(); no(oops(t)); } };

        function boot() { // (re)connexion au service ; l'hôte y réserve le code
          const p = peer = host ? new Peer(room, window.POULE_PEER) : new Peer(window.POULE_PEER);
          p.on('open', () => { if (p !== peer) return; if (host) ready(); else dial(); });
          p.on('error', e => { if (p !== peer) return; if (e.type === 'browser-incompatible') fail('Ce navigateur ne permet pas le jeu à deux. Essaie avec Safari ou Chrome à jour.'); else if (e.type === 'unavailable-id' && !up) fail('Ce code est déjà pris. Crée une nouvelle partie.'); });
          if (host) p.on('connection', c => c.on('open', () => welcome(c)));
        }
        function welcome(c) { // côté hôte : un seul ami, le même jusqu'à la fin de la partie
          const id = String(c.metadata?.id || ''), taken = mate && mate !== id && (conn?.open && now() - heard < S.mute || L.busy?.());
          if (taken || L.dead) { c.send({ plein: 1 }); setTimeout(() => c.close(), 1000); return; }
          const old = conn; mate = id; conn = c; heard = now(); if (old && old !== c) old.close();
          c.on('data', o => { if (c === conn) { heard = now(); L.recv?.(o, id); } }); c.send({ ok: 1 });
        }
        function dial() { // côté invité
          if (L.dead || !peer?.open) return; tried = now(); const old = conn, c = conn = peer.connect(room, { serialization: 'json', reliable: false, metadata: { id: me } }); old?.close(); if (!c) return;
          c.on('open', () => { if (c === conn) met = true; });
          c.on('data', o => { if (c !== conn || !o) return; heard = now(); if (o.plein) { fail('Cette partie a déjà deux joueurs.'); L.full?.(); } else if (o.ok) ready(); else L.recv?.(o, 'hote'); });
        }
        function check() {
          if (L.dead || document.hidden) return; const t = now();
          if (peer.destroyed) boot(); else if (peer.disconnected) { try { peer.reconnect(); } catch { boot(); } }
          if (!host && t - tried > (conn?.peerConnection?.remoteDescription && !conn.open ? S.slow : S.retry) && !(conn?.open && t - heard < S.mute)) dial(); // déjà en train de se relier : on lui laisse plus de temps
          if (up) return;
          const seen = met || !!conn?.peerConnection?.remoteDescription;
          if (host) { if (t - t0 > S.found) fail('Le service qui relie les téléphones ne répond pas. Vérifie ta connexion Internet, puis réessaie.'); }
          else if (!seen && t - t0 > S.found) fail(peer.open ? `Aucune partie avec le code ${code}. Vérifie les lettres, et que ton ami a le jeu ouvert à l’écran.` : 'Le service qui relie les téléphones ne répond pas. Vérifie ta connexion Internet, puis réessaie.');
          else if (t - t0 > S.link) fail('J’ai trouvé la partie, mais vos téléphones n’arrivent pas à se parler. Mettez-vous sur le même Wi-Fi, ou connecte-toi au partage de connexion de ton ami.');
        }
        boot(); const tick = setInterval(check, 1000); document.addEventListener('visibilitychange', check);
      });
    }
  };
})();
