// ===== ENTORNO: lo que rodea al tablero =====
// El nivel ya no es una maqueta que flota: el suelo sigue en todas las direcciones hasta salirse de la
// pantalla y al fondo hay sierras, cordillera y cielo, distintos en cada capítulo.
// Se arma en un grupo girado como la cámara: x = derecha de la pantalla, z = hacia el que mira.
const ENTORNO = (() => {
  const P = DECOR.parts, mat = P.mat;
  const FAR = 30;                       // hasta dónde siguen calles, vías y suelos (mundo)
  const rng = seed => { let s = (seed * 7919) % 2147483647 || 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const wave = (x, z) => Math.sin(x * 0.31 + z * 0.17) * 0.5 + Math.sin(z * 0.43 - x * 0.21 + 1.7) * 0.3 + Math.sin(x * 0.97 + z * 0.71) * 0.2;
  const rgb = h => [(h >> 16 & 255), (h >> 8 & 255), (h & 255)];
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
  const css = h => '#' + h.toString(16).padStart(6, '0');

  // Colores de cada hora: cielo de arriba al horizonte, bruma, sierras (lejos, medio, cerca) y nieve
  const CIELO = {
    dia:       { top: 0x3f86cc, mid: 0x8fc2e8, low: 0xe6efe9, haze: 0xd3dfe0, far: 0x8ea3c4, med: 0x7d8f9c, near: 0x7c8468, snow: 0xffffff, sun: [0.72, 0.13, 26, 0xfffbe8] },
    tarde:     { top: 0x52659e, mid: 0xdc9486, low: 0xffd69a, haze: 0xf0b98c, far: 0x8f6f8e, med: 0x7d5a72, near: 0x6a4c50, snow: 0xffdcc4, sun: [0.3, 0.4, 34, 0xfff0c4] },
    anochecer: { top: 0x272c56, mid: 0x7b5b8a, low: 0xe79a80, haze: 0x8f6a86, far: 0x5c4a78, med: 0x463b66, near: 0x352f52, snow: 0xe2c6dc, stars: 60 },
    noche:     { top: 0x0d1330, mid: 0x28315e, low: 0x5a5a88, haze: 0x343c66, far: 0x36406e, med: 0x283158, near: 0x1d2544, snow: 0xb9c4e6, stars: 150, moon: [0.8, 0.16, 15] },
    luna:      { top: 0x0c1636, mid: 0x25386e, low: 0x6478a8, haze: 0x3a4a78, far: 0x415488, med: 0x2c3c6a, near: 0x1f2c50, snow: 0xe6eeff, stars: 130, moon: [0.76, 0.2, 30] },
    alba:      { top: 0x3a3f78, mid: 0xb67a9a, low: 0xffc89a, haze: 0xd49a98, far: 0x7e6690, med: 0x674f78, near: 0x533f5e, snow: 0xffdfd6, stars: 14, sun: [0.3, 0.47, 30, 0xfff2cc] },
    fiesta:    { top: 0x150e30, mid: 0x47265e, low: 0xc0605a, haze: 0x5a3258, far: 0x43295c, med: 0x321f4a, near: 0x241838, snow: 0xb49ac4, stars: 70 },
  };

  // ---------- telón de fondo pintado (cielo + sierras) ----------
  const BW = 84, BH = 17, PX = 34;      // tamaño en el mundo y puntos por unidad
  function telon(sky, theme, seed) {
    const C = CIELO[sky] || CIELO.noche, R = rng(seed + 3);
    const cv = document.createElement('canvas'); cv.width = BW * PX; cv.height = BH * PX;
    const x = cv.getContext('2d'), W = cv.width, H = cv.height, base = H * 0.72;   // línea del horizonte
    const g = x.createLinearGradient(0, H * 0.02, 0, base); g.addColorStop(0, css(C.top)); g.addColorStop(0.55, css(C.mid)); g.addColorStop(1, css(C.low));
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < (C.stars || 0) * 3; i++) { x.globalAlpha = 0.25 + R() * 0.7; x.fillStyle = '#fff'; const r = 0.7 + R() * 1.5; x.beginPath(); x.arc(R() * W, R() * base * 0.75, r, 0, 7); x.fill(); }
    x.globalAlpha = 1;
    const astro = (px, py, r, color, halo) => {
      const cx = W * 0.5 + (px - 0.5) * 24 * PX, cy = py * base + H * 0.12;
      const h = x.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * halo); h.addColorStop(0, color + 'aa'); h.addColorStop(0.25, color + '40'); h.addColorStop(1, color + '00');
      x.fillStyle = h; x.fillRect(cx - r * halo, cy - r * halo, r * halo * 2, r * halo * 2);
      x.fillStyle = color; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
    };
    if (C.sun) astro(C.sun[0], C.sun[1], C.sun[2], css(C.sun[3]), 8);
    if (C.moon) { astro(C.moon[0], C.moon[1], C.moon[2], '#fff8e2', 6); }
    // nubes alargadas
    if (sky !== 'noche') for (let i = 0; i < 16; i++) {
      const cx = R() * W, cy = base * (0.15 + R() * 0.6), w = 130 + R() * 330, h = 7 + R() * 15;
      const cg = x.createRadialGradient(0, 0, 0, 0, 0, 1), a = sky === 'dia' ? 0.6 : 0.2; const [r1, g1, b1] = rgb(sky === 'dia' ? 0xffffff : C.low);
      cg.addColorStop(0, `rgba(${r1},${g1},${b1},${a})`); cg.addColorStop(1, `rgba(${r1},${g1},${b1},0)`);
      x.save(); x.translate(cx, cy); x.scale(w, h); x.fillStyle = cg; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore();
    }
    // una cadena de sierras facetada: cara al sol clara, cara en sombra oscura, nieve arriba
    const sierra = (y0, hMin, hMax, step, color, dark, light, nieve) => {
      let px = -step; const pk = [];
      while (px < W + step) { pk.push([px, y0 - (hMin + R() * (hMax - hMin)) * PX]); const v = px + step * (0.4 + R() * 0.35); pk.push([v, y0 - hMin * PX * (0.25 + R() * 0.4)]); px = v + step * (0.35 + R() * 0.4); }
      const yb = y0 + 2 * PX;
      for (let i = 0; i < pk.length - 1; i++) {
        const [ax, ay] = pk[i], [bx, by] = pk[i + 1], up = by < ay;
        x.fillStyle = up ? light : dark; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.lineTo(bx, yb); x.lineTo(ax, yb); x.fill();
        x.strokeStyle = x.fillStyle; x.lineWidth = 1.5; x.stroke();
      }
      for (let i = 0; i < pk.length; i += 2) {   // contrafuertes: la arista baja en zigzag y parte la luz de la sombra
        const [cx, cy] = pk[i], hh = y0 - cy; if (hh < 6) continue;
        const pts = [[cx, cy]]; let yy = cy, xx = cx; while (yy < y0) { yy += hh * (0.16 + R() * 0.12); xx += (R() - 0.42) * hh * 0.3; pts.push([xx, yy]); }
        x.fillStyle = color; x.beginPath(); x.moveTo(cx, cy); pts.forEach(p => x.lineTo(p[0], p[1])); x.lineTo(pts[pts.length - 1][0] - hh * 0.5, y0); for (let k = pts.length - 2; k > 0; k--) x.lineTo(pts[k][0] - (k + 1) * hh * 0.075, pts[k][1] + hh * 0.05); x.fill();
        if (nieve && hh > hMax * PX * 0.42) {
          const s = hh * (0.3 + R() * 0.14), L = pk[i - 1] || [cx - step, y0], D = pk[i + 1] || [cx + step, y0];
          const at = (q, d) => { const t = Math.min(0.8, d / Math.max(1, q[1] - cy)); return [cx + (q[0] - cx) * t, cy + (q[1] - cy) * t]; };
          const a = at(L, s), b = at(D, s * 0.9);
          x.fillStyle = nieve; x.beginPath(); x.moveTo(cx, cy); x.lineTo(a[0], a[1]); for (let k = 1; k < 6; k++) x.lineTo(a[0] + (b[0] - a[0]) * k / 6, a[1] + (b[1] - a[1]) * k / 6 + (k % 2 ? 1 : -0.5) * s * 0.3); x.lineTo(b[0], b[1]); x.fill();
          x.fillStyle = 'rgba(40,50,100,.2)'; x.beginPath(); x.moveTo(cx, cy); x.lineTo(b[0], b[1]); x.lineTo(cx + (b[0] - cx) * 0.3, b[1] + s * 0.12); x.fill();
        }
      }
    };
    const alto = theme === 'tren' ? 1.7 : theme === 'teatro' ? 1 : 1.35;
    sierra(base, 1.6 * alto, 4.3 * alto, 250, mix(C.far, C.near, 0.12), mix(C.far, C.near, 0.4), mix(C.far, C.low, 0.14), css(C.snow));
    bruma(base - 2.4 * PX, base, 0.55);
    sierra(base + 0.3 * PX, 0.7 * alto, 2.1 * alto, 170, mix(C.med, C.low, 0.1), mix(C.med, C.near, 0.35), mix(C.med, C.low, 0.24), theme === 'tren' ? css(C.snow) : null);
    bruma(base - 0.8 * PX, base + 0.5 * PX, 0.45);
    function bruma(y0, y1, a) { const [r1, g1, b1] = rgb(C.haze), q = x.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, `rgba(${r1},${g1},${b1},0)`); q.addColorStop(1, `rgba(${r1},${g1},${b1},${a})`); x.fillStyle = q; x.fillRect(0, y0, W, y1 - y0); }
    const night = !!C.stars && sky !== 'alba';
    if (theme === 'via') {   // la ciudad: edificios con ventanas prendidas
      for (let k = 0; k < 2; k++) {
        let bx = -20; x.fillStyle = mix(k ? C.near : C.med, C.haze, k ? 0.05 : 0.4);
        while (bx < W) { const w = 40 + R() * 70, h = (0.9 + R() * (k ? 1.3 : 2.3)) * PX; x.fillStyle = mix(k ? C.near : C.med, C.haze, (k ? 0.05 : 0.4) + R() * 0.1); x.fillRect(bx, base + 0.4 * PX - h, w, h + 90);
          for (let yy = base + 0.4 * PX - h + 7; yy < base + 10; yy += 11) for (let xx = bx + 6; xx < bx + w - 8; xx += 11) if (R() < 0.34) { x.fillStyle = R() < 0.8 ? '#ffd38acc' : '#ffb0a0aa'; x.fillRect(xx, yy, 5, 6); }
          bx += w + R() * 14; }
      }
    } else {
      // lomas de pie de monte con árboles o álamos en silueta
      x.fillStyle = mix(C.near, C.haze, 0.3); x.beginPath(); x.moveTo(0, H);
      for (let i = 0; i <= 80; i++) x.lineTo(i * W / 80, base + 0.25 * PX - (0.5 + 0.35 * Math.sin(i * 0.5 + seed) + 0.2 * Math.sin(i * 1.3)) * PX * (theme === 'teatro' ? 1.4 : 0.75));
      x.lineTo(W, H); x.fill();
      x.fillStyle = mix(C.near, C.haze, 0.1);
      if (theme !== 'teatro') for (let i = 0; i < 17; i++) { let ax = R() * W; const n = 4 + R() * 9; for (let k = 0; k < n; k++) { const h = (0.55 + R() * 0.45) * PX; x.beginPath(); x.ellipse(ax, base + 0.5 * PX - h * 0.6, h * 0.15, h * 0.75, 0, 0, 7); x.fill(); ax += 10 + R() * 5; } }
      else for (let i = 0; i < 420; i++) { x.beginPath(); x.arc(R() * W, base + (0.15 - R() * 0.8) * PX + 12, 2 + R() * 4, 0, 7); x.fill(); }
      if (night) for (let i = 0; i < 60; i++) { x.fillStyle = R() < 0.8 ? '#ffc978' : '#fff0c8'; x.globalAlpha = 0.5 + R() * 0.5; x.fillRect(R() * W, base + (0.2 + R() * 0.25) * PX, 2.5, 2.5); }
      x.globalAlpha = 1;
    }
    const q = x.createLinearGradient(0, base + 0.1 * PX, 0, base + 1.2 * PX); const [r1, g1, b1] = rgb(C.haze); q.addColorStop(0, `rgba(${r1},${g1},${b1},0)`); q.addColorStop(1, `rgba(${r1},${g1},${b1},1)`); x.fillStyle = q; x.fillRect(0, base, W, H - base);
    const t = new THREE.CanvasTexture(cv); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshBasicMaterial({ map: t, fog: false, depthWrite: false }));
    m.renderOrder = -10; m.userData.base = BH * (0.5 - 0.72);   // altura del horizonte dentro del plano
    m.userData.dispose = () => { t.dispose(); m.material.dispose(); };
    return m;
  }

  // ---------- suelo ----------
  const TEX = {};
  // grano del suelo dibujado en un mosaico que se repite sin costura
  function grano(kind) {
    if (TEX[kind]) return TEX[kind];
    const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), R = rng(kind.length * 31 + 5);
    x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, N, N);
    const dab = (px, py, f) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) if (px + ox > -70 && px + ox < N + 70 && py + oy > -70 && py + oy < N + 70) f(px + ox, py + oy); };
    for (let i = 0; i < 70; i++) { const v = R() < 0.5 ? 0 : 255, r = 22 + R() * 46; dab(R() * N, R() * N, (a, b) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(${v},${v},${v},.10)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }); }
    if (kind === 'pasto') {
      for (let i = 0; i < 5200; i++) { const v = 130 + R() * 120, l = 5 + R() * 8, a = -Math.PI / 2 + (R() - 0.5); x.strokeStyle = `rgba(${v},${v + 6},${v - 20},.55)`; x.lineWidth = 1.4; dab(R() * N, R() * N, (px, py) => { x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }); }
    } else {
      const n = kind === 'ripio' ? 2600 : 900;
      for (let i = 0; i < n; i++) { const v = 120 + R() * 135, r = kind === 'ripio' ? 1.4 + R() * 3.2 : 0.8 + R() * 2.2, px = R() * N, py = R() * N, e = 0.6 + R() * 0.4; dab(px, py, (a, b) => { x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.ellipse(a + 1, b + 1.3, r, r * e, 0, 0, 7); x.fill(); x.fillStyle = `rgba(${v},${v},${v},.75)`; x.beginPath(); x.ellipse(a, b, r, r * e, 0, 0, 7); x.fill(); }); }
      if (kind === 'tierra') for (let i = 0; i < 26; i++) { x.strokeStyle = 'rgba(0,0,0,.10)'; x.lineWidth = 1.2; let a = R() * N, b = R() * N; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 5; k++) { a += (R() - 0.5) * 40; b += (R() - 0.5) * 40; x.lineTo(a, b); } x.stroke(); }
    }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return TEX[kind] = t;
  }
  // colores: tierra firme, manchas y pasto según el capítulo
  const PISO = {
    finca: { kind: 'tierra', a: 0xb08a5c, b: 0x8c6b45, c: 0x7f8a48, verde: 0.42 },
    bodega: { kind: 'tierra', a: 0xb08a5c, b: 0x8c6b45, c: 0x7f8a48, verde: 0.38 },
    tren: { kind: 'ripio', a: 0xa39684, b: 0x82766a, c: 0x7d8055, verde: 0.22, plano: true },
    playa: { kind: 'ripio', a: 0xbda37a, b: 0x9a8058, c: 0x8a8a52, verde: 0.16, plano: true },
    via: { kind: 'ripio', a: 0x9a8f86, b: 0x857a74, c: 0x857a74, verde: 0 },
    teatro: { kind: 'tierra', a: 0x9c8a66, b: 0x7d6d4c, c: 0x66743f, verde: 0.6 },
    escena: { kind: 'tierra', a: 0x8a7f58, b: 0x6f6946, c: 0x5b6638, verde: 0.55, plano: true },
    parque: { kind: 'pasto', a: 0x7d9a4c, b: 0x64803e, c: 0x5b7a3a, verde: 0.7, plano: true },
  };
  function suelo(E, zB, zFar, piso) {
    const x0 = -44, x1 = 44, z0 = zFar, z1 = 36, nx = 130, nz = 100;
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate(0, 0, (z0 + z1) / 2);
    const p = g.attributes.position, uv = g.attributes.uv, col = [], v = new THREE.Vector3();
    const A = new THREE.Color(piso.a), B = new THREE.Color(piso.b), C = new THREE.Color(piso.c), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i), lz = p.getZ(i); v.set(lx, 0, lz); E.local2board(v);
      const out = Math.max(Math.abs(v.x) - E.hx, Math.abs(v.z) - E.hz);   // distancia al borde del tablero
      const n = wave(v.x * 1.3, v.z * 1.3), m = wave(v.x * 3.3 + 9, v.z * 3.1);
      let y = piso.plano ? 0 : Math.max(0, Math.min(1, (out - 1.5) / 3)) * (0.10 + n * 0.12);
      if (lz < zB) { const u = Math.min(1, (zB - lz) / Math.max(1, zB - zFar)); y += u * u * (piso.liso ? 0 : 0.7) * (1 + n * 0.5); }
      p.setY(i, y - 0.002);
      uv.setXY(i, v.x / 5, v.z / 5);
      c.copy(A).lerp(B, Math.max(0, Math.min(1, 0.45 + n * 0.55 + m * 0.2)));
      const gr = Math.max(0, Math.min(1, (m * 0.7 + n * 0.5 + piso.verde * 1.6 - 0.75) * 2.2)) * Math.min(1, piso.verde * 2);
      c.lerp(C, gr * (out > -0.5 ? 0.85 : 0.5));
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: grano(piso.kind), vertexColors: true, color: 0xffffff }));
    m.receiveShadow = true; return m;
  }

  // ---------- cosas repetidas, dibujadas de una sola vez ----------
  function instancias(geo, material, list, cast = true) {
    const im = new THREE.InstancedMesh(geo, material, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    list.forEach((o, i) => { e.set(o.rx || 0, o.ry || 0, 0); q.setFromEuler(e); const s = o.s || 1; m.compose(new THREE.Vector3(o.x, o.y || 0, o.z), q, new THREE.Vector3(s * (o.sx || 1), s * (o.sy || 1), s * (o.sz || 1))); im.setMatrixAt(i, m); if (o.c) im.setColorAt(i, new THREE.Color(o.c)); });
    im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; return im;
  }
  let MATA = null;
  function mataGeo() {   // mata de pasto: 7 hojas finas
    if (MATA) return MATA;
    const v = [], R = rng(77);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, r = 0.03 + R() * 0.05, h = 0.14 + R() * 0.12, lean = 0.08 + R() * 0.07, cx = Math.cos(a) * r, cz = Math.sin(a) * r, w = 0.016; const dx = -Math.sin(a) * w, dz = Math.cos(a) * w; v.push(cx - dx, 0, cz - dz, cx + dx, 0, cz + dz, cx + Math.cos(a) * lean, h, cz + Math.sin(a) * lean); }
    MATA = new THREE.BufferGeometry(); MATA.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    const n = []; for (let i = 0; i < v.length / 3; i++) n.push(0, 1, 0); MATA.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); MATA.userData.keep = true; return MATA;
  }
  let PIEDRA = null;
  function piedraGeo() { if (!PIEDRA) { PIEDRA = new THREE.DodecahedronGeometry(0.1, 0); PIEDRA.userData.keep = true; } return PIEDRA; }

  // Resplandor alrededor de cada luz cálida
  let HALO = null;
  function haloTex() {
    if (HALO) return HALO;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,255,255,.55)'); g.addColorStop(0.4, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return HALO = new THREE.CanvasTexture(cv);
  }
  function halo(color, size, op) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    s.scale.set(size, size, 1); return s;
  }

  // Graderías en semicírculo alrededor del escenario, como las del Teatro Griego Frank Romero Day:
  // tramo recto de medio ancho S, centro en zc y filas que se abren y suben con el radio.
  function anfiteatro(board, o) {
    const g = new THREE.Group(); board.add(g);
    const N = 40, S = o.S, zc = o.zc, L = o.brazo || 10;
    const camino = [];   // [x, z, nx, nz, largo] a radio 0: brazo derecho, arco, fondo, arco, brazo izquierdo
    camino.push([S, zc + L, 1, 0]); camino.push([S, zc + L / 2, 1, 0]);
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI / 2; camino.push([S, zc, Math.cos(a), -Math.sin(a)]); }
    const nS = Math.max(1, Math.round(S));
    for (let i = 1; i < nS * 2; i++) camino.push([S - i * S / nS, zc, 0, -1]);
    for (let i = N; i >= 0; i--) { const a = i / N * Math.PI / 2; camino.push([-S, zc, -Math.cos(a), -Math.sin(a)]); }
    camino.push([-S, zc + L / 2, -1, 0]); camino.push([-S, zc + L, -1, 0]);
    const pos = [], uv = [], col = [], idx = [];
    const tira = (r0, y0, r1, y1, shade) => {
      const b = pos.length / 3; let s = 0, pr = null;
      camino.forEach(([x, z, nx, nz], i) => {
        const a = [x + nx * r0, y0, z + nz * r0], c = [x + nx * r1, y1, z + nz * r1];
        if (pr) s += Math.hypot(c[0] - pr[0], c[2] - pr[2]); pr = c;
        const w = Math.hypot(r1 - r0, y1 - y0), k = shade * (0.95 + 0.05 * Math.sin(i * 2.3 + r0 * 5));
        pos.push(...a, ...c); uv.push(s / 1.6, 0, s / 1.6, Math.max(0.25, w / 1.6)); col.push(k, k, k * 0.97, k, k, k * 0.97);
        if (i) { const q = b + i * 2; idx.push(q - 2, q - 1, q, q, q - 1, q + 1); }
      });
    };
    let r = o.r0, y = o.y0 || 0;
    const filas = [];
    const def = (o.primeras || []).concat(Array.from({ length: o.filas }, () => [o.fondo, o.alto]));
    if (o.orquesta) { tira(0, 0.004, r, 0.004, 1.12);
      const b = pos.length / 3; [[-S, zc], [S, zc], [-S, zc + L], [S, zc + L]].forEach(([x, z]) => { pos.push(x, 0.004, z); uv.push(x / 1.6, z / 1.6); col.push(1.12, 1.12, 1.09); }); idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    def.forEach(([fondo, alto], i) => {
      const y1 = y + alto; tira(r, y, r, y1, 0.8); tira(r, y1, r + 0.12, y1, 1.75); tira(r + 0.12, y1, r + fondo, y1, 1.4); if (i >= (o.primeras || []).length) filas.push([r, y1]); r += fondo; y = y1;
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: o.tex, vertexColors: true, color: o.color || 0xe4dac8, side: THREE.DoubleSide })); m.receiveShadow = true; m.castShadow = true; g.add(m);
    // pasillos con escalones y lucecitas
    const esc = [], luz = [];
    const punto = (u, rr) => { const j = u * (camino.length - 1), a = camino[Math.floor(j)], b = camino[Math.min(camino.length - 1, Math.floor(j) + 1)], f = j % 1; const x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f; let nx = a[2] + (b[2] - a[2]) * f, nz = a[3] + (b[3] - a[3]) * f; const l = Math.hypot(nx, nz); nx /= l; nz /= l; return [x + nx * rr, z + nz * rr, nx, nz]; };
    (o.pasillos || [0.2, 0.35, 0.5, 0.65, 0.8]).forEach(u => filas.forEach(([rr, yy], i) => {
      for (let k = 0; k < 2; k++) { const [x, z, nx, nz] = punto(u, rr - 0.13 + k * o.fondo * 0.5), ry = Math.atan2(nx, nz); const h = o.alto * 0.5; esc.push({ x, z, y: yy - o.alto + h * (k + 1) - h / 2 + (k ? 0.02 : 0), ry, sx: 0.9, sy: h, sz: o.fondo * 0.5 }); }
      if (i % 2 === 0) { const [x, z, nx, nz] = punto(u, rr + 0.1); luz.push([x + nz * 0.55, yy + 0.06, z - nx * 0.55]); }
    }));
    const eg = new THREE.BoxGeometry(1, 1, 1); g.add(instancias(eg, new THREE.MeshLambertMaterial({ color: 0xd9cfba }), esc, false));
    g.add(instancias(new THREE.SphereGeometry(0.045, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffd890 }), luz.map(([x, yy, z]) => ({ x, y: yy, z })), false));
    luz.forEach(([x, yy, z], i) => { if (o.halos !== false && i % 2 === 0) { const h = halo(0xffb860, 0.9, 0.35); h.position.set(x, yy, z); g.add(h); } });
    // el cerro: la gradería termina en la ladera
    const hp = [], hc = [], hi = [], T = new THREE.Color(o.cerro || 0x7c7648), T2 = new THREE.Color(o.cerro2 || 0x565c34), cc = new THREE.Color(); const anillos = o.anillos || 8;
    for (let k = 0; k <= anillos; k++) camino.forEach(([x, z, nx, nz], i) => { const rr = r + (k ? 0.15 + k * 0.95 : 0), px = x + nx * rr, pz = z + nz * rr, w = wave(px * 1.4, pz * 1.4), hh = y + (k ? 0.1 + k * 0.34 + w * 0.25 * Math.min(1, k / 2) - (k > anillos - 3 ? (k - anillos + 3) * 1.6 : 0) : 0); hp.push(px, hh, pz); cc.copy(T).lerp(T2, 0.5 + 0.5 * Math.sin(w * 5 + k)); hc.push(cc.r, cc.g, cc.b); if (k && i) { const q = k * camino.length + i, u = q - camino.length; hi.push(u - 1, q - 1, u, u, q - 1, q); } });
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3)); hg.setIndex(hi); hg.computeVertexNormals();
    const hm = new THREE.Mesh(hg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); hm.receiveShadow = true; g.add(hm);
    return { g, punto, rFin: r, yFin: y, filas, cerro: (u, k) => { const [x, z] = punto(u, r + 0.15 + k * 0.95), w = wave(x * 1.4, z * 1.4); return [x, y + 0.1 + k * 0.34 + w * 0.25 * Math.min(1, k / 2), z]; } };
  }

  // ---------- armado ----------
  // ctx: { theme, scene, sky, ext, az, LV, toW, seed, clear(x, z) }
  function build(board, ctx) {
    const G = new THREE.Group(); G.rotation.y = ctx.az; board.add(G);
    const { ext, az, theme, scene, sky } = ctx, C = CIELO[sky] || CIELO.noche, R = rng(ctx.seed + 17), night = !!C.stars;
    const ca = Math.cos(az), sa = Math.sin(az);
    const toL = (x, z) => [x * ca - z * sa, x * sa + z * ca];
    const E = { hx: (ext.x1 - ext.x0) / 2, hz: (ext.z1 - ext.z0) / 2, local2board: v => { const x = v.x * ca + v.z * sa, z = -v.x * sa + v.z * ca; v.x = x; v.z = z; return v; } };
    const esq = [[ext.x0, ext.z0], [ext.x1, ext.z0], [ext.x0, ext.z1], [ext.x1, ext.z1]].map(([x, z]) => toL(x, z));
    const zB = Math.min(...esq.map(p => p[1])) - (ctx.fondo || 0), zF = Math.max(...esq.map(p => p[1]));
    const zFar = zB - (ctx.largo || 7);
    const piso = Object.assign({}, PISO[ctx.piso || theme] || PISO.finca, theme === 'via' ? { plano: true, liso: true } : {});
    G.add(suelo(E, zB, zFar, piso));
    const back = telon(sky, theme, ctx.seed); G.add(back);
    // el telón queda paralelo a la pantalla, apoyado en el borde lejano del suelo
    const el = ctx.el, yEdge = piso.liso ? 0 : 0.45;
    back.rotation.x = -el;
    { const h = back.userData.base; const cy = yEdge - 0.25, cz = zFar + 0.4; back.position.set(0, cy - h * Math.cos(el) + (ctx.sube || 0) / Math.cos(el), cz - h * Math.sin(el)); }
    // se corre hacia atrás sobre la línea de la cámara para que no corte nada del escenario
    back.position.y -= Math.sin(el) * 40; back.position.z -= Math.cos(el) * 40;
    // matas de pasto y piedras en todo lo libre
    const matas = [], piedras = [], v = new THREE.Vector3();
    const nM = Math.round(620 * Math.min(1, piso.verde * 1.5 + 0.1));
    if (theme !== 'via') for (let i = 0; i < nM; i++) {
      v.set((R() - 0.5) * 40, 0, zB - 5 + R() * (zF - zB + 13)); E.local2board(v);
      if (!ctx.clear(v.x, v.z) || wave(v.x * 1.3, v.z * 1.3) + piso.verde * 1.4 < 0.35 + R() * 0.5) continue;
      const k = 0.55 + R() * 0.6; matas.push({ x: v.x, y: 0, z: v.z, ry: R() * 6, s: k, c: [0x76863e, 0x8b8a4a, 0x5f7838, 0x96894e][Math.floor(R() * 4)] });
    }
    if (theme !== 'via') for (let i = 0; i < 150; i++) {
      v.set((R() - 0.5) * 40, 0, zB - 5 + R() * (zF - zB + 13)); E.local2board(v); if (!ctx.clear(v.x, v.z)) continue;
      piedras.push({ x: v.x, y: 0.02, z: v.z, ry: R() * 6, rx: R() * 3, s: 0.35 + R() * R() * 1.5, sy: 0.7, c: [0x9a8f80, 0xb0a490, 0x877a6c][Math.floor(R() * 3)] });
    }
    if (matas.length) { const im = instancias(mataGeo(), new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), matas, false); im.receiveShadow = false; board.add(im); }
    if (piedras.length) board.add(instancias(piedraGeo(), new THREE.MeshLambertMaterial({ color: 0xffffff }), piedras));
    // punto del horizonte (con un poco de sierra) para encuadrar la vista panorámica
    const hz = new THREE.Vector3(0, yEdge + (ctx.sube || 0) / Math.cos(el) + 2.6, zFar).applyAxisAngle(new THREE.Vector3(0, 1, 0), az);
    return { G, E, zB, zF, zFar, night, C, toL, R, horizonte: hz };
  }

  // Bruma del color del horizonte: solo toca lo que está detrás del tablero
  function niebla(scene, info, dist, el) {
    const n = dist - info.zB * Math.cos(el) + 1.5, f = dist - info.zFar * Math.cos(el) + 5;
    scene.fog = new THREE.Fog(info.C.haze, n, f);
  }

  return { build, niebla, anfiteatro, instancias, halo, CIELO, FAR, rng };
})();

