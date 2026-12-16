// Realistic 3D studio gear (three.js r128). Everything reacts to the music.
function hero3d(canvas, kind) {
  if (!window.THREE) return;
  const T = THREE;
  let R;
  try {
    R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (e) {
    return;
  }
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.outputEncoding = T.sRGBEncoding;
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(30, 1, 0.1, 200);
  const PINK = 0xff4fb8,
    BLUE = 0x3d8bff,
    PURPLE = 0x9d5cff;

  // studio reflections: a dark room with coloured softboxes
  const room = new T.Scene();
  room.background = new T.Color(0x0a0a10);
  [
    [0xffffff, 6, 0, 9, 2, 10, 5],
    [PINK, 5, -9, 2, 3, 3, 8],
    [BLUE, 5, 9, 3, 1, 3, 8],
    [PURPLE, 3, 0, 2, -9, 12, 3],
    [0xffffff, 1.6, 2, 3, 9, 7, 3],
  ].forEach(([c, k, x, y, z, w, h]) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        color: new T.Color(c).multiplyScalar(k),
        side: T.DoubleSide,
      }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  });
  const pm = new T.PMREMGenerator(R);
  scene.environment = pm.fromScene(room, 0.03).texture;
  pm.dispose();

  const key = new T.DirectionalLight(0xffffff, 1.3);
  key.position.set(3, 9, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0005;
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  scene.add(key);
  const rimA = new T.PointLight(PINK, 1.4, 30);
  rimA.position.set(-6, 3, -3);
  scene.add(rimA);
  const rimB = new T.PointLight(BLUE, 1.4, 30);
  rimB.position.set(6, 3, -2);
  scene.add(rimB);

  const tex = (w, h, draw, color = true) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    if (color) t.encoding = T.sRGBEncoding;
    t.anisotropy = R.capabilities.getMaxAnisotropy();
    return t;
  };
  const grain = tex(
    256,
    256,
    (g, w, h) => {
      const d = g.createImageData(w, h);
      for (let i = 0; i < d.data.length; i += 4) {
        const v = 120 + Math.random() * 135;
        d.data.set([v, v, v, 255], i);
      }
      g.putImageData(d, 0, 0);
    },
    false,
  );
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.repeat.set(3, 3);
  const P = (color, o) =>
    new T.MeshPhysicalMaterial(
      Object.assign(
        {
          color: new T.Color(color).convertSRGBToLinear(),
          roughness: 0.4,
          metalness: 0,
        },
        o,
      ),
    );
  const black = P(0x17171c, {
      roughness: 0.55,
      roughnessMap: grain,
      clearcoat: 0.3,
    }),
    gloss = P(0x0b0b0f, { roughness: 0.18, clearcoat: 1 }),
    rubber = P(0x0e0e11, { roughness: 0.85 }),
    chrome = P(0xe8e8f0, { metalness: 1, roughness: 0.16 }),
    alu = P(0x9a9aa8, { metalness: 1, roughness: 0.35, roughnessMap: grain }),
    white = P(0xf2f0ee, { roughness: 0.2, clearcoat: 1 }),
    leather = P(0x15141a, {
      roughness: 0.65,
      bumpMap: grain,
      bumpScale: 0.012,
    });
  const glow = (c) =>
    P(c, {
      emissive: new T.Color(c).convertSRGBToLinear(),
      emissiveIntensity: 0.8,
      roughness: 0.3,
    });

  const root = new T.Group();
  scene.add(root);
  const add = (g, m, x = 0, y = 0, z = 0, p = root) => {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    p.add(o);
    return o;
  };
  const group = (x = 0, y = 0, z = 0, p = root) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    p.add(g);
    return g;
  };
  const rbox = (w, h, d, r) => {
    const s = new T.Shape(),
      x = w / 2 - r,
      y = h / 2 - r;
    s.absarc(x, y, r, 0, Math.PI / 2);
    s.absarc(-x, y, r, Math.PI / 2, Math.PI);
    s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5);
    s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
    const b = Math.min(r * 0.5, d / 4),
      g = new T.ExtrudeGeometry(s, {
        depth: d - b * 2,
        bevelThickness: b,
        bevelSize: b,
        bevelOffset: -b,
        bevelSegments: 4,
        curveSegments: 10,
      });
    g.translate(0, 0, -(d - b * 2) / 2);
    return g;
  };
  const slab = (w, h, d, r, m, x, y, z, p) => {
    const o = add(rbox(w, h, d, r), m, x, y, z, p);
    o.rotation.x = -Math.PI / 2;
    return o;
  };
  const cyl = (a, b, h, m, x, y, z, p, n = 48) =>
    add(new T.CylinderGeometry(a, b, h, n), m, x, y, z, p);
  const ring = (r, t, m, x, y, z, p) =>
    add(new T.TorusGeometry(r, t, 16, 64), m, x, y, z, p);
  const lathe = (pts, m, x, y, z, p) =>
    add(
      new T.LatheGeometry(
        pts.map((v) => new T.Vector2(v[0], v[1])),
        64,
      ),
      m,
      x,
      y,
      z,
      p,
    );
  const tube = (pts, r, m, p) =>
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((v) => new T.Vector3(...v))),
        80,
        r,
        16,
      ),
      m,
      0,
      0,
      0,
      p,
    );
  const label = (text, w, h, size, color = "#fff") =>
    new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        transparent: true,
        map: tex(512, Math.round((512 * h) / w), (g, cw, ch) => {
          g.fillStyle = color;
          g.font = `700 ${size}px Sora, sans-serif`;
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.fillText(text, cw / 2, ch / 2);
        }),
      }),
    );
  const anim = [];

  function monitor(x, y, z, s, turn) {
    const g = group(x, y, z);
    g.scale.setScalar(s);
    g.rotation.y = turn;
    add(rbox(2, 3, 1.6, 0.16), black, 0, 0, 0, g);
    add(rbox(1.78, 2.78, 0.08, 0.12), gloss, 0, 0, 0.8, g);
    const cone = group(0, -0.45, 0.86, g);
    ring(0.68, 0.045, alu, 0, -0.45, 0.86, g);
    ring(0.57, 0.09, rubber, 0, 0, 0, cone);
    lathe(
      [
        [0, -0.02],
        [0.18, 0],
        [0.52, 0.2],
      ],
      P(0xdadae4, {
        roughness: 0.45,
        metalness: 0.35,
        bumpMap: grain,
        bumpScale: 0.006,
        side: T.DoubleSide,
      }),
      0,
      0,
      -0.19,
      cone,
    ).rotation.x = Math.PI / 2;
    add(
      new T.SphereGeometry(0.2, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2),
      gloss,
      0,
      0,
      -0.14,
      cone,
    ).rotation.x = Math.PI / 2;
    ring(0.31, 0.05, alu, 0, 0.8, 0.86, g);
    ring(0.24, 0.035, rubber, 0, 0.8, 0.86, g);
    add(
      new T.SphereGeometry(0.17, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2),
      chrome,
      0,
      0.8,
      0.83,
      g,
    ).rotation.x = Math.PI / 2;
    for (const sx of [-0.74, 0.74])
      for (const sy of [-1.24, 1.24])
        cyl(0.055, 0.055, 0.05, chrome, sx, sy, 0.87, g, 16).rotation.x =
          Math.PI / 2;
    cyl(0.035, 0.035, 0.05, glow(BLUE), 0, -1.3, 0.87, g, 16).rotation.x =
      Math.PI / 2;
    anim.push((t, f) => (cone.position.z = 0.86 + (f[2] / 255) * 0.1));
  }

  function headphones(x, y, z, s) {
    const g = group(x, y, z);
    g.scale.setScalar(s);
    const arc = (rad, lift) =>
      Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * (0.04 + (0.92 * i) / 8);
        return [Math.cos(a) * rad, Math.sin(a) * rad * 1.05 + lift, 0];
      });
    tube(arc(1.45, 0.1), 0.09, chrome, g);
    tube(arc(1.36, 0.08).slice(2, 7), 0.17, leather, g);
    [-1, 1].forEach((d) => {
      const c = group(d * 1.36, -0.2, 0, g);
      c.rotation.z = d * 0.1;
      tube(
        [
          [d * 0.07, 0.55, 0],
          [d * 0.26, 0.2, 0],
          [d * 0.24, -0.1, 0],
        ],
        0.07,
        alu,
        c,
      );
      const cup = group(0, -0.25, 0, c);
      cup.rotation.z = (-d * Math.PI) / 2;
      lathe(
        [
          [0, 0.46],
          [0.4, 0.45],
          [0.62, 0.36],
          [0.68, 0.18],
          [0.66, -0.02],
          [0, -0.02],
        ],
        gloss,
        0,
        0,
        0,
        cup,
      );
      ring(0.46, 0.03, chrome, 0, 0.43, 0, cup).rotation.x = Math.PI / 2;
      const pad = ring(0.47, 0.2, leather, 0, -0.16, 0, cup);
      pad.rotation.x = Math.PI / 2;
      cyl(0.34, 0.34, 0.05, rubber, 0, -0.06, 0, cup);
      const l = label("BIGG", 0.7, 0.25, 120);
      l.rotation.x = -Math.PI / 2;
      l.rotation.z = (d * Math.PI) / 2;
      l.position.y = 0.475;
      cup.add(l);
    });
    anim.push((t, f) => {
      g.position.y = y + Math.sin(t * 1.3) * 0.12;
      g.scale.setScalar(s * (1 + (f[2] / 255) * 0.05));
      g.rotation.y = Math.sin(t * 0.6) * 0.5;
    });
  }

  function turntable() {
    slab(6.4, 4.8, 0.55, 0.22, black, 0, 0, 0);
    slab(6.3, 4.7, 0.06, 0.2, alu, 0, 0.29, 0);
    for (const x of [-2.8, 2.8])
      for (const z of [-2, 2]) cyl(0.3, 0.26, 0.3, rubber, x, -0.42, z);
    cyl(2.12, 2.16, 0.22, chrome, -0.75, 0.42, 0, root, 96);
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * Math.PI * 2;
      add(
        new T.SphereGeometry(0.022, 8, 8),
        gloss,
        -0.75 + Math.cos(a) * 2.14,
        0.42,
        Math.sin(a) * 2.14,
      );
    }
    const rec = group(-0.75, 0.57, 0);
    const grooves = tex(1024, 1024, (g, w) => {
      g.fillStyle = "#111116";
      g.fillRect(0, 0, w, w);
      for (let r = 190; r < 505; r += 2.6) {
        g.strokeStyle = `rgba(255,255,255,${Math.random() * 0.07 + (Math.floor(r) % 70 < 3 ? 0.12 : 0.015)})`;
        g.beginPath();
        g.arc(w / 2, w / 2, r, 0, 7);
        g.stroke();
      }
    });
    const vinyl = P(0xffffff, {
      map: grooves,
      roughness: 0.26,
      metalness: 0.35,
      clearcoat: 0.6,
    });
    cyl(2, 2, 0.08, [gloss, vinyl, gloss], 0, 0, 0, rec, 96);
    const art = tex(512, 512, (g, w) => {
      const gr = g.createLinearGradient(0, 0, w, w);
      gr.addColorStop(0, "#ff4fb8");
      gr.addColorStop(0.5, "#9d5cff");
      gr.addColorStop(1, "#3d8bff");
      g.fillStyle = gr;
      g.fillRect(0, 0, w, w);
      g.fillStyle = "#fff";
      g.textAlign = "center";
      g.font = "900 72px Unbounded, sans-serif";
      g.fillText("idbiggboy", w / 2, 155);
      g.font = "700 46px Sora, sans-serif";
      g.fillText("STUDIO", w / 2, 385);
    });
    cyl(
      0.74,
      0.74,
      0.02,
      [gloss, P(0xffffff, { map: art, roughness: 0.5 }), gloss],
      0,
      0.05,
      0,
      rec,
    );
    cyl(0.05, 0.05, 0.28, chrome, 0, 0.15, 0, rec, 16);
    cyl(0.42, 0.46, 0.2, alu, 2.35, 0.42, -1.45);
    cyl(0.16, 0.16, 0.5, chrome, 2.35, 0.7, -1.45);
    tube(
      [
        [2.45, 0.98, -1.95],
        [2.35, 0.98, -1.45],
        [2.2, 0.98, -0.3],
        [1.85, 0.9, 0.55],
        [1.2, 0.76, 1.05],
      ],
      0.055,
      chrome,
      root,
    );
    cyl(0.22, 0.22, 0.34, gloss, 2.47, 0.98, -2.05).rotation.x = Math.PI / 2;
    const head = slab(0.26, 0.52, 0.13, 0.05, gloss, 1.07, 0.72, 1.13);
    head.rotation.z = -0.95;
    cyl(0.24, 0.24, 0.16, chrome, -2.7, 0.39, 1.85);
    cyl(0.15, 0.15, 0.05, glow(PINK), -2.7, 0.49, 1.85);
    slab(0.12, 1.7, 0.04, 0.02, rubber, 2.75, 0.33, 0.85);
    slab(0.36, 0.18, 0.16, 0.05, chrome, 2.75, 0.4, 1.1);
    anim.push((t) => (rec.rotation.y = -t * 3.49));
  }

  function microphone() {
    const mesh = tex(
      128,
      128,
      (g) => {
        g.strokeStyle = "#fff";
        g.lineWidth = 9;
        for (let i = -128; i <= 256; i += 26) {
          g.beginPath();
          g.moveTo(i, 0);
          g.lineTo(i + 128, 128);
          g.stroke();
          g.beginPath();
          g.moveTo(i, 128);
          g.lineTo(i + 128, 0);
          g.stroke();
        }
      },
      false,
    );
    mesh.wrapS = mesh.wrapT = T.RepeatWrapping;
    mesh.repeat.set(9, 5);
    const grille = P(0xe6e6f0, {
      metalness: 1,
      roughness: 0.25,
      alphaMap: mesh,
      alphaTest: 0.5,
      side: T.DoubleSide,
    });
    lathe(
      [
        [0, 0],
        [0.62, 0],
        [0.78, 0.12],
        [0.8, 2],
        [0, 2],
      ],
      P(0x23232c, { metalness: 0.85, roughness: 0.3 }),
      0,
      -1.4,
    );
    lathe(
      [
        [0.82, 0],
        [0.85, 0.06],
        [0.82, 0.12],
      ],
      chrome,
      0,
      0.55,
    );
    ring(0.79, 0.05, chrome, 0, -1.2, 0).rotation.x = Math.PI / 2;
    cyl(
      0.62,
      0.62,
      1.1,
      P(0xc9a0ff, { metalness: 1, roughness: 0.4 }),
      0,
      1.15,
      0,
    );
    lathe(
      [
        [0.8, 0],
        [0.82, 0.9],
        [0.74, 1.3],
        [0.5, 1.6],
        [0.2, 1.72],
        [0, 1.74],
      ],
      grille,
      0,
      0.65,
    );
    ring(0.815, 0.045, chrome, 0, 1.55, 0).rotation.x = Math.PI / 2;
    const l = label("idbiggboy", 1.2, 0.3, 100);
    l.position.set(0, -0.2, 0.815);
    root.add(l);
    cyl(0.05, 0.05, 0.06, glow(BLUE), 0, -0.65, 0.8).rotation.x = Math.PI / 2;
    [-0.9, 0.1].forEach(
      (y) => (ring(1.25, 0.09, gloss, 0, y, 0).rotation.x = Math.PI / 2),
    );
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2,
        b = a + 0.5;
      tube(
        [
          [Math.cos(a) * 1.25, -0.9, Math.sin(a) * 1.25],
          [Math.cos(b) * 0.8, -0.4, Math.sin(b) * 0.8],
        ],
        0.022,
        rubber,
        root,
      );
    }
    cyl(0.09, 0.09, 1.6, chrome, 0, -2.3, -0.0);
    cyl(1.2, 1.35, 0.22, black, 0, -3.15, 0);
    tube(
      [
        [1.25, -0.9, 0],
        [1.4, -1.6, 0],
        [0.1, -2.0, 0],
      ],
      0.08,
      alu,
      root,
    );
    const waves = [0, 1, 2].map((i) => {
      const w = ring(
        1,
        0.012,
        new T.MeshBasicMaterial({
          color: i % 2 ? PINK : BLUE,
          transparent: true,
        }),
        0,
        1.3,
        0,
      );
      w.castShadow = false;
      w.rotation.x = Math.PI / 2;
      return w;
    });
    anim.push((t, f) =>
      waves.forEach((w, i) => {
        const k = (t * 0.5 + i / 3) % 1;
        w.scale.setScalar(1 + k * 1.6);
        w.material.opacity = (1 - k) * (0.15 + f[2] / 300);
      }),
    );
  }

  function keyboard() {
    slab(8.2, 3.6, 0.5, 0.14, black, 0, 0, 0);
    [-4.2, 4.2].forEach((x) =>
      slab(
        0.22,
        3.7,
        0.68,
        0.08,
        P(0x6d3fd1, { roughness: 0.25, clearcoat: 1 }),
        x,
        0.03,
        0,
      ),
    );
    const keys = [];
    for (let i = 0; i < 22; i++) {
      const x = -3.82 + i * 0.364;
      keys.push(slab(0.33, 1.9, 0.24, 0.04, white, x, 0.34, 0.72));
      if (i < 21 && [0, 1, 3, 4, 5].includes(i % 7))
        keys.push(slab(0.21, 1.15, 0.28, 0.05, gloss, x + 0.182, 0.52, 0.33));
    }
    for (let i = 0; i < 8; i++) {
      const x = -3.4 + i * 0.48;
      cyl(0.15, 0.17, 0.3, alu, x, 0.4, -1.1);
      slab(0.03, 0.14, 0.02, 0.01, white, x, 0.56, -1.17);
    }
    const pads = [];
    for (let i = 0; i < 8; i++) {
      const m = P(0x2a2340, {
        emissive: new T.Color(i % 2 ? PINK : BLUE),
        emissiveIntensity: 0.15,
      });
      slab(
        0.36,
        0.36,
        0.12,
        0.05,
        m,
        1.2 + (i % 4) * 0.43,
        0.3,
        -1.35 + Math.floor(i / 4) * 0.43,
      );
      pads.push(m);
    }
    slab(1.1, 0.65, 0.08, 0.04, gloss, 0.35, 0.29, -1.15);
    const sc = label("amapiano 112", 1, 0.3, 70, "#8fc0ff");
    sc.rotation.x = -Math.PI / 2;
    sc.position.set(0.35, 0.34, -1.15);
    root.add(sc);
    const base = keys.map((k) => k.position.y);
    anim.push((t, f) => {
      keys.forEach((k, i) => {
        const lvl = f[2 + (i % 20)] / 255,
          down = Snd.analyser
            ? lvl > 0.72 && (i * 7 + Math.floor(t * 8)) % 9 === 0
            : (i * 5 + Math.floor(t * 3)) % 29 === 0;
        k.position.y += (base[i] - (down ? 0.09 : 0) - k.position.y) * 0.4;
      });
      pads.forEach(
        (m, i) =>
          (m.emissiveIntensity =
            0.15 +
            (f[3 + i * 3] / 255) * 1.2 +
            (Math.floor(t * 4) % 8 === i ? 0.7 : 0)),
      );
    });
  }

  function drumMachine() {
    slab(5.6, 5, 0.7, 0.2, black, 0, 0, 0);
    slab(
      5.4,
      4.8,
      0.06,
      0.18,
      P(0x2b2b36, { metalness: 0.9, roughness: 0.38, roughnessMap: grain }),
      0,
      0.37,
      0,
    );
    const pads = [];
    for (let i = 0; i < 16; i++) {
      const c = [PINK, PURPLE, BLUE][(i + Math.floor(i / 4)) % 3],
        m = P(0x34323f, {
          roughness: 0.7,
          emissive: new T.Color(c).convertSRGBToLinear(),
          emissiveIntensity: 0.1,
        });
      const x = -1.95 + (i % 4) * 0.86,
        z = -0.45 + Math.floor(i / 4) * 0.74;
      slab(0.74, 0.62, 0.18, 0.08, m, x, 0.48, z);
      pads.push({ m, x, z });
    }
    slab(2.5, 1.15, 0.12, 0.08, gloss, -0.65, 0.44, -1.6);
    const scr = tex(512, 220, (g, w, h) => {
      g.fillStyle = "#07122b";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#8fc0ff";
      g.font = "700 44px Sora, sans-serif";
      g.fillText("GQOM  126 BPM", 30, 62);
      for (let i = 0; i < 46; i++) {
        const v = 8 + Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23)) * 100;
        g.fillStyle = i % 3 ? "#ff4fb8" : "#9d5cff";
        g.fillRect(30 + i * 10, 150 - v / 2, 6, v);
      }
    });
    add(
      new T.PlaneGeometry(2.2, 0.95),
      new T.MeshBasicMaterial({ map: scr }),
      -0.65,
      0.515,
      -1.6,
    ).rotation.x = -Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const x = 1.45 + (i % 2) * 0.75,
        z = -1.75 + Math.floor(i / 2) * 0.7;
      cyl(0.24, 0.27, 0.32, alu, x, 0.55, z);
      slab(0.04, 0.2, 0.02, 0.01, white, x, 0.72, z - 0.11);
    }
    for (let i = 0; i < 4; i++)
      slab(
        0.55,
        0.25,
        0.14,
        0.05,
        i === 0 ? glow(PINK) : rubber,
        1.5 + (i % 2) * 0.7,
        0.46,
        0.7 + Math.floor(i / 2) * 0.45,
      );
    const l = label("idbiggboy  MPX", 1.9, 0.3, 60);
    l.rotation.x = -Math.PI / 2;
    l.position.set(1.75, 0.42, 2);
    root.add(l);
    anim.push((t, f) =>
      pads.forEach((p, i) => {
        const hit = (Math.floor(t * 8) * 5) % 16 === i,
          v =
            0.08 +
            (hit ? 1.1 : 0) +
            Math.max(0, f[2 + i * 2] / 255 - 0.5) * 1.6;
        p.m.emissiveIntensity += (v - p.m.emissiveIntensity) * 0.3;
      }),
    );
  }

  let tilt = 0.12,
    spread = 0.35;
  if (kind === "hiphop") {
    turntable();
    tilt = 0.62;
  } else if (kind === "drill") {
    microphone();
  } else if (kind === "amapiano") {
    keyboard();
    tilt = 0.65;
    spread = 0.3;
  } else if (kind === "gqom") {
    drumMachine();
    tilt = 0.72;
  } else if (kind === "trap") {
    monitor(-1.15, 0, 0, 1, 0.12);
    monitor(1.15, 0, 0, 1, -0.12);
    monitor(0, 2.62, 0, 0.72, 0);
  } else {
    monitor(-2.7, 0, -0.4, 0.92, 0.42);
    monitor(2.7, 0, -0.4, 0.92, -0.42);
    headphones(0, -0.1, 0.7, 1.02);
    spread = 0.2;
  }

  // centre the model and add a floor that catches its shadow
  const box = new T.Box3().setFromObject(root),
    c = box.getCenter(new T.Vector3()),
    size = box.getSize(new T.Vector3());
  const holder = new T.Group();
  scene.add(holder);
  holder.add(root);
  root.position.sub(c);
  const floor = new T.Mesh(
    new T.PlaneGeometry(60, 60),
    new T.ShadowMaterial({ opacity: 0.5 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -size.y / 2 - 0.05;
  floor.receiveShadow = true;
  scene.add(floor);
  const radius = size.length() / 2;

  let px = 0,
    drag = 0,
    down = null;
  addEventListener("pointermove", (e) => {
    px = e.clientX / innerWidth - 0.5;
    if (down !== null) {
      drag += (e.clientX - down) * 0.01;
      down = e.clientX;
    }
  });
  canvas.addEventListener("pointerdown", (e) => (down = e.clientX));
  addEventListener("pointerup", () => (down = null));
  addEventListener("pointercancel", () => (down = null));
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      wide = w > 800;
    R.setSize(w, h, false);
    cam.aspect = w / h;
    // share of the hero the model should fill
    const fw = wide ? 0.46 : 0.92,
      fh = wide ? 0.82 : 0.56,
      tan = Math.tan((cam.fov * Math.PI) / 360);
    const d = Math.max(
      (radius * 0.88) / (tan * fh),
      (radius * 0.9) / (tan * cam.aspect * fw),
    );
    cam.position.set(0, Math.sin(tilt) * d, Math.cos(tilt) * d);
    cam.lookAt(0, 0, 0);
    wide
      ? cam.setViewOffset(w, h, -w * 0.23, 0, w, h)
      : cam.setViewOffset(w, h, 0, h * 0.17, w, h);
    cam.updateProjectionMatrix();
  }
  addEventListener("resize", resize);
  resize();
  const f = new Uint8Array(128),
    still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clock = new T.Clock();
  let t = 0;
  (function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!still) t += dt;
    if (Snd.analyser) Snd.analyser.getByteFrequencyData(f);
    anim.forEach((a) => a(t, f));
    holder.rotation.y = Math.sin(t * 0.35) * spread + px * 0.5 + drag;
    R.render(scene, cam);
  })();
}
