// ===== CAPÍTULO 2: EL TRASANDINO =====
// Escenarios del ferrocarril armados con las piezas hechas en Blender (assets/modelos/trasandino,
// empaquetadas en trasandino_model.js como window.KIT_B64). Mientras no cargan, cada pieza muestra
// una versión de formas simples (la del capítulo viejo).
// Convención de las piezas: los trenes van a lo largo de X con la trompa hacia +X; los edificios
// miran hacia +Z (hacia la cámara). Ruedas y bases apoyan en Y = 0.
const TREN = (() => {
  const P = DECOR.parts;
  const mat = P.mat, shadow = P.shadow;
  const RAIL_Y = 0.19;          // altura del riel: los coches apoyan acá
  const KIT = {};
  let slots = [];

  // ---------- carga de piezas ----------
  function loadKit(url, done, varName = 'KIT_B64') {
    if (!THREE.GLTFLoader) return;
    const s = document.createElement('script'); s.src = url; s.async = true;
    s.onload = () => {
      const all = window[varName] || {}; delete window[varName];
      const names = Object.keys(all); let left = names.length;
      const fin = () => { if (--left === 0) { applyKit(); if (done) done(); } };
      names.forEach(n => {
        const bin = atob(all[n]), buf = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        new THREE.GLTFLoader().parse(buf.buffer, '', g => {
          const root = g.scene;
          root.traverse(o => {
            if (!o.isMesh) return;
            o.castShadow = true; o.receiveShadow = true;
            o.geometry.userData.keep = true;
            const m = o.material;
            // el juego dibuja en espacio lineal: los colores elegidos en Blender se pasan a sRGB para que se vean igual
            if (!m.userData.fixed) {
              m.color.convertLinearToSRGB(); m.emissive.convertLinearToSRGB();
              if (m.emissiveIntensity > 1) m.emissiveIntensity = Math.min(1.6, m.emissiveIntensity * 0.4);
              if (m.map) { m.map.encoding = THREE.LinearEncoding; m.map.needsUpdate = true; }
              if (varName === 'KIT_ENTORNO') { m.metalness = 0; m.metalnessMap = null; m.roughness = 0.85; if (n === 'vina_lejos') m.color.setRGB(2.5, 3.0, 1.9); }
              m.userData.fixed = true;
            }
          });
          const bb = new THREE.Box3().setFromObject(root);
          KIT[n] = { root, bb, size: bb.getSize(new THREE.Vector3()) };
          fin();
        }, fin);
      });
    };
    document.head.appendChild(s);
  }
  const has = n => !!KIT[n];
  function clone(n) { return KIT[n].root.clone(true); }
  // Hueco: muestra "fallback" hasta que la pieza de Blender esté lista; "make" arma la versión buena
  function slot(fallback, make) {
    const g = new THREE.Group();
    if (fallback) g.add(fallback);
    slots.push({ g, make });
    applyKit();
    return g;
  }
  function applyKit() {
    slots = slots.filter(sl => {
      if (sl.done) return false;
      let o = sl.g; while (o.parent) o = o.parent;
      const n = sl.make(); if (!n) return true;          // todavía no cargó
      sl.g.children.slice().forEach(c => sl.g.remove(c));
      sl.g.add(n); sl.done = true; return false;
    });
  }
  // Pieza del kit con un tamaño dado: len (largo en X), h (alto) o s (escala)
  function piece(name, opt = {}, fallback) {
    return slot(fallback ? fallback() : null, () => {
      if (!has(name)) return null;
      const K = KIT[name], o = clone(name);
      let sx = 1, sy = 1, sz = 1;
      if (opt.s) sx = sy = sz = opt.s;
      if (opt.h) sx = sy = sz = opt.h / K.size.y;
      if (opt.len) sx = opt.len / K.size.x;
      o.scale.set(sx, sy, sz);
      if (!opt.keep) {
        const c = K.bb.getCenter(new THREE.Vector3());
        o.position.set(-c.x * sx, -K.bb.min.y * sy, -c.z * sz);
      }
      const w = new THREE.Group(); w.add(o); w.position.y = opt.y || 0; return w;
    });
  }

  // Muchas copias de una pieza en una sola tanda de dibujo. list: [{x, z, y, ry, h (alto) o s (escala)}]
  function scatter(name, list, cast = true) {
    return slot(null, () => {
      if (!has(name) || !list.length) return null;
      const K = KIT[name], g = new THREE.Group();
      if (!K.flat) {
        K.root.updateMatrixWorld(true); K.flat = []; const c = K.bb.getCenter(new THREE.Vector3());
        K.root.traverse(o => { if (o.isMesh) { const q = o.geometry.clone().applyMatrix4(o.matrixWorld); q.translate(-c.x, -K.bb.min.y, -c.z); q.userData.keep = true; K.flat.push([q, o.material]); } });
      }
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
      K.flat.forEach(([geo, mt]) => {
        const im = new THREE.InstancedMesh(geo, mt, list.length);
        list.forEach((o, i) => { const k = o.h ? o.h / K.size.y : o.s || 1; q.setFromAxisAngle(up, o.ry || 0); m.compose(new THREE.Vector3(o.x, o.y || 0, o.z), q, new THREE.Vector3(o.len ? o.len / K.size.x : k * (o.sx || 1), k, k)); im.setMatrixAt(i, m); });
        im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; g.add(im);
      });
      return g;
    });
  }

  function kitClone(name) {
    if (!has(name)) return null;
    const o = clone(name), w = new THREE.Group(); w.add(o); return w;
  }

  // ---------- piezas sueltas ----------
  const glow = (c = 0xffd38a, e = 0xffaa55, i = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i });
  function signTexture(text, sub) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 72;
    const x = cv.getContext('2d');
    x.fillStyle = '#f1e8d2'; x.fillRect(0, 0, 512, 72);
    x.strokeStyle = '#2f4a3a'; x.lineWidth = 4; x.strokeRect(6, 6, 500, 60);
    x.fillStyle = '#22352a'; x.font = '700 40px Georgia, "Times New Roman", serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text.toUpperCase().split('').join(String.fromCharCode(8202)), 256, 38);
    const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t;
  }
  function sign(text, w = 2.0, h = 0.28) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: signTexture(text), roughness: 0.6, emissive: 0x2a2418, emissiveIntensity: 0.6 }));
    return m;
  }
  // Estación con galería y cartel con el nombre. W = ancho aproximado (mundo)
  function estacion(name, W = 6.5) {
    const s = W / 6.5;
    const g = piece('estacion', { s, keep: true }, () => P.station(W, 1.8, 1.75));
    const sg = sign(name, 2.0 * s, 0.26 * s); sg.position.set(0, 1.86 * s, 0.94 * s + 0.012); g.add(sg);
    const l = new THREE.PointLight(0xffb060, 1.1, 6, 2); l.position.set(0, 1.3, 1.9); g.add(l);
    return g;
  }
  function coche(len, ladders = []) {
    const g = new THREE.Group();
    g.add(piece('coche', { len, y: RAIL_Y }, () => P.wagon(len, [])));
    for (const [lx, side] of ladders) { const l = P.ladder(1.18); l.position.set(lx, 0, side * 0.74); g.add(l); }
    return g;
  }
  function furgon(len = 3.4) {
    const g = new THREE.Group();
    g.add(piece('furgon', { len, y: RAIL_Y }, () => P.wagon(len, [])));
    return g;
  }
  function loco(scale = 0.74) {
    const g = new THREE.Group();
    g.add(piece('locomotora', { s: scale, y: RAIL_Y }, () => { const f = P.locomotive().g; f.scale.setScalar(0.92); return f; }));
    // humo y farol
    const puffs = [], smokeM = new THREE.MeshStandardMaterial({ color: 0xdfe0e6, transparent: true, opacity: 0.5, roughness: 1, depthWrite: false });
    for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), smokeM.clone()); p.castShadow = false; g.add(p); puffs.push(p); }
    const head = new THREE.SpotLight(0xffe2a0, 1.4, 8, 0.5, 0.5, 1.5); head.position.set(1.6, 1.4, 0); head.target.position.set(5, 0, 0); g.add(head, head.target);
    g.userData.smoke = (t, speed = 1) => puffs.forEach((p, i) => {
      const u = ((t * 0.35 * speed + i / puffs.length) % 1);
      p.position.set(1.2 - u * 1.8, 1.72 + u * 1.3, Math.sin(i * 2.1 + t) * 0.15 * u);
      p.scale.setScalar(0.5 + u * 1.9); p.material.opacity = 0.55 * (1 - u);
    });
    return g;
  }
  // Tren entero en fila: [['loco'], ['coche', len], ['furgon', len]] de adelante hacia atrás (de +x a -x)
  function trainSet(spec, gap = 0.25) {
    const g = new THREE.Group(); let x = 0; const parts = [];
    for (const [k, len] of spec) {
      const L = k === 'loco' ? 3.45 : len;
      const o = k === 'loco' ? loco() : k === 'coche' ? coche(len) : furgon(len);
      o.position.x = x - L / 2; x -= L + gap; g.add(o); parts.push(o);
    }
    g.userData.length = -x - gap;
    g.userData.parts = parts;
    return g;
  }

  function rails(x0, x1, z) { return P.rails(x0, x1, z); }
  function plat(a, b, y = 0.03, color = 0x9c958a) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(b.x - a.x), y, Math.abs(b.z - a.z)), mat(color, { roughness: 0.95 }));
    m.position.set((a.x + b.x) / 2, y / 2, (a.z + b.z) / 2); m.receiveShadow = true; return m;
  }
  function yellowLine(x0, x1, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.035, 0.09), mat(0xd9b23e, { emissive: 0x3a2c00 }));
    m.position.set((x0 + x1) / 2, 0.035, z); return m;
  }
  function alamo(gold, h = 2.6) { return piece(gold ? 'alamo_oro' : 'alamo', { h }, () => { const t = P.bush(1.6); t.scale.y = 3; return t; }); }
  function roca(big, s = 1) { return piece(big ? 'roca1' : 'roca2', { s }, () => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4 * s, 0), mat(0x8b7461, { flatShading: true })); m.scale.y = 0.5; m.position.y = 0.1; return m; }); }
  function cerro(s = 0.6) { return piece('cerro', { s }, () => { const m = new THREE.Mesh(new THREE.ConeGeometry(3 * s, 4 * s, 7), mat(0x6b5848, { flatShading: true })); m.position.y = 2 * s; return m; }); }
  function senal(s = 0.75) { return piece('senal', { s }, () => P.farol(false)); }
  function tanque(s = 0.9) { return piece('tanque', { s }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.6, 16), mat(0x7a5330)); m.position.y = 1.6; return m; }); }
  function kiosco() {   // boletería exenta: casilla de madera con ventanilla encendida
    const g = new THREE.Group(), wood = mat(0x2f4a3a), cream = mat(0xe2cfa6);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.7), cream); b.position.y = 0.5; g.add(b);
    const r = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.4, 4), mat(0x9a3b2a)); r.position.y = 1.2; r.rotation.y = Math.PI / 4; r.scale.z = 0.8; g.add(r);
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.02), glow()); w.position.set(0, 0.62, 0.36); g.add(w);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.14), wood); sill.position.set(0, 0.45, 0.39); g.add(sill);
    const sg = sign('Boletería', 0.8, 0.13); sg.position.set(0, 0.88, 0.352); g.add(sg);
    return shadow(g);
  }
  function auto(color = 0x6d8fa8) {   // un Falcon de los 70, en formas simples
    const g = new THREE.Group(), body = mat(color, { roughness: 0.4, metalness: 0.3 }), dark = mat(0x1d1f22), chrome = mat(0xc9ccd1, { metalness: 0.8, roughness: 0.3 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 0.66), body); b.position.y = 0.3; g.add(b);
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.24, 0.6), body); c.position.set(-0.08, 0.56, 0); g.add(c);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 0.62), mat(0x283246, { roughness: 0.2, metalness: 0.5 })); gl.position.set(-0.08, 0.56, 0); g.add(gl);
    [[0.48, 0.33], [-0.48, 0.33], [0.48, -0.33], [-0.48, -0.33]].forEach(([x, z]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 14), dark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.14, z); g.add(w); });
    const bump = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.68), chrome); bump.position.set(0.77, 0.2, 0); g.add(bump);
    [-0.2, 0.2].forEach(z => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10), glow(0xfff1c4, 0xffe08a, 1.4)); l.rotation.z = Math.PI / 2; l.position.set(0.76, 0.32, z); g.add(l); });
    return shadow(g);
  }
  function valijas() {
    const g = new THREE.Group();
    const a = P.suitcase(0x7b4a2a); a.position.set(0, 0, 0); g.add(a);
    const b = P.suitcase(0x3b5a6b, 0.36, 0.26); b.position.set(0.05, 0.3, 0); b.rotation.y = 0.2; g.add(b);
    const c = P.suitcase(0x8a2f2f, 0.4, 0.28); c.position.set(0.42, 0, 0.12); c.rotation.y = -0.4; g.add(c);
    return g;
  }
  // Agua del río: plano con ondas que se mueven
  function water(w, d) {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
    const x = cv.getContext('2d');
    x.fillStyle = '#4f6f78'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 140; i++) { x.fillStyle = `rgba(${210 + Math.random() * 45},${225 + Math.random() * 30},${230 + Math.random() * 25},${0.15 + Math.random() * 0.35})`; x.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 3, 10 + Math.random() * 26); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 2, d / 2);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.2, metalness: 0.1, color: 0xffffff, emissive: 0x1a3038, emissiveIntensity: 0.5 }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.receiveShadow = true;
    m.userData.tex = t;
    return m;
  }
  // Nieve: manchas blancas sobre el piso
  function snowPatches(board, toW, box, n = 14, seed = 5) {
    let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(32, 32, 6, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.6, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
    const m = mat(0xf1f4fa, { roughness: 0.7, map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false });
    for (let i = 0; i < n; i++) {
      const p = toW(box[0] + R() * (box[2] - box[0]), box[1] + R() * (box[3] - box[1]));
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.5 + R() * 0.7, 20), m); d.rotation.x = -Math.PI / 2; d.scale.y = 0.6 + R() * 0.6;
      d.position.set(p.x, 0.008 + i * 0.0003, p.z); d.receiveShadow = true; board.add(d);
    }
  }

  // ---------- escenas ----------
  // Cada escena recibe el tablero, el pasaje de casilleros a mundo y el nivel leído; devuelve
  // { update(t), passTrain(i) (promesa), setDoors(t) }.
  function build(scene, board, toW, SP, LV, LVD, box) {
    slots = slots.filter(s => !s.done);
    const filaMax = Math.max(...[...LV.nodes.values()].map(n => n.y));
    // lo que va delante de la última fila se corre hacia el que mira, para que no tape los puntos
    const add = (o, gx, gy, ry = 0, y = 0) => { const p = toW(gx, gy > filaMax + 0.45 ? gy + (LVD.theme === 'via' ? 1.15 : 0.75) : gy); o.position.set(p.x, y, p.z); o.rotation.y = ry; o.userData.obst = true; board.add(o); return o; };
    const api = { tick: [], trains: [], doors: [] };
    const [bx0, by0, bx1, by1] = box;
    const W = (gx, gy) => toW(gx, gy), FAR = ENTORNO.FAR;
    const andenLargo = (gy0, gy1, color) => plat(W(0, gy0).setX(-FAR), W(0, gy1).setX(FAR), 0.03, color);

    // vías con trenes que pasan (niveles con "trains")
    (LVD.trains || []).forEach((t, i) => {
      const z = W(0, t.y).z;
      board.add(rails(-FAR, FAR, z));
      api.trains[i] = { z, dir: t.dir || 1 };
    });

    if (scene === 'boleteria') {
      add(estacion('Mendoza', 8.4), 2, by0 + 0.75);
      add(kiosco(), -0.8, 0.0, 0.5);
      add(P.farol(true), 0.5, -0.55); add(P.farol(true), 3.5, -0.55); add(P.farol(false), -0.7, 2.6);
      add(P.bench(), 1.0, 0.48); add(P.bench(), 3.0, 0.48);
      add(alamo(false, 3.0), -1.0, -1.3); add(alamo(false, 2.8), 5.1, -1.3); add(alamo(false, 2.6), -1.05, 1.2);
      add(auto(0x6d8fa8), 4.9, 2.55, -0.35); add(auto(0x9a3b2a), 0.1, 3.0, 0.2);
      add(valijas(), 4.8, 0.5, 0.4);
      add(P.bush(1.1), 5.2, 1.4); add(P.bush(0.9), 1.0, 2.9);
    }

    if (scene === 'anden') {
      add(estacion('Mendoza', 9), 3, by0 + 0.78);
      board.add(andenLargo(by0 - 0.3, 2.85));
      board.add(yellowLine(-FAR, FAR, W(0, 2.75).z));
      const tz = W(0, 3.75).z;
      board.add(rails(-FAR, FAR, tz));
      const tr = trainSet([['loco'], ['coche', 4.2], ['coche', 4.2], ['furgon', 3.4]]);
      tr.position.set(W(bx1 - 0.4, 0).x, 0, tz); board.add(tr);
      api.tick.push(t => tr.userData.parts[0].userData.smoke(t));
      add(P.farol(true), 1.0, 2.35); add(P.farol(true), 5.0, 2.35); add(P.farol(false), -0.75, -0.55);
      add(alamo(false, 3), bx0 + 0.4, by0 + 0.4);
    }

    if (scene === 'vias') {
      // andén arriba, ripio entre vías, galpón de locomotoras al fondo
      board.add(andenLargo(by0 - 0.9, 0.5));
      board.add(yellowLine(-FAR, FAR, W(0, 0.45).z));
      add(estacion('Cargas', 5), 1.6, by0 - 0.35);
      add(tanque(0.9), bx1 - 0.45, 1.95);
      add(senal(0.8), bx0 + 0.3, 0.62, 0); add(senal(0.8), bx0 + 0.3, 2.62, 0);
      add(P.crate(0.5), bx1 - 0.5, 0.2); add(P.crate(0.4), bx1 - 0.35, -0.2, 0.4);
      add(P.farol(true), 2.5, 2.0); add(P.farol(false), bx0 + 0.4, 4.0);
      // vía muerta al fondo con furgones quietos
      add(roca(true, 0.8), bx1 - 0.4, by1 - 0.4); add(roca(false, 1), bx0 + 0.5, by1 - 0.3);
      add(alamo(true, 2.8), bx0 + 0.3, by0 + 0.3);
    }

    if (scene === 'vagon') {
      // tres coches cortados (sin techo) sobre la vía; afuera, el andén
      board.add(andenLargo(by0 - 0.9, 0.5));
      board.add(yellowLine(-FAR, FAR, W(0, 0.48).z));
      const coachX = [[-0.45, 2.45], [2.55, 5.45], [5.55, 8.45]];
      const teak = mat(0x7a4526, { roughness: 0.55 }), teakD = mat(0x4e2a17), cream = mat(0xe8d8b0), floorM = mat(0x8a6440, { roughness: 0.85 }), seatM = mat(0x3f5f44, { roughness: 0.7 }), brass = mat(0xc9a24a, { metalness: 0.8, roughness: 0.3 }), under = mat(0x1b1c21, { metalness: 0.3 });
      const gz0 = 0.55, gz1 = 2.5, Hw = 0.42;
      const doorsAt = [0, 3, 6, 8];
      coachX.forEach(([a, b], ci) => {
        const p0 = W(a, gz0), p1 = W(b, gz1), cx = (p0.x + p1.x) / 2, cz = (p0.z + p1.z) / 2, L = p1.x - p0.x, D = p1.z - p0.z;
        const g = new THREE.Group(); g.position.set(cx, -0.012, cz); board.add(g);   // el piso del coche queda a ras de los puntos
        const box2 = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
        box2(L, 0.1, D, 0, -0.05, 0, under);
        box2(L - 0.08, 0.04, D - 0.08, 0, 0.02, 0, floorM);
        // pared del lado del andén con huecos de puerta en los puntos que conectan
        const zN = -D / 2, zS = D / 2;
        const gaps = doorsAt.filter(x => x >= a && x <= b).map(x => W(x, 0).x - cx).sort((u, v) => u - v);
        let from = -L / 2;
        for (const gx of [...gaps, L / 2 + 0.6]) {
          const to = Math.min(L / 2, gx - 0.55);
          if (to > from + 0.05) { box2(to - from, Hw, 0.08, (from + to) / 2, Hw / 2, zN, teak); box2(to - from, 0.04, 0.1, (from + to) / 2, Hw, zN, cream); }
          from = gx + 0.55;
        }
        // pared de atrás con ventanas encendidas
        box2(L, Hw, 0.08, 0, Hw / 2, zS, teak); box2(L, 0.04, 0.1, 0, Hw, zS, cream);
        for (let k = 0; k < Math.floor(L / 0.7); k++) box2(0.34, 0.16, 0.02, -L / 2 + 0.45 + k * 0.7, 0.28, zS + 0.05, glow());
        // testeros
        [-1, 1].forEach(s => { box2(0.08, Hw, D * 0.32, s * L / 2, Hw / 2, -D * 0.34, teak); box2(0.08, Hw, D * 0.32, s * L / 2, Hw / 2, D * 0.34, teak); });
        // compartimientos: asientos enfrentados a los lados del punto del fondo, y tabiques
        const ccx = W(1 + ci * 3, 0).x - cx;
        [-0.62, 0.62].forEach(dx => {
          box2(0.36, 0.2, 0.8, ccx + dx, 0.12, zS - 0.5, seatM); box2(0.08, 0.36, 0.8, ccx + dx + Math.sign(dx) * 0.18, 0.2, zS - 0.5, seatM);
        });
        [-0.95, 0.95].forEach(dx => box2(0.05, Hw * 0.9, 0.95, ccx + dx, Hw * 0.45, zS - 0.5, teakD));
        // lamparitas
        const lamp = new THREE.PointLight(0xffb060, 0.7, 3.2, 2); lamp.position.set(ccx, 0.9, 0); g.add(lamp);
        box2(0.08, 0.08, 0.08, ccx, 0.62, zS - 0.05, glow(0xfff1c4, 0xffd08a, 1.4));
        // bogies debajo
        [-L / 2 + 0.6, L / 2 - 0.6].forEach(x => { [-D / 2 + 0.25, D / 2 - 0.25].forEach(z => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 14), under); w.rotation.x = Math.PI / 2; w.position.set(x, -0.18, z); g.add(w); }); });
      });
      // fuelles entre coches y puertas corredizas (se abren y se cierran)
      (LVD.doors || []).forEach((d, i) => {
        const mx = (d.a[0] + d.b[0]) / 2, p = W(mx, d.a[1]);
        const bel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.95), mat(0x26282c, { roughness: 1 })); bel.position.set(p.x, 0.25, p.z); board.add(bel);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 1.0), brass); frame.position.set(p.x, Hw + 0.12, p.z); board.add(frame);
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.48), mat(0x5a3420, { roughness: 0.6 }));
        const pane = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.18, 0.3), glow(0xffe0a0, 0xffb060, 0.8)); pane.position.y = 0.08; leaf.add(pane);
        leaf.castShadow = true; board.add(leaf);
        api.doors[i] = { leaf, x: p.x, z: p.z, cur: null };
      });
      add(P.farol(true), 1.5, -0.45); add(P.farol(true), 4.5, -0.45); add(P.farol(true), 7.5, -0.45);
      add(P.bench(), 4.0, -0.62); add(valijas(), 6.6, -0.62);
      add(estacion('Mendoza', 6), 4, by0 - 0.55);
    }

    if (scene === 'techo') {
      board.add(andenLargo(by0 + 0.1, 1.5, 0x8f887c));
      board.add(yellowLine(-FAR, FAR, W(0, 1.42).z));
      add(estacion('Uspallata', 7), 2.2, by0 + 0.95);
      const rz = W(0, 2).z;
      board.add(rails(-FAR, FAR, rz));
      const w1 = [0.55, 2.45], w2 = [2.6, 5.45];
      const mk = (r, lads) => {
        const x0 = W(r[0], 0).x, x1 = W(r[1], 0).x, c = (x0 + x1) / 2;
        const o = coche(x1 - x0, lads.map(([gx, side]) => [W(gx, 0).x - c, side])); o.position.set(c, 0, rz); board.add(o); return o;
      };
      const c1 = mk(w1, [[1, -1], [2, 1]]), c2 = mk(w2, [[4, -1], [5, 1]]);
      const lc = loco(); lc.position.set(W(6.55, 0).x, 0, rz); board.add(lc);
      api.tick.push(t => lc.userData.smoke(t, 0.5));
      add(tanque(0.95), 6.75, 0.85);
      add(cerro(0.55), bx0 + 0.9, by0 + 0.9); add(cerro(0.42), bx0 + 2.2, by0 + 0.5, 0.6);
      add(alamo(true, 2.8), bx1 - 0.5, by0 + 0.5); add(alamo(true, 2.4), bx0 + 0.35, 1.3);
      add(roca(true, 0.9), bx1 - 0.4, by1 - 0.4); add(roca(false, 1.2), 3.3, by1 - 0.3);
      add(P.farol(true), 3.0, 1.3); add(P.farol(false), -0.7, 1.2);
    }

    if (scene === 'puente') {
      // río Mendoza: columna x = 3, de arriba a abajo
      const rx0 = W(2.45, 0).x, rx1 = W(3.55, 0).x, zt = W(0, by0).z, zb = W(0, by1).z;
      const wt = water(rx1 - rx0, 44); wt.position.x = (rx0 + rx1) / 2; wt.position.z = 2; board.add(wt);
      api.tick.push(t => { wt.userData.tex.offset.y = -t * 0.25; });
      for (let k = -6; k < 17; k++) {
        const gy = by0 + 0.2 + k * (by1 - by0 - 0.4) / 8;
        if (Math.abs(gy - 1) < 0.6 || Math.abs(gy - 2) < 0.6) continue;
        add(roca(k % 2 === 0, 0.7 + (k % 3) * 0.2), 2.45 + (k % 2) * 0.05, gy, k);
        add(roca(k % 2 === 1, 0.6 + (k % 3) * 0.2), 3.55 - (k % 2) * 0.05, gy + 0.2, k * 2);
      }
      // puentes de hierro para las dos vías
      [1, 2].forEach(gy => add(piece('puente_hierro', { len: (rx1 - rx0) * 1.55, keep: true }, () => { const g = new THREE.Group(); const d = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.5), mat(0x6e2a22)); d.position.y = 0.05; g.add(d); return g; }), 3, gy));
      // tren frenado sobre el puente (los techos son puntos del tablero)
      const rz = W(0, 2).z;
      board.add(rails(-FAR, FAR, rz));
      const x0 = W(0.55, 0).x, xm = W(2.95, 0).x, x1 = W(5.45, 0).x;
      const ca = coche(xm - x0 - 0.1, [[W(1, 0).x - (x0 + xm) / 2, -1], [W(1, 0).x - (x0 + xm) / 2, 1]]); ca.position.set((x0 + xm) / 2, 0, rz); board.add(ca);
      const cb = coche(x1 - xm - 0.1, [[W(5, 0).x - (xm + x1) / 2, -1], [W(5, 0).x - (xm + x1) / 2, 1]]); cb.position.set((xm + x1) / 2, 0, rz); board.add(cb);
      const lc = loco(); lc.position.set(W(6.6, 0).x, 0, rz); board.add(lc);
      api.tick.push(t => lc.userData.smoke(t, 0.35));
      // túnel a la izquierda, donde entra la vía; cerros y álamos atrás
      add(piece('tunel', { s: 0.5 }, null), bx0 + 0.25, 1.5, Math.PI / 2);
      add(cerro(0.5), bx0 + 1.3, by0 + 0.75); add(cerro(0.4), 5.4, by0 + 0.7, 1.2);
      add(alamo(true, 2.6), 4.2, by0 + 0.5); add(alamo(true, 2.2), 6.7, by0 + 0.6);
      add(senal(0.75), 4.4, 0.62); add(P.farol(false), 0.5, 3.6);
      snowPatches(board, toW, [bx0 + 0.3, by0 + 0.2, 2.2, by1 - 0.2], 7, 3);
      snowPatches(board, toW, [3.8, by0 + 0.2, bx1 - 0.3, by1 - 0.2], 7, 9);
    }

    // ===== CAPÍTULO 3: LA PLAYA DE CAMIONES =====
    if (LVD.theme === 'playa') buildPlaya(scene, board, toW, LV, LVD, box, add, api);
    // ===== CAPÍTULO 4: LA VÍA BLANCA =====
    if (LVD.theme === 'via') buildVia(scene, board, toW, LV, LVD, box, add, api);
    // ===== CAPÍTULO 5: EL TEATRO GRIEGO =====
    if (LVD.theme === 'teatro') buildTeatro(scene, board, toW, LV, LVD, box, add, api);

    // los trenes de paso: se arman una vez y se esconden hasta que pasan
    api.trains.forEach((tr, i) => {
      const set = trainSet([['loco'], ['furgon', 3.2], ['furgon', 3.2]]);
      set.visible = false; set.position.z = tr.z; board.add(set);
      tr.set = set; tr.x0 = -14; tr.x1 = 14;   // entra y sale por afuera de la pantalla
    });
    applyKit();
    let tNow = 0;
    return {
      update(t) { tNow = t; api.tick.forEach(f => f(t)); api.trains.forEach(tr => { if (tr.set.visible) tr.set.userData.parts[0].userData.smoke(t, 2.5); }); },
      // faros: prende o apaga cada haz y lo corta donde hay un cajón
      setLights(t, crates, dark) { (api.beams || []).forEach(b => b.set(t, crates, dark)); },
      lever() { return api.lever ? api.lever() : null; },
      // el tren cruza de punta a punta (dir 1: de izquierda a derecha)
      passTrain(i, tween) {
        const tr = api.trains[i]; if (!tr) return Promise.resolve();
        const s = tr.set, L = s.userData.length, dir = tr.dir;
        s.rotation.y = dir > 0 ? 0 : Math.PI; s.visible = true;
        const a = dir > 0 ? tr.x0 - 0.5 : tr.x1 + 0.5, b = dir > 0 ? tr.x1 + L + 0.5 : tr.x0 - L - 0.5;
        return tween(1100, u => { s.position.x = a + (b - a) * u; }).then(() => { s.visible = false; });
      },
      // puertas: abiertas = la hoja corrida al costado
      setDoors(t, animate, tween) {
        (LVD.doors || []).forEach((d, i) => {
          const D = api.doors[i]; if (!D) return;
          const open = ((t + (d.phase || 0)) % d.every) < (d.open || 1);
          const z1 = D.z + (open ? 0.42 : 0);
          if (D.cur === null || !animate) { D.leaf.position.set(D.x, 0.27, z1); D.cur = open; return; }
          if (D.cur === open) return;
          D.cur = open; const z0 = D.leaf.position.z;
          tween(260, u => { D.leaf.position.z = z0 + (z1 - z0) * u; });
        });
      },
    };
  }

  // ---------- piezas del capítulo 3 ----------
  const PAINTS = [0x4f8c8a, 0x9a3b2a, 0xc9a33a, 0x5b6f8f, 0x6f8a4a];
  function camion(color, lightsOn = false) {
    return piece('camion', { s: 0.92 }, () => {
      const g = new THREE.Group(), m = mat(color || 0x4f8c8a, { roughness: 0.5 });
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 1.3), m); cab.position.set(0.9, 0.95, 0); g.add(cab);
      const bed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7, 1.4), mat(0x9a7046)); bed.position.set(-0.9, 0.9, 0); g.add(bed);
      return shadow(g);
    });
  }
  function paintTruck(g, color) {   // cada camión de otro color: se clona el material de la pintura
    g.traverse(o => { if (o.isMesh && o.material && o.material.name === 'sk_camion_pintura') { o.material = o.material.clone(); o.material.color.set(color); } });
  }
  function crateMesh() { return piece('cajon', { s: 1.05 }, () => { const g = P.crate(0.75); return g; }); }
  function stonePile() {
    const g = new THREE.Group(), m = mat(0x8e8a80, { roughness: 0.9, flatShading: true });
    [[0, 0, 0.1], [0.12, 0.06, 0.07], [-0.1, 0.08, 0.06], [0.04, -0.1, 0.065]].forEach(([x, z, r]) => { const st = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), m); st.position.set(x, r * 0.7, z); st.castShadow = true; g.add(st); });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.31, 32), new THREE.MeshBasicMaterial({ color: 0xd8b25e, transparent: true, opacity: 0.8 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
    return g;
  }
  // Haz de luz de un faro sobre una fila de puntos
  function beam(board, toW, LV, l, i) {
    const g = new THREE.Group(); board.add(g);
    const tex = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const x = cv.getContext('2d');
      const gr = x.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, 'rgba(255,236,170,0.75)'); gr.addColorStop(1, 'rgba(255,236,170,0.08)');
      x.fillStyle = gr; x.fillRect(0, 0, 256, 64); const v = x.createLinearGradient(0, 0, 0, 64); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)');
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = v; x.fillRect(0, 0, 256, 64); return new THREE.CanvasTexture(cv); })();
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.15), m); plane.rotation.x = -Math.PI / 2; plane.position.y = 0.06; g.add(plane);
    const glowM = new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending });
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.12, 1, 18, 1, true), glowM); g.add(cone);
    const [dx, dy] = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] }[l.dir];
    const first = l.beam[0].split(',').map(Number);
    const src = toW(first[0] - dx * 0.95, first[1] - dy * 0.95);
    const spot = new THREE.SpotLight(0xffe6a8, 1.6, 9, 0.38, 0.6, 1.2); spot.position.set(src.x, 0.9, src.z); board.add(spot, spot.target);
    return {
      set(t, crates, dark) {
        const on = (!l.every || ((t + l.phase) % l.every + l.every) % l.every < l.on) && !(l.power && dark);
        if (this.lens) this.lens.visible = on;
        let n = 0; for (const k of l.beam) { if ((crates || []).includes(k) || LV.cover.has(k)) break; n++; }
        g.visible = on && n > 0; spot.visible = on;
        if (!on || !n) return;
        const a = toW(first[0] - dx * 0.5, first[1] - dy * 0.5), last = l.beam[n - 1].split(',').map(Number), b = toW(last[0] + dx * 0.5, last[1] + dy * 0.5);
        const len = Math.hypot(b.x - a.x, b.z - a.z), ang = Math.atan2(-(b.z - a.z), b.x - a.x);
        plane.scale.set(len, 1, 1); plane.position.set((a.x + b.x) / 2, 0.06, (a.z + b.z) / 2); plane.rotation.z = ang;
        cone.scale.set(1, len, 1); cone.position.set((a.x + b.x) / 2, 0.55, (a.z + b.z) / 2);
        cone.rotation.set(0, 0, 0); cone.rotation.z = -Math.PI / 2; cone.rotation.y = ang; if (dx === 0) { cone.rotation.z = 0; cone.rotation.x = dy > 0 ? Math.PI / 2 : -Math.PI / 2; }
        spot.target.position.set(b.x, 0, b.z);
      },
    };
  }

  function buildPlaya(scene, board, toW, LV, LVD, box, add, api) {
    const [bx0, by0, bx1, by1] = box, W = (gx, gy) => toW(gx, gy);
    // piso de ripio con huellas de camiones
    const truck = (gx, gy, ry, color, lights) => { const t = add(camion(color), gx, gy, ry); const fix = () => paintTruck(t, color); fix(); api.tick.push(() => { if (!t.userData.painted && has('camion')) { fix(); t.userData.painted = true; } }); return t; };
    // faros de los niveles con "lights": un camión detrás de cada haz
    api.beams = (LVD.lights || []).map((l, i) => {
      const L = LV.lights[i], [x, y] = l.from, [dx, dy] = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] }[l.dir];
      const ry = { E: 0, W: Math.PI, N: Math.PI / 2, S: -Math.PI / 2 }[l.dir];
      truck(x - dx * 1.75, y - dy * 1.75, ry, PAINTS[(i + 1) % PAINTS.length]);
      return beam(board, toW, LV, L, i);
    });
    const pila = (gx, gy, ry = 0) => add(piece('pila', { s: 1.0 }, () => P.crate(0.9)), gx, gy, ry);
    const tambor = (gx, gy, red) => add(piece(red ? 'tambor_rojo' : 'tambor_azul', { s: 0.8 }, () => P.barrel()), gx, gy, Math.random() * 3);
    const poste = (gx, gy) => add(piece('poste_luz', { s: 0.85 }, () => P.farol(true)), gx, gy);
    const pl = (gx, gy) => { const p = W(gx, gy), l = new THREE.PointLight(0xffc070, 0.9, 6, 2); l.position.set(p.x, 2.0, p.z); board.add(l); };
    if (scene === 'bascula') {
      add(piece('bascula', { s: 1.0 }, () => P.crate(1)), 2.2, by0 + 0.9);
      truck(4.2, by0 + 0.55, Math.PI, PAINTS[0]);
      add(piece('tranquera', { s: 0.9 }, null), bx0 + 0.3, 1.0, Math.PI / 2);
      truck(bx0 + 0.6, by1 - 0.45, 0.15, PAINTS[2]);
      pila(bx1 - 0.55, 1.0); pila(5.6, by1 - 0.4, 0.3); tambor(bx1 - 0.4, by0 + 0.4); tambor(bx1 - 0.7, by0 + 0.25, true);
      add(alamo(false, 3), bx0 + 0.3, by0 + 0.3); add(alamo(false, 2.7), 1.0, by0 + 0.25); poste(3.0, 1.5);
    }
    if (scene === 'cajones') {
      pila(bx0 + 0.45, by0 + 0.5); pila(1.0, by0 + 0.4, 0.4); pila(3.0, by0 + 0.45, -0.2); pila(bx1 - 0.5, 1.0); pila(bx1 - 0.45, by1 - 0.5, 0.5);
      truck(5.4, by0 + 0.5, Math.PI, PAINTS[1]);
      tambor(bx0 + 0.4, 1.5, true); tambor(bx0 + 0.35, 2.4); poste(2.5, 1.5); pl(2.5, 1.5);
    }
    if (scene === 'perros') {
      // corral: alambrado alrededor de la zona de los perros, cuchas y tambores
      LV.s0.en.filter(e => e.t === 'dog').forEach((d, i) => {
        const [x, y] = d.home.split(',').map(Number);
        add(piece('cucha', { s: 0.62 }, () => P.crate(0.5)), x - 0.5, y - 0.52, 0.6 + i * 0.5);
      });
      for (let gx = bx0 + 0.6; gx < bx1 - 0.4; gx += 1.0) add(piece('alambrado', { len: 2.0 }, null), gx + 0.5, by0 + 0.3);
      add(alamo(false, 3), bx1 - 0.4, by0 + 0.4); add(alamo(false, 2.6), bx0 + 0.3, by1 - 0.5);
      tambor(bx1 - 0.4, 2.0); tambor(bx1 - 0.5, 2.5, true); truck(bx0 + 0.55, by1 - 0.4, 0.2, PAINTS[3]); poste(2.5, 1.5);
    }
    if (scene === 'piedra') {
      truck(1.0, by0 + 0.5, Math.PI, PAINTS[2]); truck(3.6, by0 + 0.55, Math.PI, PAINTS[0]);
      truck(1.6, by1 - 0.45, 0, PAINTS[4]); truck(4.4, by1 - 0.5, 0.1, PAINTS[1]);
      add(piece('surtidor', { s: 0.9 }, null), bx1 - 0.45, 1.0); tambor(bx1 - 0.45, 1.6, true); tambor(bx0 + 0.4, 1.5); poste(bx0 + 0.4, 0.6);
    }
    if (scene === 'faros') {
      pila(3.0, by0 + 0.4); pila(bx1 - 0.6, by1 - 0.45, 0.4); tambor(bx1 - 0.6, by0 + 0.4, true); tambor(5.4, by0 + 0.3);
      poste(1.5, by1 - 0.4); pl(1.5, by1 - 0.4); add(alamo(true, 2.8), bx0 + 0.3, by0 + 0.3);
    }
    if (scene === 'galpon') {
      const g = add(piece('galpon_coop', { s: 1.0, keep: true }, () => P.station(8, 4.4, 2.4)), 3.0, by0 + 1.15);
      const sg = sign('Cooperativa La Vendimia', 2.8, 0.28); sg.position.set(0, 2.99, 2.38); g.add(sg);
      const l = new THREE.PointLight(0xffb060, 1.2, 7, 2); l.position.set(0, 1.4, 2.6); g.add(l);
      pila(bx0 + 0.5, 1.5); pila(bx0 + 0.45, 3.2, 0.4); tambor(bx1 - 0.4, 1.5, true); tambor(bx1 - 0.45, 2.2);
      poste(bx0 + 0.4, by1 - 0.4); pl(bx0 + 0.4, by1 - 0.4);
    }
    // luces cálidas para la noche
    if (LVD.sky === 'noche' || LVD.sky === 'anochecer') { pl(1.5, 1.5); pl(4.5, 2.0); }
  }


  // ---------- piezas del capítulo 4: la Vía Blanca ----------
  // Baldosas de vereda (las "vainillas" mendocinas) dibujadas en un canvas
  let TEX_VEREDA = null, TEX_ASFALTO = null, TEX_HAZ = null;
  function veredaTex() {
    if (TEX_VEREDA) return TEX_VEREDA;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
    x.fillStyle = '#8c8173'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const v = 128 + ((i * 7 + j * 13) % 5) * 6;
      x.fillStyle = `rgb(${v},${v - 10},${v - 24})`; x.fillRect(i * 32 + 1.5, j * 32 + 1.5, 29, 29);
      x.fillStyle = 'rgba(0,0,0,.08)'; for (let k = 0; k < 9; k++) x.fillRect(i * 32 + 4 + (k % 3) * 9, j * 32 + 4 + Math.floor(k / 3) * 9, 4, 4);
    }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; TEX_VEREDA = t; return t;
  }
  function asfaltoTex() {
    if (TEX_ASFALTO) return TEX_ASFALTO;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
    x.fillStyle = '#3a3640'; x.fillRect(0, 0, 128, 128);
    let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) { const v = 40 + R() * 40; x.fillStyle = `rgba(${v + 10},${v + 6},${v + 14},.6)`; x.fillRect(R() * 128, R() * 128, 1.5, 1.5); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; TEX_ASFALTO = t; return t;
  }
  function hazTex() {   // haz del reflector sobre el piso: fuerte cerca, se apaga lejos
    if (TEX_HAZ) return TEX_HAZ;
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, 'rgba(235,244,255,.85)'); g.addColorStop(0.75, 'rgba(225,238,255,.4)'); g.addColorStop(1, 'rgba(220,235,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 256);
    const v = x.createLinearGradient(0, 0, 64, 0); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.35, 'rgba(0,0,0,0)'); v.addColorStop(0.65, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)');
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = v; x.fillRect(0, 0, 64, 256);
    TEX_HAZ = new THREE.CanvasTexture(cv); return TEX_HAZ;
  }
  const FLOAT_Y = 0.34;   // altura de la plataforma del carro: ahí se para el personaje
  // Carro alegórico (el de la Reina tiene trono y más flores)
  function floatMesh(queen) {
    const g = piece(queen ? 'carro_reina' : 'carro', { s: 1.0 }, () => {
      const f = new THREE.Group();
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.3, 1.3), mat(0xf1ead8)); b.position.y = 0.17; f.add(b);
      const sk = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 1.34), mat(queen ? 0x7a1f36 : 0x3f6a4a)); sk.position.y = 0.08; f.add(sk);
      return shadow(f);
    });
    const l = new THREE.PointLight(queen ? 0xffd890 : 0xffc880, 0.9, 4.5, 2); l.position.set(0, 1.4, 0.4); g.add(l);
    return g;
  }
  // Público en un punto de escondite: dos grupos de gente en las esquinas de atrás (adelante no, taparían el punto)
  function crowdSpot(board, p) {
    [[-0.62, -0.8, 0.2, 0.82], [0.7, -0.74, -0.4, 0.8]].forEach(([dx, dz, r, sc], i) => {
      const g = piece(['gente_c', 'gente_b', 'gente'][i], { s: sc * 1.18 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 1.1 * sc, 10), mat([0x8a2846, 0x4f7a9a, 0xc9a33a][i])); m.position.y = 0.55 * sc; return shadow(m); });
      g.position.set(p.x + dx, p.y, p.z + dz); g.rotation.y = r; board.add(g);
    });
  }
  // Torre con reflector. El haz sale de la lente (mira a +Z) y se estira hasta donde ve.
  function reflectorTower() {
    const g = new THREE.Group();
    g.add(piece('reflector', { s: 1.0 }, () => {
      const t = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.8, 8), mat(0x4a4c55, { metalness: 0.4 })); post.position.y = 0.9; t.add(post);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.36, 16), mat(0x2c2e35, { metalness: 0.5 })); head.rotation.x = Math.PI / 2; head.position.y = 1.85; t.add(head);
      return shadow(t);
    }));
    const lens = new THREE.Vector3(0, 1.86, 0.26);
    const bright = new THREE.Mesh(new THREE.CircleGeometry(0.2, 20), new THREE.MeshBasicMaterial({ color: 0xf4f8ff }));
    bright.position.copy(lens); bright.position.z += 0.01; g.add(bright);
    const coneGeo = new THREE.CylinderGeometry(0.85, 0.16, 1, 24, 1, true); coneGeo.translate(0, 0.5, 0);
    const coneM = new THREE.MeshBasicMaterial({ color: 0xdfeaff, transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const cone = new THREE.Mesh(coneGeo, coneM); cone.position.copy(lens); g.add(cone);
    const floorM = new THREE.MeshBasicMaterial({ map: hazTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1), floorM); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.075; g.add(floor);
    const spot = new THREE.SpotLight(0xe6efff, 1.5, 12, 0.32, 0.5, 1.2); spot.position.copy(lens); g.add(spot, spot.target);
    const Yv = new THREE.Vector3(0, 1, 0);
    g.userData.setBeam = (n, SP) => {
      const L = Math.max(1.1, n * SP + 0.45), far = new THREE.Vector3(0, 0.05, 0.35 + L * 0.82);
      const d = far.clone().sub(lens), len = d.length(); d.normalize();
      cone.scale.set(Math.max(0.6, n * 0.45), len, Math.max(0.6, n * 0.45)); cone.quaternion.setFromUnitVectors(Yv, d);
      floor.scale.set(1, L, 1); floor.position.z = 0.35 + L / 2;
      spot.target.position.copy(far);
    };
    g.userData.setPower = on => { cone.visible = floor.visible = spot.visible = on; bright.material.color.set(on ? 0xf4f8ff : 0x30343c); };
    g.userData.setBeam(3, 2);
    return g;
  }
  // Guirnalda de foquitos de colores colgando entre dos puntos (catenaria)
  function garland(board, a, b, sag = 0.45, n = 14) {
    const cols = [0xffd36b, 0xff7a6b, 0x7fd3ff, 0xa8f08a, 0xff9ad8];
    const geo = new THREE.SphereGeometry(0.055, 8, 6);
    const pts = [];
    for (let i = 0; i <= 24; i++) { const u = i / 24, p = a.clone().lerp(b, u); p.y -= Math.sin(Math.PI * u) * sag; pts.push(p); }
    const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x1a1a1f })); board.add(wire);
    const L = []; for (let i = 1; i < n; i++) { const u = i / n, p = a.clone().lerp(b, u); p.y -= Math.sin(Math.PI * u) * sag + 0.05; L.push({ x: p.x, y: p.y, z: p.z, c: cols[i % cols.length] }); }
    board.add(ENTORNO.instancias(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }), L, false));
  }

  function buildVia(scene, board, toW, LV, LVD, box, add, api) {
    const [bx0, by0, bx1, by1] = box, W = (gx, gy) => toW(gx, gy);
    const F = ENTORNO.FAR, a0 = W(bx0, by0), a1 = W(bx1, by1), wW = F * 2, wD = F * 2;
    let sd = (LVD.name.length * 97) % 2147483647 || 3; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const GENTE = ['gente', 'gente_b', 'gente_c']; let ng = scene.length;
    // vereda de baldosas en toda la maqueta
    const vt = veredaTex().clone(); vt.needsUpdate = true; vt.repeat.set(wW / 1.2, wD / 1.2);
    const ver = new THREE.Mesh(new THREE.PlaneGeometry(wW - 0.12, wD - 0.12), mat(0xffffff, { map: vt, roughness: 0.92 }));
    ver.rotation.x = -Math.PI / 2; ver.position.set(0, 0.006, a0.z - 4 + F); ver.receiveShadow = true; board.add(ver);
    // la calle del desfile: asfalto, cordones y las líneas blancas de la Vía Blanca
    const rows = { sanmartin: [1], reflectores: [3], carro: [1], entrecarros: [1, 2], reina: [1] }[scene] || [];
    if (rows.length) {
      const y0 = Math.min(...rows) - 0.5, y1 = Math.max(...rows) + 0.5, z0 = W(0, y0).z, z1 = W(0, y1).z;
      const at = asfaltoTex().clone(); at.needsUpdate = true; at.repeat.set(wW / 2, (z1 - z0) / 2);
      const st = new THREE.Mesh(new THREE.PlaneGeometry(wW - 0.12, z1 - z0), mat(0xffffff, { map: at, roughness: 0.96 }));
      st.rotation.x = -Math.PI / 2; st.position.set(0, 0.01, (z0 + z1) / 2); st.receiveShadow = true; board.add(st);
      const curb = mat(0xc4bcab, { roughness: 0.8 }), white = mat(0xf2efe6, { roughness: 0.6, emissive: 0x333028, emissiveIntensity: 0.4 });
      [z0, z1].forEach(z => { const c = new THREE.Mesh(new THREE.BoxGeometry(wW - 0.12, 0.07, 0.14), curb); c.position.set(0, 0.035, z); c.receiveShadow = true; board.add(c); });
      [z0 + 0.22, z1 - 0.22].forEach(z => { const l = new THREE.Mesh(new THREE.PlaneGeometry(wW - 0.4, 0.07), white); l.rotation.x = -Math.PI / 2; l.position.set(0, 0.014, z); board.add(l); });
      for (let x = -F + 0.6; x < F; x += 1.1) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.06), white); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.014, (z0 + z1) / 2); board.add(d); }
    }
    // fachadas al fondo (lado de atrás) y sobre el costado izquierdo
    const FA = [['fachada_a', 4.1], ['fachada_b', 3.3], ['fachada_c', 3.7]];
    const fs = 0.92;
    // la cuadra sigue para los dos lados, y atrás asoma otra manzana más alta
    [[a0.z + 0.55, 0, scene.length % 3], [a0.z - 3.4, 1.1, (scene.length + 1) % 3]].forEach(([z, y, k0], fila) => {
      const list = { fachada_a: [], fachada_b: [], fachada_c: [] }; let x = -F + 6 + fila * 1.7, k = k0;
      while (x < F - 4) {
        const [n, w] = FA[k++ % 3], ww = w * fs;
        // cada tanto una bocacalle
        if (k % 7 !== 3 || Math.abs(x) < 9) list[n].push({ x: x + ww / 2, y, z, s: fs });
        x += ww + 0.04;
      }
      Object.keys(list).forEach(n => board.add(scatter(n, list[n], fila === 0)));
    });
    // plátanos y farolas en la vereda de atrás, con guirnaldas entre farola y farola
    const backZ = (gy) => W(0, gy).z;
    const treeY = by0 + (LVD.pad ? LVD.pad.t : 1.5) * 0.62;
    const lampXs = [];
    for (let gx = Math.ceil(bx0 + 0.6) - 0.5; gx < bx1 - 0.4; gx += 2) {
      const t = add(piece('platano', { h: 2.6 + R() * 0.5 }, () => P.bush(1.2)), gx, treeY, R() * 6);
      if (scene !== 'plaza') lampXs.push(gx + 1);
    }
    const lampY = by1 - 0.3, lampRow = [];
    for (let gx = bx0 + 0.9; gx < bx1 - 0.5; gx += 2.6) lampRow.push(gx);
    lampRow.forEach((gx, i) => {
      add(piece('farola', { s: 0.95 }, () => P.farol(true)), gx, lampY, Math.PI / 2);
      if (i % 2 === 0) { const l = new THREE.PointLight(0xffc27a, 0.8, 7, 2); const p = W(gx, lampY); l.position.set(p.x, 2.4, p.z); board.add(l); }
    });
    // guirnaldas de fachada a fachada sobre la vereda de atrás
    for (let gx = bx0 + 1; gx < bx1 - 1.2; gx += 2.6) garland(board, W(gx, by0 + 0.4).setY(2.7), W(gx + 2.6, by0 + 0.4).setY(2.7), 0.5);
    // público detrás de las vallas, adelante (bajo, para no tapar el tablero)
    if (scene !== 'plaza') {
      for (let gx = bx0 + 1.7; gx < bx1 - 0.6; gx += 2.6) {
        add(piece('valla', { s: 0.85 }, null), gx, by1 - 0.5, 0);
        add(piece(GENTE[ng++ % 3], { s: 0.86 }, null), gx + 0.15, by1 - 0.22, Math.PI + (R() - 0.5) * 0.8);
      }
    }
    // gente mirando desde la vereda de atrás
    for (let gx = bx0 + 1.3; gx < bx1 - 0.6; gx += 2) if (R() < 0.7) add(piece(GENTE[ng++ % 3], { s: 0.92 }, null), gx, treeY + 0.45, (R() - 0.5) * 0.9);
    // tribuna de las autoridades en los niveles de los carros
    if (scene === 'carro' || scene === 'reina' || scene === 'entrecarros') {
      add(piece('tribuna', { s: 0.82 }, null), (bx0 + bx1) / 2 + (scene === 'reina' ? 1.5 : -1.2), by0 + 0.95, 0);
    }
    // la plaza: fuente en el hueco del medio y canteros de pasto
    if (scene === 'plaza') {
      add(piece('fuente', { s: 0.74 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.05, 0.4, 24), mat(0xb3aa98)); m.position.y = 0.2; return shadow(m); }), 3, 2);
      const grass = mat(0x4f6b3a, { roughness: 1 });
      for (let gx = 0; gx < 6; gx++) for (let gy = 0; gy < 4; gy++) {
        if ((gx === 2 || gx === 3) && (gy === 1 || gy === 2)) continue;   // al lado de la fuente
        if (R() < 0.45) continue;
        const p = W(gx + 0.5, gy + 0.5), c = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 1.15), grass); c.position.set(p.x, 0.03, p.z); c.receiveShadow = true; board.add(c);
        if (R() < 0.35) add(P.bush(0.55), gx + 0.5, gy + 0.5);
      }
      [[bx0 + 0.5, by1 - 0.6], [bx1 - 0.5, by1 - 0.6], [bx1 - 0.5, 2]].forEach(([gx, gy]) => add(piece('farola', { s: 0.95 }, () => P.farol(true)), gx, gy));
      const l = new THREE.PointLight(0x9fd4ff, 0.9, 6, 2); const pf = W(3, 2); l.position.set(pf.x, 1.6, pf.z); board.add(l);
    }
    // luz cálida de la fiesta
    [[bx0 + 2, 1], [(bx0 + bx1) / 2, 1.5], [bx1 - 2, 1]].forEach(([gx, gy]) => { const p = W(gx, gy), l = new THREE.PointLight(0xff9d6a, 0.55, 9, 2); l.position.set(p.x, 3.2, p.z); board.add(l); });
  }

  // ---------- piezas del capítulo 5: el Teatro Griego ----------
  let TEX_TABLAS = null, TEX_PIEDRA = null;
  function tablasTex() {   // tablas del escenario
    if (TEX_TABLAS) return TEX_TABLAS;
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d');
    let sd = 5; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 8; i++) {
      const v = 120 + R() * 30; x.fillStyle = `rgb(${v + 22},${v - 8},${v - 40})`; x.fillRect(0, i * 32, 256, 32);
      x.fillStyle = 'rgba(40,20,10,.55)'; x.fillRect(0, i * 32, 256, 2);
      const cut = R() * 256; x.fillRect(cut, i * 32, 2, 32);
      x.strokeStyle = 'rgba(60,30,15,.18)'; for (let k = 0; k < 4; k++) { x.beginPath(); const y = i * 32 + 6 + k * 6; x.moveTo(0, y); x.bezierCurveTo(80, y + R() * 4, 170, y - R() * 4, 256, y); x.stroke(); }
    }
    TEX_TABLAS = new THREE.CanvasTexture(cv); TEX_TABLAS.wrapS = TEX_TABLAS.wrapT = THREE.RepeatWrapping; TEX_TABLAS.anisotropy = 4; return TEX_TABLAS;
  }
  function piedraTex() {   // sillares de piedra de las graderías
    if (TEX_PIEDRA) return TEX_PIEDRA;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
    x.fillStyle = '#8f8473'; x.fillRect(0, 0, 128, 128);
    let sd = 9; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) {
      const v = 175 + R() * 22, off = r % 2 ? 32 : 0;
      x.fillStyle = `rgb(${v},${v - 8},${v - 22})`; x.fillRect(c * 64 + off + 2, r * 32 + 2, 60, 28);
    }
    TEX_PIEDRA = new THREE.CanvasTexture(cv); TEX_PIEDRA.wrapS = TEX_PIEDRA.wrapT = THREE.RepeatWrapping; return TEX_PIEDRA;
  }
  function texMat(t, rx, ry, extra) { const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(rx, ry); return mat(0xffffff, Object.assign({ map: tt, roughness: 0.92 }, extra || {})); }
  // Rehén: el poste con la soga (el personaje lo pone game.js)
  function hostagePost() { return piece('poste', { s: 1.0 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 8), mat(0x7a5636)); m.position.y = 0.75; return shadow(m); }); }

  function buildTeatro(scene, board, toW, LV, LVD, box, add, api) {
    const [bx0, by0, bx1, by1] = box, W = (gx, gy) => toW(gx, gy), FARX = ENTORNO.FAR;
    const H = LVD.heights || {}, hOf = k => H[k] || 0;
    let sd = (LVD.name.length * 131) % 2147483647 || 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const xs = [...LV.nodes.keys()].map(k => +k.split(',')[0]), ys = [...LV.nodes.keys()].map(k => +k.split(',')[1]);
    const nx0 = Math.min(...xs), nx1 = Math.max(...xs), ny0 = Math.min(...ys), ny1 = Math.max(...ys);
    const stage = ['luces', 'bastidores', 'rehen', 'zorro'].includes(scene);
    // piso: tablas en el escenario; en el Parque, ripio con canteros
    const a0 = W(bx0, by0), a1 = W(bx1, by1);
    if (scene !== 'portones' && scene !== 'graderias') {
      const f0 = W(nx0 - 0.7, ny0 - 0.7), f1 = W(nx1 + 0.7, ny1 + 0.7);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(f1.x - f0.x, f1.z - f0.z), texMat(tablasTex(), (f1.x - f0.x) / 3, (f1.z - f0.z) / 3, scene === 'bastidores' ? { color: 0x9a8a7a } : {}));
      fl.rotation.x = -Math.PI / 2; fl.position.set((f0.x + f1.x) / 2, 0.006, (f0.z + f1.z) / 2); fl.receiveShadow = true; board.add(fl);
      // borde del escenario adelante, con candilejas encendidas
      const edge = new THREE.Mesh(new THREE.BoxGeometry(f1.x - f0.x, 0.14, 0.18), mat(0x4a2a1c)); edge.position.set((f0.x + f1.x) / 2, 0.07, f1.z); edge.castShadow = true; board.add(edge);
      for (let x = f0.x + 0.6; x < f1.x - 0.3; x += 1.1) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffc860, emissiveIntensity: 1.6 })); b.position.set(x, 0.16, f1.z); board.add(b); }
    } else if (scene === 'portones') {
      const g = new THREE.Mesh(new THREE.PlaneGeometry(FARX * 2, a1.z - a0.z - 1.4), texMat(veredaTex(), FARX * 2 / 1.6, (a1.z - a0.z) / 1.6, { color: 0xb9ad98 }));   // la avenida del Parque
      g.rotation.x = -Math.PI / 2; g.position.set(0, 0.012, (a0.z + a1.z) / 2 + 0.2); g.receiveShadow = true; board.add(g);
      const hx = W(3, 0).x, sen = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 14), texMat(veredaTex(), 1.6, 8.7, { color: 0xb9ad98 })); sen.rotation.x = -Math.PI / 2; sen.position.set(hx, 0.011, a0.z - 5); sen.receiveShadow = true; board.add(sen);   // y el paseo que entra por el portón
    }
    // graderías: cada fila con altura es un escalón de piedra; las escaleras unen filas
    const stoneTop = texMat(piedraTex(), 3, 1), stoneFront = texMat(piedraTex(), 3, 0.5, { color: 0xd9cdb8 });
    const rowsH = {}; for (const k of LV.nodes.keys()) { const [x, y] = k.split(',').map(Number); if (hOf(k) > 0) rowsH[y] = hOf(k); }
    const tier = (y0, y1, h, xa = nx0 - 0.62, xb = nx1 + 0.62) => {
      const p0 = W(xa, y0), p1 = W(xb, y1), w = p1.x - p0.x, d = p1.z - p0.z;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [stoneFront, stoneFront, stoneTop, stoneTop, stoneFront, stoneFront]);
      b.position.set((p0.x + p1.x) / 2, h / 2, (p0.z + p1.z) / 2); b.castShadow = b.receiveShadow = true; board.add(b);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.06, 0.12), mat(0xe6dccb, { roughness: 0.8 })); lip.position.set(b.position.x, h + 0.01, p1.z - 0.04); board.add(lip);
      return b;
    };
    if (scene !== 'graderias') for (const y in rowsH) tier(+y - 0.5, +y + 0.5, rowsH[y]);   // las de las graderías las arma ENTORNO.anfiteatro, en semicírculo
    const stepM = mat(0xd8ccb6, { roughness: 0.85 });
    const done = new Set();
    for (const [a, ns] of LV.adj) for (const b of ns) {
      const id = a < b ? a + '|' + b : b + '|' + a; if (done.has(id)) continue; done.add(id);
      const ha = hOf(a), hb = hOf(b); if (ha === hb) continue;
      const [ax, ay] = a.split(',').map(Number), [bx, by] = b.split(',').map(Number);
      const hi = ha > hb ? [ax, ay, ha] : [bx, by, hb], lo = ha > hb ? [bx, by, hb] : [ax, ay, ha];
      const dir = Math.sign(lo[1] - hi[1]) || 0, dirx = Math.sign(lo[0] - hi[0]) || 0;
      const start = W(hi[0] + dirx * 0.5, hi[1] + dir * 0.5), end = W(lo[0] - dirx * 0.22, lo[1] - dir * 0.22);
      const n = Math.max(3, Math.round((hi[2] - lo[2]) / 0.15));
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n, hgt = hi[2] - (hi[2] - lo[2]) * (i + 1) / n + 0.0001;
        const p = start.clone().lerp(end, u), len = start.distanceTo(end) / n;
        const st = new THREE.Mesh(new THREE.BoxGeometry(dirx ? len + 0.02 : 0.7, Math.max(0.04, hgt + (hi[2] - lo[2]) / n), dirx ? 0.7 : len + 0.02), stepM);
        st.position.set(p.x, (Math.max(0.04, hgt + (hi[2] - lo[2]) / n)) / 2, p.z); st.castShadow = st.receiveShadow = true; board.add(st);
      }
    }
    // piezas que se repiten
    const pino = (gx, gy, h) => add(piece('pino', { h: h || 2.6 + R() * 0.8 }, () => P.bush(1.1)), gx, gy, R() * 6);
    const farola = (gx, gy, ry) => { add(piece('farola', { s: 0.95 }, () => P.farol(true)), gx, gy, ry || 0); const p = W(gx, gy), l = new THREE.PointLight(0xffc27a, 0.7, 6, 2); l.position.set(p.x, 2.3, p.z); board.add(l); };
    const columna = (gx, gy, s, y0) => { const c = add(piece('columna', { s: s || 0.8 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 2.4, 14), mat(0xc9bba3)); m.position.y = 1.2; return shadow(m); }), gx, gy); if (y0) c.position.y = y0; return c; };
    const backdrop = (s) => { const e = add(piece('escenario', { s: s || 1.1 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(7, 4, 0.5), mat(0x8c1d34)); m.position.y = 2; return shadow(m); }), (nx0 + nx1) / 2, by0 + 0.45); return e; };
    // tablero de luces junto al punto de la palanca, con la palanca que se mueve
    if (LV.sw) {
      const [sx, sy] = LV.sw.split(',').map(Number);
      const ox = sx <= nx0 ? -0.62 : sx >= nx1 ? 0.62 : 0, oy = ox ? -0.55 : -0.62;
      const t = add(piece('tablero', { s: 1.0 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 0.3), mat(0x5b6b62)); m.position.y = 0.5; return shadow(m); }), sx + ox, sy + oy, ox < 0 ? Math.PI / 2 : ox > 0 ? -Math.PI / 2 : 0);
      t.position.y = hOf(LV.sw);
      api.lever = () => { let L = null; t.traverse(o => { if (!L && o.name && o.name.indexOf('palanca') >= 0) L = o; }); return L; };
      const pl = new THREE.PointLight(0x9fe0a0, 0.5, 3, 2); const pp = W(sx + ox, sy + oy); pl.position.set(pp.x, 1.3, pp.z); board.add(pl);
    }
    // candilejas: la caja de luz de donde sale cada haz
    api.beams = (LVD.lights || []).map((l, i) => {
      const L = LV.lights[i], [x, y] = l.from, [dx, dy] = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] }[l.dir];
      const p = W(x - dx * 0.95, y - dy * 0.95), bx = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.6), mat(0x2b2b30, { metalness: 0.5 }));
      bx.position.set(p.x, 0.45, p.z); bx.castShadow = true; board.add(bx);
      const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.3, 6), mat(0x2b2b30)); legs.position.set(p.x, 0.12, p.z); board.add(legs);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.17, 16), new THREE.MeshBasicMaterial({ color: 0xffe9a8 })); lens.position.set(p.x + dx * 0.26, 0.46, p.z + dy * 0.31); lens.rotation.y = dx ? Math.PI / 2 * dx : (dy > 0 ? 0 : Math.PI); board.add(lens);
      const b = beam(board, toW, LV, L, i); b.lens = lens; return b;
    });
    if (scene === 'portones') {
      add(piece('porton', { s: 0.9 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 0.4), mat(0x23252b)); m.position.y = 1.3; return shadow(m); }), 3, by0 + 0.5);
      const bar = mat(0x23252b, { metalness: 0.5, roughness: 0.5 });
      [[bx0 + 0.2, 1.7], [4.0, bx1 - 0.2]].forEach(([g0, g1]) => {   // reja a los costados del portón
        const p0 = W(g0, by0 + 0.5), p1 = W(g1, by0 + 0.5);
        for (let x = p0.x; x <= p1.x; x += 0.24) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 5), bar); r.position.set(x, 0.75, p0.z); board.add(r); }
        [0.3, 1.35].forEach(y => { const t = new THREE.Mesh(new THREE.BoxGeometry(p1.x - p0.x, 0.04, 0.04), bar); t.position.set((p0.x + p1.x) / 2, y, p0.z); board.add(t); });
      });
      pino(bx0 + 0.5, by0 + 1.1); pino(bx1 - 0.5, by0 + 1.2); pino(bx1 - 0.5, 1.6); pino(bx0 + 0.45, 2.3, 2.4);
      farola(1.5, by0 + 1.0); farola(4.6, by0 + 1.0); farola(bx1 + 0.35, by1 - 0.5);
      add(piece('cerro_gloria', { s: 0.5 }, null), bx1 - 1.7, by0 + 0.9);
    }
    if (scene === 'graderias') { farola(bx1 - 0.6, 3); farola(bx0 + 0.6, 3); }
    // las graderías quedan a la vista: el telón ya no las tapa, solo hay columnas y torres a los costados
    if (scene === 'luces' || scene === 'rehen' || scene === 'zorro') {
      columna(nx0 - 0.95, ny0 - 0.75, 0.95); columna(nx1 + 0.95, ny0 - 0.75, 0.95); columna(nx0 + 0.9, ny0 - 0.95, 0.7); columna(nx1 - 0.9, ny0 - 0.95, 0.7);
    }
    if (scene === 'luces') { pino(bx0 + 0.4, by1 - 0.5, 2.2); farola(bx1 - 0.5, by1 - 0.4); }
    if (scene === 'bastidores') {
      // telones colgados vistos desde atrás, bolsas de arena, cajones y percheros
      const tel = mat(0x7a1a2e, { roughness: 0.85 });
      [[nx0 + 1.5, by0 + 0.4], [nx1 - 1.5, by0 + 0.4]].forEach(([gx, gy]) => { const p = W(gx, gy); for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.34, 3.2, 0.12), tel); c.position.set(p.x - 1.4 + i * 0.34, 1.6, p.z + Math.sin(i * 1.7) * 0.08); c.castShadow = true; board.add(c); } });
      const rope = mat(0xc8a46a); for (let i = 0; i < 3; i++) { const p = W(bx0 + 0.4, 0.5 + i * 1.2); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3, 5), rope); r.position.set(p.x, 1.5, p.z); board.add(r); const bag = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), mat(0x8c7a5a)); bag.scale.y = 1.3; bag.position.set(p.x, 0.5 + i * 0.3, p.z); board.add(bag); }
      add(piece('pila', { s: 0.9 }, () => P.crate(0.9)), bx1 - 0.5, by1 - 0.5); add(piece('pila', { s: 0.8 }, () => P.crate(0.8)), bx0 + 0.5, by1 - 0.4, 0.4);
      add(piece('tambor_rojo', { s: 0.75 }, () => P.barrel()), bx1 - 0.45, 1.5);
      const lb = new THREE.PointLight(0xffd9a0, 0.8, 7, 2); const pb = W(3, 1); lb.position.set(pb.x, 3, pb.z); board.add(lb);
    }
    if (scene === 'rehen') { pino(bx1 - 0.4, by1 - 0.5, 2.3); farola(bx0 + 0.5, by1 - 0.4); }
    if (scene === 'zorro') {
      add(piece('camioneta', { s: 0.82 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 1.0), mat(0x6e1a2c)); m.position.y = 0.5; return shadow(m); }), nx1 + 1.25, ny1 - 0.05, -Math.PI / 2);
      columna(3, 2, 0.7);   // en el hueco del medio, una columna caída de la escenografía
      pino(bx0 + 0.4, by1 - 0.5, 2.3); farola(bx1 - 0.5, 1.2);
    }
    // luz de escena: azul de luna y un frente cálido
    const fill = new THREE.PointLight(stage ? 0xffb07a : 0xbfd0ff, 0.6, 14, 2); const pc = W((nx0 + nx1) / 2, ny1 + 1); fill.position.set(pc.x, 3.5, pc.z); board.add(fill);
  }

  return { loadKit, build, has, applyKit, kitClone, crateMesh, stonePile, floatMesh, crowdSpot, reflectorTower, hostagePost, piece, scatter, piedraTex: () => piedraTex(), size: n => KIT[n] && KIT[n].size, FLOAT_Y };
})();