// ---------- lo propio de cada capítulo ----------
// Va aparte porque usa las piezas de Blender (TREN), que se cargan después.
Object.assign(ENTORNO, {
  ajustes(ctx) {
    const c = Object.assign({}, ctx);
    c.fondo = { finca: 0.2, bodega: 0.2, tren: 0.6, playa: 0.4, via: 3.4 }[ctx.theme] || 0;
    c.largo = { finca: 4.2, bodega: 4.2, tren: 3.6, playa: 4.4, via: 5 }[ctx.theme] || 5;
    if (ctx.theme === 'teatro') { if (ctx.scene === 'portones') { c.piso = 'parque'; c.fondo = 1; } else { c.fondo = 4; c.largo = 3; c.alto = 1; c.piso = 'escena'; c.sube = ctx.scene === 'graderias' ? 7.0 : 5.6; } }
    return c;
  },
  decorar(g, E, ctx) {
    const { theme, scene, ext, sky, LV } = ctx, R = ENTORNO.rng(ctx.seed + 91), v = new THREE.Vector3(), night = E.night;
    const world = (lx, lz) => { v.set(lx, 0, lz); E.E.local2board(v); return [v.x, v.z]; };
    const fuera = (x, z, m = 0.6) => x < ext.x0 - m || x > ext.x1 + m || z < ext.z0 - m || z > ext.z1 + m;
    const put = (name, list, cast) => g.add(TREN.scatter(name, list, cast));
    // cortina de árboles atrás, a lo ancho de la pantalla
    const cortina = (name, lz, h0, h1, paso, hueco = 0.12, x0 = -20, x1 = 20) => {
      const L = []; for (let lx = x0; lx < x1; lx += paso * (0.8 + R() * 0.4)) { if (R() < hueco) continue; const [x, z] = world(lx, lz + (R() - 0.5) * 0.7); if (!fuera(x, z, 0.3)) continue; L.push({ x, z, h: h0 + R() * (h1 - h0), ry: R() * 6 }); } put(name, L);
    };
    if (theme === 'finca' || theme === 'bodega') {
      // los viñedos siguen para todos lados, con callejones entre los cuarteles
      const rows = [], paso = 1.02, LVD = ctx.LVD, ys = [...new Set([...LV.nodes.values()].map(n => n.y))].sort((a, b) => a - b);
      const acZ = ctx.toW(0, ys.length > 1 ? (ys[0] + ys[1]) / 2 : 0).z, tapZ = ext.z0 + 0.24;
      // el tapial y la acequia también siguen más allá del nivel
      const tramo = (name, z, len) => { const L = []; for (let k = 0; k < 8; k++) L.push({ x: ext.x1 + len * (k + 0.5) - 0.15, z, len, s: 1 }, { x: ext.x0 - len * (k + 0.5) + 0.15, z, len, s: 1 }); put(name, L); };
      if (LVD.extra === 'tapial') tramo('tapial', tapZ, 3.6);
      if (LVD.extra === 'acequia') tramo('acequia', acZ, 2);
      for (let z = ext.z0 - 0.75 - paso * 9; z < ext.z1 + paso * 9; z += paso) {
        const dentro = z > ext.z0 - 0.4 && z < ext.z1 + 0.7;
        for (let x = -22; x < 22; x += 1.06) {
          if (Math.abs((x + 100.3) % 11) < 1.1) continue;
          if (LVD.extra === 'acequia' && Math.abs(z - acZ) < 0.75) continue;
          if (LVD.extra === 'tapial' && Math.abs(z - tapZ) < 0.8) continue;
          if (dentro && x > ext.x0 - 1.3 && x < ext.x1 + 0.9) continue;
          const lz = x * Math.sin(ctx.az) + z * Math.cos(ctx.az); if (lz < E.zB - 4.6 || lz > E.zF + 7) continue;
          rows.push({ x, z, h: 0.7 + R() * 0.08, sx: 1.12, ry: R() < 0.5 ? 0 : Math.PI });
        }
      }
      put('vina_lejos', rows);
      cortina(sky === 'tarde' ? 'alamo_oro' : 'alamo', E.zB - 3.4, 2.2, 3.1, 0.7);
      const [hx, hz] = world(-9.5, E.zB - 2.4); put('casa_finca', [{ x: hx, z: hz, h: 1.7, ry: ctx.az * 0.6 }]);
      if (night) { const h = ENTORNO.halo(0xffb050, 3, 0.4); h.position.set(hx, 0.8, hz); g.add(h); }
    }
    if (theme === 'tren') {
      const uspa = scene === 'techo' || scene === 'puente';
      cortina(uspa ? 'alamo_oro' : 'alamo', E.zB - 2.9, 2.0, 3.0, uspa ? 1.5 : 1.0, uspa ? 0.4 : 0.15);
      // postes del telégrafo al costado de las vías y piedras
      const z = ext.z1 + 0.9, post = []; for (let x = -20; x < 22; x += 5.2) post.push({ x, z: ext.z0 - 1.6, s: 0.85 }); if (!uspa) put('poste_luz', post);
      const rocas = [], rocas2 = []; for (let i = 0; i < (uspa ? 46 : 16); i++) { const [x, zz] = world((R() - 0.5) * 34, i % 3 ? E.zB - 4 + R() * 4 : z + 1 + R() * 6); if (!fuera(x, zz, 0.9)) continue; (R() < 0.5 ? rocas : rocas2).push({ x, z: zz, s: (uspa ? 0.7 : 0.4) + R() * (uspa ? 1.4 : 0.6), ry: R() * 6 }); }
      put('roca1', rocas); put('roca2', rocas2);
      if (uspa) put('cerro', [[-13, -4.4, 1.0], [-4.5, -5, 0.8], [6, -5, 0.9], [14, -4.2, 1.1]].map(([lx, lz, s], i) => { const [x, zz] = world(lx, E.zB + lz); return { x, z: zz, s: s * 0.75, ry: i * 1.7 }; }));
    }
    if (theme === 'playa') {
      cortina(sky === 'tarde' ? 'alamo_oro' : 'alamo', E.zB - 3.6, 2.2, 3.2, 0.8);
      const al = []; if (scene !== 'perros') for (let x = -24; x < 24; x += 2) al.push({ x, z: ext.z0 - 1.2, sx: 1, s: 1 }); put('alambrado', al);
      const pil = [], tam = [], tar = []; [[-1, -2.2], [-1, 1.5], [1, -0.5], [1, 2.8]].forEach(([s, z], i) => { pil.push({ x: s > 0 ? ext.x1 + 1.6 + R() : ext.x0 - 1.8 - R(), z, s: 1, ry: R() }); (i % 2 ? tam : tar).push({ x: s > 0 ? ext.x1 + 1.0 : ext.x0 - 1.1, z: z + 1.4, s: 0.8 }, { x: s > 0 ? ext.x1 + 1.6 : ext.x0 - 1.6, z: z + 1.7, s: 0.8 }); });
      put('pila', pil); put('tambor_azul', tam); put('tambor_rojo', tar);
      put('camion', [{ x: ext.x1 + 5.5, z: ext.z0 + 0.6, s: 0.92, ry: Math.PI }, { x: ext.x0 - 5, z: ext.z1 - 1.2, s: 0.92, ry: 0.1 }]);
    }
    if (theme === 'via') {
      const pl = [], fa = [];
      for (let x = -23; x < 24; x += 4) if (x < ext.x0 - 0.5 || x > ext.x1 + 0.5) { pl.push({ x, z: ext.z0 + 1.8, h: 2.6 + R() * 0.6, ry: R() * 6 }); fa.push({ x: x + 2, z: ext.z1 - 0.6, s: 0.95, ry: Math.PI / 2 }); }
      put('platano', pl); put('farola', fa);
    }
    if (theme === 'teatro') {
      if (scene !== 'portones') {
        const xs = [...LV.nodes.values()].map(n => n.x), ys = [...LV.nodes.values()].map(n => n.y), W = ctx.toW, tex = TREN.piedraTex();
        const zTop = W(0, Math.min(...ys)).z, mid = (W(Math.min(...xs), 0).x + W(Math.max(...xs), 0).x) / 2, hw = (W(Math.max(...xs), 0).x - W(Math.min(...xs), 0).x) / 2;
        const A = scene === 'graderias'
          // las filas del nivel son las primeras de la gradería: se abren en curva y siguen subiendo
          ? ENTORNO.anfiteatro(g, { S: hw + 0.75, zc: W(0, 2.5).z + 1.3, r0: 1.3, primeras: [[2, 0.45], [2, 0.45], [2, 0.45]], filas: 5, fondo: 0.78, alto: 0.4, tex, brazo: 9, orquesta: true, pasillos: [0.09, 0.2, 0.33, 0.5, 0.67, 0.8, 0.91], cerro: 0x6f6b44, cerro2: 0x4d5432 })
          : ENTORNO.anfiteatro(g, { S: 3.4, zc: zTop + 2.4, r0: Math.hypot(hw + 1.5 - 3.4, 3.8) + 0.7, filas: 6, fondo: 0.78, alto: 0.4, tex, brazo: 9, orquesta: true, cerro: 0x6f6b44, cerro2: 0x4d5432 });
        A.g.position.x = mid;
        // pinos y jarillas en la ladera, y las torres de luces a los costados
        const pin = [], u0 = 0.06; for (let i = 0; i < 64; i++) { const u = u0 + R() * (1 - 2 * u0), [x, y, z] = A.cerro(u, 0.6 + R() * 4.2); pin.push({ x: x + mid, y: y - 0.1, z, h: 1.3 + R() * 1.5, ry: R() * 6 }); } put('pino', pin);
        const torre = [[0.16, 1], [0.84, 1]].map(([u, k]) => { const [x, y, z] = A.cerro(u, k); return { x: x + mid, y: y - 0.1, z, s: 1.7, ry: Math.atan2(mid - x, 3 - z) }; }); put('reflector', torre);
        if (night) torre.forEach(t => { const h = ENTORNO.halo(0xdfe8ff, 3.2, 0.5); h.position.set(t.x, t.y + 3.1, t.z); g.add(h); });
      }
      if (scene === 'portones') {
        cortina('pino', E.zB - 1.2, 2.6, 3.8, 1.5, 0.15); cortina('platano', E.zB - 3.6, 2.8, 3.8, 1.3, 0.1);
        const L = []; for (let i = 0; i < 26; i++) { const [x, z] = world((R() - 0.5) * 36, E.zB + R() * (E.zF - E.zB + 6)); if (fuera(x, z, 1.0) && z < ext.z1 + 6) L.push({ x, z, h: 2.2 + R() * 1.2, ry: R() * 6 }); } put('pino', L.filter(p => p.z < ext.z0 || Math.abs(p.x) > ext.x1 + 1));
      }
    }
    // resplandor en las luces cálidas
    if (night || sky === 'alba') setTimeout(() => {
      const b = g.parent; if (!b) return; const c = new THREE.Vector3(), inv = new THREE.Matrix4().copy(b.matrixWorld).invert();
      const ls = []; b.traverse(o => { if (o.isPointLight && o.intensity > 0.6 && o.color.r > o.color.b) ls.push(o); });
      ls.slice(0, 14).forEach(l => { l.getWorldPosition(c).applyMatrix4(inv); if (c.y > 2.6 || c.y < 0.4) return; const h = ENTORNO.halo(0xffb860, 1.7, 0.34); h.position.copy(c); g.add(h); });
    }, 0);
  },
});
