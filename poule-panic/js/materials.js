// Poule Panic : matières, textures générées et ciel. Tout est calculé au lancement, aucune image à télécharger.
const GRASS_R = 34; // côté du tapis d’herbe, en mètres
const Mat = (() => {
  const T = THREE, U = { t: { value: 0 }, pl: { value: new T.Vector3() }, eye: { value: new T.Vector3(0, 0, -12) }, noise: { value: null }, h: { value: null } };
  // courbe de couleur maison : saturation un peu relevée, hautes lumières adoucies
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) { color *= toneMappingExposure; float l = dot( color, vec3( .2126, .7152, .0722 ) ); color = max( mix( vec3( l ), color, 1.04 ), 0. ); vec3 h = max( color - .62, 0. ); return min( color, .62 ) + .38 * ( 1. - exp( -h / .38 ) ); }`);
  // ombres douces en 4 lectures au lieu de 17, bien moins de travail pour le téléphone
  T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace(/(#if defined\( SHADOWMAP_TYPE_PCF \))[\s\S]*?(#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \))/, (_, a, b) => `${a}
    vec2 tx = 1. / shadowMapSize, uv = shadowCoord.xy * shadowMapSize - .5, f = fract( uv ); uv = ( floor( uv ) + .5 ) * tx;
    shadow = mix( mix( texture2DCompare( shadowMap, uv, shadowCoord.z ), texture2DCompare( shadowMap, uv + vec2( tx.x, 0. ), shadowCoord.z ), f.x ), mix( texture2DCompare( shadowMap, uv + vec2( 0., tx.y ), shadowCoord.z ), texture2DCompare( shadowMap, uv + tx, shadowCoord.z ), f.x ), f.y );
    ${b}`);
  const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  function noiseTex() { // bruit doux répétable, trois échelles dans R, V et B
    const n = 128, d = new Uint8Array(n * n * 4), r = mulberry(77), lay = f => { const g = Array.from({ length: f * f }, r); return (x, y) => { x = x / n * f; y = y / n * f; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, k) => g[(k % f) * f + p % f]; return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); }; };
    const L = [4, 8, 16, 32, 64].map(lay); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = L.map(f => f(x, y)), k = (y * n + x) * 4; d[k] = 255 * (v[0] * .5 + v[1] * .28 + v[2] * .15 + v[3] * .07); d[k + 1] = 255 * (v[1] * .45 + v[2] * .35 + v[3] * .2); d[k + 2] = 255 * (v[3] * .55 + v[4] * .45); d[k + 3] = 255; }
    const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  U.noise.value = noiseTex();
  const radial = stops => canvasTex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, w, w); });
  const tex = {
    glow: radial([[0, 'rgba(255,255,255,1)'], [.18, 'rgba(255,255,255,.75)'], [.45, 'rgba(255,255,255,.22)'], [1, 'rgba(255,255,255,0)']]),
    puff: radial([[0, 'rgba(255,255,255,.95)'], [.5, 'rgba(255,255,255,.8)'], [.8, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]),
    shade: radial([[0, 'rgba(255,255,255,1)'], [.45, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']]),
    pool: canvasTex(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.72, 'rgba(255,255,255,.62)'); g.addColorStop(.86, 'rgba(255,255,255,1)'); g.addColorStop(.93, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); x.globalCompositeOperation = 'source-atop'; const r = mulberry(4); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r() * 46; x.fillStyle = `rgba(${r() < .5 ? '0,0,0,.14' : '255,255,255,.35'})`; x.beginPath(); x.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 3 + r() * 8, 0, 7); x.fill(); } }),
    swirl: canvasTex(128, 128, (x, w) => { x.translate(64, 64); for (let k = 0; k < 5; k++) { x.rotate(TAU / 5); for (let i = 0; i < 46; i++) { const a = i * .085, d = 6 + i * 1.22; x.fillStyle = `rgba(255,255,255,${.55 * (1 - i / 50)})`; x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, 9 - i * .13, 0, 7); x.fill(); } } }),
    wall: canvasTex(4, 64, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.6, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }),
    slash: canvasTex(8, 64, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.22, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); })
  };
  // matière « jouet » : diffus doux, contre-jour, reflet sur ce qui brille. hot : part de lumière propre (projectiles).
  function toy({ hot = 0, dissolve = false, xray = false, rim = .3 } = {}) {
    const m = new T.MeshLambertMaterial({ vertexColors: true });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float gloss; varying float vGl; varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vGl = gloss;').replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n vUp = dot( normalize( transformedNormal ), normalize( ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz ) );');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGl; varying float vUp;').replace('#include <opaque_fragment>', `
        vec3 V0 = normalize( vViewPosition ); float fr = pow( 1. - clamp( dot( normal, V0 ), 0., 1. ), 3. );
        outgoingLight += diffuseColor.rgb * fr * ${rim.toFixed(2)} * ( .55 + .9 * clamp( vUp, 0., 1. ) ) + vec3( fr * ${(rim * .28).toFixed(3)} );
        #if NUM_DIR_LIGHTS > 0
          vec3 H0 = normalize( V0 + directionalLights[ 0 ].direction ); float sp = pow( max( dot( normal, H0 ), 0. ), 48. );
          outgoingLight += vec3( sp * vGl * .9 ) + diffuseColor.rgb * vGl * fr * .8;
        #endif
        ${hot ? `outgoingLight = mix( outgoingLight, diffuseColor.rgb * 1.12, ${hot.toFixed(2)} );` : ''}
        #include <opaque_fragment>`);
      s.uniforms.uEye = U.eye; if (xray) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uEye;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
 { float k = ( vViewPosition.z - 2.5 ) / 3., q = -vViewPosition.z / uEye.z; if ( q < .9 ) k = min( k, ( length( ( -vViewPosition.xy - uEye.xy * q ) * vec2( 1., .8 ) ) - 1.5 ) / 1.1 + smoothstep( .84, .9, q ) ); if ( k < 1. ) { vec2 g = mod( floor( gl_FragCoord.xy ), 4. ); float b = mod( g.x * 5. + g.y * 7. + g.x * g.y * 3., 16. ) / 16.; if ( k <= b ) discard; } }`);
      if (dissolve) s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n { float k = ( vViewPosition.z - 6.2 ) / 3.2; if ( k < 1. ) { vec2 g = mod( floor( gl_FragCoord.xy ), 4. ); float b = mod( g.x * 5. + g.y * 7. + g.x * g.y * 3., 16. ) / 16.; if ( k <= b ) discard; } }');
    }; m.customProgramCacheKey = () => 'toy' + hot + dissolve + xray + rim; return m;
  }
  // sol : herbe, sable, neige, carrelage ou régolithe selon la carte ; la roche apparaît dans les pentes
  function ground(kind, rock) {
    const m = new T.MeshLambertMaterial({ vertexColors: true }), u = { uRock: { value: Geo.col(rock).clone() } };
    const K = { desert: 'float w = sin( ( vW.x * .8 + vW.z * .35 + n1 * 9. ) * 2.2 ); d *= .97 + .07 * w;', cuisine: 'vec2 c = vW.xz / 2.4; vec2 f = abs( fract( c ) - .5 ); float ln = smoothstep( .47, .492, max( f.x, f.y ) ); float ck = mod( floor( c.x ) + floor( c.y ), 2. ); d *= mix( .84, 1.2, ck ); d = mix( d, d * .45, ln ); gl0 = ( 1. - ln ) * .5;', glace: 'gl0 = smoothstep( .5, .7, n1 ) * .7; d = mix( d, d * vec3( .74, .9, 1.06 ), gl0 );', lune: 'float cr = smoothstep( .56, .6, n2 ) - smoothstep( .6, .7, n2 ); d *= 1. - .22 * smoothstep( .6, .7, n2 ) + .16 * cr;', marais: 'd = mix( d, d * vec3( .7, .72, .6 ), smoothstep( .52, .66, n1 ) );' }[kind] || 'd = mix( d, d * vec3( 1.16, 1.06, .8 ), smoothstep( .52, .7, n1 ) * .7 );';
    m.onBeforeCompile = s => {
      // les grandes nappes de couleur sont calculées par sommet ; seul le grain fin et la roche se calculent par pixel
      Object.assign(s.uniforms, u, { uN: U.noise, uT: U.t }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D uN; uniform float uT; varying vec3 vW; varying float vSl; varying vec3 vNn;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vW = position; vSl = ( 1. - normal.y ) * ( 1. - .85 * smoothstep( 73., 76., max( abs( vW.x ), abs( vW.z ) ) ) ); vNn = vec3( texture2D( uN, vW.xz * .021 ).r, texture2D( uN, vW.xz * .06 + .3 ).g, .84 + .26 * smoothstep( .34, .62, texture2D( uN, vW.xz * .0065 + uT * .004 ).r ) );`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uN; uniform vec3 uRock; varying vec3 vW; varying float vSl; varying vec3 vNn; float gl0;').replace('#include <color_fragment>', `#include <color_fragment>
        gl0 = 0.; float n1 = vNn.x, n2 = ${kind === 'lune' ? 'texture2D( uN, vW.xz * .06 + .3 ).g' : 'vNn.y'}, n3 = texture2D( uN, vW.xz * .31 ).b; vec3 d = diffuseColor.rgb; d *= ( .84 + .28 * n2 ) * ( .86 + .26 * n3 ); ${K}
        if ( vSl > .04 ) { float rk = smoothstep( .1, .3, vSl + ( n3 - .5 ) * .1 ), st = texture2D( uN, vec2( ( vW.x + vW.z ) * .05, vW.y * .34 ) ).g; d = mix( d, uRock * ( .55 + .75 * st ) * ( .82 + .36 * n3 ), rk ); d *= 1. + .3 * smoothstep( .05, .12, vSl ) * ( 1. - rk ); gl0 *= 1. - rk; }
        diffuseColor.rgb = d * vNn.z;`)
        .replace('#include <opaque_fragment>', `#if NUM_DIR_LIGHTS > 0
          vec3 H0 = normalize( normalize( vViewPosition ) + directionalLights[ 0 ].direction ); outgoingLight += vec3( pow( max( dot( normal, H0 ), 0. ), 60. ) * gl0 * .5 );
        #endif
        #include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'sol' + kind; return m;
  }
  // herbe : un tapis qui suit la poule, posé sur le relief par le processeur graphique
  function grass() {
    const u = { uH: U.h, uC: { value: null }, uP: U.pl, uT: U.t, uTip: { value: new T.Color() }, uS: { value: 1 } }, m = new T.MeshLambertMaterial({ side: T.DoubleSide }); m.u = u;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 inst; uniform sampler2D uH, uC; uniform vec3 uP; uniform float uT, uS; varying vec3 vGc; varying float vTp; vec3 gW;`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( 0., 1., 0. );').replace('#include <begin_vertex>', `
        const float R = ${GRASS_R.toFixed(1)}; vec2 c = uP.xz + mod( inst.xy - uP.xz, R ) - R * .5; vec4 cm = texture2D( uC, ( c + ${HF}. ) / ${N}. ); float far = 1. - smoothstep( R * .36, R * .5, distance( c, uP.xz ) );
        float k = cm.a * far * uS * ( .6 + .8 * inst.w ); if ( cm.a < .5 ) k = 0.; float ca = cos( inst.z ), sa = sin( inst.z ); vec3 q = position; float tp = q.y; vec2 xz = mat2( ca, sa, -sa, ca ) * q.xz;
        float w = sin( uT * 1.7 + c.x * .35 + c.y * .28 ) * .16 + sin( uT * 3.9 + c.x * 1.3 ) * .06; vec2 aw = c - uP.xz; float dd = length( aw ); aw = dd > .01 ? aw / dd * ( 1. - smoothstep( .3, 1.35, dd ) ) * .55 * step( abs( uP.y - texture2D( uH, ( c + ${HF}.5 ) / ${ROW}. ).r ), 1. ) : vec2( 0. );
        xz = xz * k + ( vec2( w, w * .5 ) + aw ) * tp * tp * k; vec3 transformed = vec3( c.x + xz.x, texture2D( uH, ( c + xz + ${HF}.5 ) / ${ROW}. ).r + q.y * k - .03, c.y + xz.y ); vGc = cm.rgb * ( .9 + .25 * inst.w ); vTp = tp;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTip; varying vec3 vGc; varying float vTp;').replace('#include <color_fragment>', 'diffuseColor.rgb = mix( vGc * .82, vGc * .55 + uTip * .6, clamp( vTp * 1.1, 0., 1. ) );').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;');
    }; return m;
  }
  // taches au sol (zones d'effet) : elles épousent le relief au lieu de s'y enfoncer
  function pool() {
    const m = new T.MeshBasicMaterial({ transparent: true, opacity: .62, depthWrite: false, map: tex.pool, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, toneMapped: false });
    m.onBeforeCompile = s => { s.uniforms.uH = U.h; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D uH;').replace('#include <project_vertex>', `vec4 wp = instanceMatrix * vec4( transformed, 1. ); float gh = texture2D( uH, ( wp.xz + ${HF}.5 ) / ${ROW}. ).r + .13; if ( abs( gh - wp.y ) < 3. ) wp.y = max( gh, wp.y - .1 * step( gh, wp.y ) ); vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;`); }; return m;
  }
  function sky() {
    const u = { top: { value: new T.Color() }, mid: { value: new T.Color() }, hor: { value: new T.Color() }, sd: { value: new T.Vector3() }, sc: { value: new T.Color() }, night: { value: 0 }, cl: { value: 1 }, uT: U.t, uN: U.noise };
    const m = new T.ShaderMaterial({ uniforms: u, side: T.BackSide, depthWrite: false, depthTest: false, fog: false, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * vec4( mat3( viewMatrix ) * position * 100., 1. ); }',
      fragmentShader: `varying vec3 d; uniform vec3 top, mid, hor, sd, sc; uniform float night, cl, uT; uniform sampler2D uN;
        void main(){ vec3 v = normalize( d ); float h = max( v.y, 0. ); vec3 c = mix( hor, mid, smoothstep( .0, .2, h ) ); c = mix( c, top, smoothstep( .16, .62, h ) ); float s = max( dot( v, sd ), 0. ); c += sc * ( pow( s, 7. ) * .22 + pow( s, 80. ) * .5 ) + vec3( smoothstep( .9982, .9988, s ) ) * .8;
          vec2 p = v.xz / ( h + .16 ); float n = texture2D( uN, p * .055 + uT * .0012 ).r * .65 + texture2D( uN, p * .17 - uT * .002 ).g * .35; float k = smoothstep( .5, .68, n ) * smoothstep( .02, .2, h ) * cl; c = mix( c, mix( vec3( 1. ), sc, .25 ) * ( 1. - night * .55 ), k * .82 );
          vec2 g = floor( v.xz / ( h + .3 ) * 60. ); float r = fract( sin( dot( g, vec2( 12.9, 78.2 ) ) ) * 43758.5 ); c += night * step( .988, r ) * ( .5 + .5 * sin( uT * 2. + r * 900. ) ) * smoothstep( .05, .3, h ); gl_FragColor = vec4( c, 1. );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }); m.u = u; return m;
  }
  return { U, tex, toy, ground, grass, pool, sky };
})();
