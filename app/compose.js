// 2D compositor: background, arcs, header text, logo, handle pill, engagement pill, ring layer and snow.
const Comp = (() => {
  // every canvas size: design units, the short label, what people call it, and the group it sits in
  const SIZES = {
    '1x1': { W: 1080, H: 1080, label: '1:1', name: 'Square', cat: 'social' },
    '4x5': { W: 1080, H: 1350, label: '4:5', name: 'Feed post', cat: 'social' },
    '3x4': { W: 1080, H: 1440, label: '3:4', name: 'Tall post', cat: 'social' },
    '9x16': { W: 1080, H: 1920, label: '9:16', name: 'Story, Reel', cat: 'social' },
    '2x3': { W: 1080, H: 1620, label: '2:3', name: 'Pinterest', cat: 'social' },
    '4x3': { W: 1440, H: 1080, label: '4:3', name: 'Slide', cat: 'wide' },
    '16x9': { W: 1920, H: 1080, label: '16:9', name: 'YouTube', cat: 'wide' },
    '3x2': { W: 1620, H: 1080, label: '3:2', name: 'Photo', cat: 'wide' },
    '5x4': { W: 1350, H: 1080, label: '5:4', name: 'Wide post', cat: 'wide' },
    '191x100': { W: 1910, H: 1000, label: '1.91:1', name: 'Link advert', cat: 'wide' },
    '2x1': { W: 1920, H: 960, label: '2:1', name: 'X post', cat: 'wide' },
    '21x9': { W: 1920, H: 822, label: '21:9', name: 'Cinema', cat: 'wide' },
    '3x1': { W: 1920, H: 640, label: '3:1', name: 'Banner', cat: 'wide' },
    a4: { W: 1080, H: 1528, label: 'A4', name: 'Upright', cat: 'print' },
    a4l: { W: 1528, H: 1080, label: 'A4', name: 'Sideways', cat: 'print' },
    '5x7': { W: 1080, H: 1512, label: '5:7', name: 'Invitation', cat: 'print' },
    '1x2': { W: 1080, H: 2160, label: '1:2', name: 'Roll-up', cat: 'print' },
    '9x195': { W: 1080, H: 2340, label: '9:19.5', name: 'Phone', cat: 'print' },
  };
  // a size typed in by hand is kept as "c1200x628"; the design is laid out as large as the ready-made sizes
  const own = {};
  function custom(k) {
    if (own[k]) return own[k]; const m = /^c(\d{2,4})x(\d{2,4})$/.exec(k); if (!m) return; const w = +m[1], h = +m[2]; if (w < 64 || h < 64 || w > 4096 || h > 4096) return;
    const z = Math.min(1080 / Math.min(w, h), (w > h ? 1920 : 2400) / Math.max(w, h)); return own[k] = { W: w * z, H: h * z, out: [w, h], label: 'Custom', name: `${w} × ${h}`, cat: 'own' };
  }
  const FMT = new Proxy(SIZES, { get: (t, k) => t[k] || (typeof k === 'string' ? custom(k) : undefined) });
  // the real pixels of a video: twice the size for 4K, held to what video encoders accept, always even
  function out(fmt, res = 1) {
    const F = FMT[fmt], [w, h] = F.out || [F.W, F.H]; if (res <= 1) return [w, h]; if (Math.max(w, h) * res <= 4096) return [w * res, h * res];
    let best = [w, h], miss = 9; for (let a = Math.floor(Math.min(4096 / Math.max(w, h), res) * w / 2) * 2; a > w; a -= 2) { const b = Math.round(a * h / w / 2) * 2, e = Math.abs(b - a * h / w); if (e < miss - 1e-6) { best = [a, b]; miss = e; } if (e < 1e-6) break; } return best;
  }
  const SHEET = { '4x5': 1125, '3x4': 1200, '1x1': 900 };

  // default placement of every layer for each canvas size (design units)
  const unit = F => Math.min(1, F.W / 1080, F.H / 1080);
  // the sizes without a hand-made layout borrow from the ones either side of them
  function auto(F) {
    const W = F.W, H = F.H, cx = W / 2, z = unit(F), a = W / H, mix = (T, v) => { let i = 0; while (i < T.length - 2 && v > T[i + 1][0]) i++; const A = T[i], B = T[i + 1], u = Math.min(1, Math.max(0, (v - A[0]) / (B[0] - A[0]))); return A.map((q, j) => q + (B[j] - q) * u); };
    if (a <= 1) { const [, hy, hs, py, ry, rs] = mix([[1080, 120, 78, 410, 786, 0.76], [1350, 200, 98, 544, 990, 1], [1440, 210, 98, 554, 1052, 1.06], [1920, 350, 98, 694, 1265, 1.3], [2400, 500, 98, 844, 1560, 1.4]], H / W * 1080), k = W / 1080; return { head: [cx, hy * k, hs * k, 'center'], pill: [cx, py * k], ring: [cx, ry * k, rs * k] }; }
    if (a < 1.42) { const [, hy, hs, py, ry, rs] = mix([[1, 120, 78, 410, 786, 0.76], [1.3333, 84, 84, 392, 772, 0.86], [1.5, 84, 84, 392, 772, 0.86]], a); return { head: [cx, hy * z, hs * z, 'center'], pill: [cx, py * z], ring: [cx, ry * z, rs * z] }; }
    const q = Math.min(1, Math.max(0, (a - 1.42) / 0.358)), wide = a < 1.778 ? 0.7 + 0.3 * q : Math.min(1.25, a / 1.778), hx = (76 + 34 * q) * z, hy = (300 + 60 * (1 - q)) * z;
    return { head: [hx, hy, 92 * z * wide, 'left'], pill: [hx + 101 * z, hy + 376 * z * wide], ring: [a < 1.778 ? W * (0.71 - 0.033 * q) : W * Math.min(0.72, 0.677 + (a - 1.778) * 0.03), 566 * z, (0.7 + 0.16 * q) * z] };
  }
  function layout(fmt) {
    const F = FMT[fmt] || FMT['4x5'], W = F.W, cx = W / 2;
    const L = {
      '1x1': { head: [cx, 120, 78, 'center'], pill: [cx, 410], ring: [cx, 786, 0.76] },
      '4x5': { head: [cx, 200, 98, 'center'], pill: [cx, 544], ring: [cx, 990, 1] },
      '3x4': { head: [cx, 210, 98, 'center'], pill: [cx, 554], ring: [cx, 1052, 1.06] },
      '9x16': { head: [cx, 350, 98, 'center'], pill: [cx, 694], ring: [cx, 1265, 1.3] },
      '4x3': { head: [cx, 84, 84, 'center'], pill: [cx, 392], ring: [cx, 772, 0.86] },
      '16x9': { head: [110, 300, 92, 'left'], pill: [211, 676], ring: [1300, 566, 0.86] },
    }[fmt] || auto(F);
    const z = unit(F), top = F.H / F.W > 1.7 ? 205 : F.W >= F.H ? 88 * z : 115;
    return {
      head: { x: L.head[0], y: L.head[1], size: L.head[2], align: L.head[3] },
      logo: { x: 190 * z, y: top },
      handle: { x: W - 204 * z, y: top - 2 },
      pill: { x: L.pill[0], y: L.pill[1] },
      ring: { x: L.ring[0], y: L.ring[1], s: L.ring[2] },
    };
  }

  const ICONS = {
    bookmark: 'M6.5 3h11a1 1 0 0 1 1 1v17l-6.5-4.2L5.5 21V4a1 1 0 0 1 1-1z',
    heart: 'M12 20.5s-7.4-4.6-9.4-9.2C1.2 8 3.3 4.5 6.8 4.5c2.1 0 3.6 1.2 5.2 3.1 1.6-1.9 3.1-3.1 5.2-3.1 3.5 0 5.6 3.5 4.2 6.8-2 4.6-9.4 9.2-9.4 9.2z',
    chat: 'M12 3.5c5 0 9 3.4 9 7.6s-4 7.6-9 7.6c-1 0-2-.1-2.9-.4L4 20.5l1.4-4.1C3.9 15 3 13.1 3 11.1 3 6.9 7 3.5 12 3.5z',
    send: 'M2.5 11.2 21 3.3c.5-.2 1 .3.8.8l-7.9 18.5c-.2.5-1 .5-1.1-.1l-1.9-7.6-7.6-1.9c-.6-.1-.6-.9-.1-1.1z',
  };
  const iconPaths = {};
  const icon = k => iconPaths[k] || (iconPaths[k] = new Path2D(ICONS[k]));

  // seeded random
  function rng(seed) {
    return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  const sprites = {};
  function flakeSprite(color) {
    const key = 'f' + color; if (sprites[key]) return sprites[key];
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.translate(64, 64); x.strokeStyle = color; x.lineCap = 'round'; x.lineJoin = 'round';
    for (let a = 0; a < 6; a++) {
      x.save(); x.rotate(a * Math.PI / 3);
      x.lineWidth = 7; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -56); x.stroke();
      x.lineWidth = 5.5;
      for (const [d, l] of [[-22, 16], [-38, 13]]) { x.beginPath(); x.moveTo(-l, d - l * 0.8); x.lineTo(0, d); x.lineTo(l, d - l * 0.8); x.stroke(); }
      x.restore();
    }
    x.lineWidth = 5; x.beginPath();
    for (let a = 0; a <= 6; a++) { const r = 11, q = a * Math.PI / 3 + Math.PI / 6; a ? x.lineTo(r * Math.cos(q), r * Math.sin(q)) : x.moveTo(r * Math.cos(q), r * Math.sin(q)); }
    x.stroke();
    return sprites[key] = c;
  }
  function dotSprite(color) {
    const key = 'd' + color; if (sprites[key]) return sprites[key];
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, color); g.addColorStop(0.55, color); g.addColorStop(1, color + '00');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return sprites[key] = c;
  }

  let snowCache = null;
  function snowField(n, D, W, H, crystals, sp = 1) {
    const key = [n, D.toFixed(3), W, H, crystals, sp].join();
    if (snowCache && snowCache.key === key) return snowCache.p;
    const r = rng(1234), p = [];
    const span = H + 140;
    for (let k = 0; k < n; k++) {
      const big = crystals && r() < 0.22;
      const v = big ? 30 + r() * 30 : 35 + r() * 55;
      p.push({
        big, x0: r() * W, y0: r(),
        n: Math.max(1, Math.round(D * v * sp / span)),
        size: big ? 26 + r() * 34 : 4 + r() * 8,
        a: big ? 0.55 + r() * 0.35 : 0.35 + r() * 0.5,
        A: 10 + r() * 26, m: Math.max(1, Math.round(D / (4 + r() * 5))), ph: r() * 6.283,
        rot0: r() * 6.283, turns: Math.round((r() - 0.5) * D * 0.08),
      });
    }
    snowCache = { key, p };
    return p;
  }

  function lineGradient(ctx, x0, x1, c1, c2) {
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, c1); g.addColorStop(0.62, c2); g.addColorStop(1, c2);
    return g;
  }
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const backOut = x => { const c = 1.6; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
  const hasFilter = (() => { try { const c = document.createElement('canvas').getContext('2d'); c.filter = 'blur(2px)'; return c.filter === 'blur(2px)'; } catch (e) { return false; } })();

  // a soft shadow in the pill's own colour, a shade darker
  function glowOf(a, b, al) { const h = c => { const n = parseInt(String(c).slice(1), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }, A = h(a), B = h(b); return `rgba(${A.map((v, i) => Math.round((v * 0.7 + B[i] * 0.3) * 0.72)).join(',')},${al.toFixed(3)})`; }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }

  // apply a layer transform around a pivot (design units)
  function xf(ctx, tf, px, py) {
    ctx.globalAlpha *= Math.max(0, Math.min(1, tf.o));
    ctx.translate(px, py);
    if (tf.r) ctx.rotate(tf.r * Math.PI / 180);
    if (tf.s !== 1) ctx.scale(tf.s, tf.s);
    ctx.translate(-px, -py);
  }
  const sbox = (b, tf, px, py) => ({ x: px + (b.x - px) * tf.s, y: py + (b.y - py) * tf.s, w: b.w * tf.s, h: b.h * tf.s });

  function starPath(ctx, w, h, n = 5) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 ? 0.45 : 1, a = -Math.PI / 2 + i * Math.PI / n;
      const x = Math.cos(a) * r * w / 2, y = Math.sin(a) * r * h / 2;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath();
  }
  function shapeFill(ctx, l, w, h) {
    const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    g.addColorStop(0, l.c1); g.addColorStop(1, l.c2 || l.c1);
    return g;
  }
  // hand-drawn shapes as lines that can be drawn on bit by bit (points from -0.5 to 0.5)
  const arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), LINES = {
    line: () => [[[-0.5, 0], [0.5, 0]]],
    under: () => [arc(40, u => [-0.5 + u, -0.22 + 0.5 * u * (1 - u) - 0.1 * u]), arc(40, u => [0.46 - 0.86 * u, 0.16 + 0.22 * Math.sin(u * 3.1)])],
    loop: () => [arc(90, u => { const a = -2.3 + u * 7.1, k = 1 - 0.07 * u; return [Math.cos(a) * 0.49 * k, Math.sin(a) * 0.49 * (1.04 - 0.1 * u)]; })],
    arrow: () => [arc(40, u => [-0.48 + 0.9 * u, 0.34 - 0.62 * Math.sin(u * 1.75) * (0.55 + 0.45 * u)]), [[0.18, -0.45], [0.45, -0.24], [0.3, 0.14]]],
    rays: () => arc(8, u => u).slice(0, 8).map(u => { const a = u * 6.2832; return [[Math.cos(a) * 0.27, Math.sin(a) * 0.27], [Math.cos(a) * 0.48, Math.sin(a) * 0.48]]; }),
    brackets: () => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [[x * 0.5, y * 0.32], [x * 0.5, y * 0.5], [x * 0.36, y * 0.5]]),
    tick: () => [[[-0.48, 0.02], [-0.14, 0.42], [0.48, -0.42]]], cross: () => [[[-0.45, -0.45], [0.45, 0.45]], [[0.45, -0.45], [-0.45, 0.45]]],
  };
  function lines(ctx, kind, w, h, p) { // every stroke in order; rays and corners all at once
    const P = LINES[kind]().map(q => q.map(([x, y]) => [x * w, y * h])), together = kind === 'rays' || kind === 'brackets', len = P.map(q => q.slice(1).reduce((s, v, i) => s + Math.hypot(v[0] - q[i][0], v[1] - q[i][1]), 0)), all = len.reduce((a, b) => a + b, 0); let left = all * p; ctx.lineJoin = 'round';
    P.forEach((q, i) => { let m = together ? len[i] * p : Math.min(left, len[i]); left -= len[i]; if (m <= 0) return; ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let j = 1; j < q.length && m > 0; j++) { const [x0, y0] = q[j - 1], [x1, y1] = q[j], d = Math.hypot(x1 - x0, y1 - y0) || 1, k = Math.min(1, m / d); ctx.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); m -= d; } ctx.stroke(); });
  }
  const FILLS = {
    burst: (c, w, h) => { const n = 18; for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * 6.2832, k = i % 2 ? 0.86 : 1; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k * w / 2, Math.sin(a) * k * h / 2); } },
    heart: (c, w, h) => { c.moveTo(0, h * 0.5); c.bezierCurveTo(-w * 0.72, h * 0.06, -w * 0.52, -h * 0.62, 0, -h * 0.24); c.bezierCurveTo(w * 0.52, -h * 0.62, w * 0.72, h * 0.06, 0, h * 0.5); },
    bubble: (c, w, h) => { const r = Math.min(h * 0.36, w * 0.2), b = h * 0.34, L = -w / 2, T = -h / 2; c.moveTo(L + r, T); c.arcTo(w / 2, T, w / 2, b, r); c.arcTo(w / 2, b, L, b, r); c.lineTo(L + w * 0.3, b); c.quadraticCurveTo(L + w * 0.24, h * 0.44, L + w * 0.15, h / 2); c.quadraticCurveTo(L + w * 0.19, h * 0.42, L + w * 0.18, b); c.arcTo(L, b, L, T, r); c.arcTo(L, T, w / 2, T, r); },
  };
  const FXON = typeof Fx !== 'undefined', picOf = (l, img) => FXON && l.efx && l.efx.length ? Fx.picture(l, img) : img;
  // from when to when a layer is there, for effects that clear as it arrives or build as it leaves
  function spanOf(l, ks, D) { if (l.type === 'text' && l.anim) return [l.anim.in === 'none' ? 0 : l.anim.start, l.anim.out && l.anim.out !== 'none' ? l.anim.outAt + 0.6 : D]; if (!ks || !ks.length) return [0, D]; const m = l.mo, e = ks[ks.length - 1]; return [m && m.in && m.in.t0 !== undefined ? m.in.t0 : ks[0].t, e.o < 0.05 || e.fo ? e.t : m && m.out && m.out.t0 !== undefined ? m.out.t0 + (m.out.dur || 0.5) : D]; }
  const ghost = (() => { let c = null; return () => { if (!c) { c = document.createElement('canvas'); c.width = c.height = 2; } const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); return x; }; })();
  // a layer that carries effects: drawn on its own first
  function withFx(ctx, l, tf, t, k, as, D, F, at, ks) {
    const plain = l.blend && l.blend !== 'normal' ? { ...l, blend: 'normal' } : l, E = Fx.canvasFx(l); let move = null;
    if (E.some(e => (e.k === 'motion' && e.follow) || e.k === 'echo') && at) { // how far it travels while a shutter would be open
      const h = 1 / 60, g = q => { const f = at(Math.max(0, q)), b = l.mo ? drawUser(ghost(), plain, f, Math.max(0, q), 0.001, as, D, F, at, ks) : null; return b ? { x: b.x + b.w / 2, y: b.y + b.h / 2, s: b.w || 1 } : f; }, a = g(t - h), b = g(t + h); move = { x: b.x - a.x, y: b.y - a.y, z: a.s ? b.s / a.s - 1 : 0 }; }
    const im = l.type === 'image' && as.assets && as.assets[l.asset], w = l.w || 0, h = im ? w * im.height / im.width : l.h || w;
    // once a picture has landed, and until it leaves, its box says where it is: the effects need no more of the page than that
    const m = l.mo, calm = l.type === 'image' && im && !(l.reveal && l.reveal.type !== 'none') && (!m || (!m.cam && !m.lights && !(m.in && t < m.in.t0 + Math.max(2.4, (m.in.dur || 0.6) * 2.4)) && !(m.out && t > (m.out.t0 === undefined ? 0 : m.out.t0) - 0.05)));
    const near = !calm ? null : () => { let b = m && ks && ks.length ? drawUser(ghost(), plain, tf, t, 0.001, as, D, F, at, ks) : { x: tf.x - w * tf.s / 2, y: tf.y - h * tf.s / 2, w: w * tf.s, h: h * tf.s }; if (b && tf.r) { const q = Math.hypot(b.w, b.h) / 2, cx = b.x + b.w / 2, cy = b.y + b.h / 2; b = { x: cx - q, y: cy - q, w: q * 2, h: q * 2 }; } return b; };
    return Fx.layer(ctx, l, x => drawUser(x, plain, tf, t, k, as, D, F, at, ks), { k, F, t, near, img: im || null, span: spanOf(l, ks, D), move, turn: !!tf.r, box: { x: -w / 2, y: -h / 2, w, h }, local: x => { x.translate(tf.x, tf.y); if (tf.r) x.rotate(tf.r * Math.PI / 180); x.scale(tf.s, tf.s); } });
  }
  // user layers: text, image or shape, drawn around their centre (tf.x, tf.y)
  function drawUser(ctx, l, tf, t, k, as, D, F, at, ks) {
    if (l.mo && ks && ks.length && l.type === 'image' && as.assets && as.assets[l.asset] && typeof Motion !== 'undefined') {
      const img = picOf(l, as.assets[l.asset]), w = l.w, h = l.w * img.height / img.width; ctx.save();
      if (l.blend && l.blend !== 'normal') ctx.globalCompositeOperation = l.blend;
      const q = Motion.draw(ctx, l, img, t, D, F, k, at || (() => tf), ks); ctx.restore();
      if (q.a) { const a = q.r * Math.PI / 180, C = Math.cos(a) * q.s, N = Math.sin(a) * q.s, A = q.a, ex = (Math.abs(A[0] * C + A[2] * N) * w + Math.abs(A[2] * C - A[0] * N) * h) / 2, ey = (Math.abs(A[1] * C + A[3] * N) * w + Math.abs(A[3] * C - A[1] * N) * h) / 2; return { x: q.x - ex, y: q.y - ey, w: ex * 2, h: ey * 2 }; } // seen through the camera: as big as it looks
      return sbox({ x: q.x - w / 2, y: q.y - h / 2, w, h }, q, q.x, q.y);
    }
    ctx.save();
    xf(ctx, tf, tf.x, tf.y);
    ctx.translate(tf.x, tf.y);
    if (l.blend && l.blend !== 'normal') ctx.globalCompositeOperation = l.blend;
    let b = null;
    if (l.type === 'text') {
      b = TextFX.draw(ctx, l, t, k * tf.s, D);
    } else if (l.type === 'image') {
      const img = as.assets && as.assets[l.asset] && picOf(l, as.assets[l.asset]);
      const w = l.w, h = img ? l.w * img.height / img.width : l.w;
      const rv = l.reveal;
      if (rv && rv.type && rv.type !== 'none') {
        const u = Math.min(1, Math.max(0, (t - rv.t0) / Math.max(0.01, rv.dur))), p = 1 - Math.pow(1 - u, 3);
        if (p <= 0) { ctx.restore(); return sbox({ x: tf.x - w / 2, y: tf.y - h / 2, w, h }, tf, tf.x, tf.y); }
        if (p < 1) {
          ctx.beginPath();
          if (rv.type === 'wipeR') ctx.rect(-w / 2, -h / 2, w * p, h);
          else if (rv.type === 'wipeU') ctx.rect(-w / 2, h / 2 - h * p, w, h * p);
          else if (rv.type === 'wipeD') ctx.rect(-w / 2, -h / 2, w, h * p);
          else if (rv.type === 'circle') ctx.arc(0, 0, Math.hypot(w, h) / 2 * p, 0, 6.2832);
          else if (rv.type === 'split') ctx.rect(-w / 2 * p, -h / 2, w * p, h);
          ctx.clip();
        }
      }
      if (img) ctx.drawImage(img, -w / 2, -h / 2, w, h);
      else { ctx.setLineDash([12, 10]); ctx.strokeStyle = 'rgba(128,128,128,.6)'; ctx.lineWidth = 3; ctx.strokeRect(-w / 2, -h / 2, w, h); }
      b = { x: -w / 2, y: -h / 2, w, h };
    } else if (l.type === 'shape') {
      const w = l.w, h = l.h, sh = l.shape;
      if (hasFilter && l.blur > 0) ctx.filter = `blur(${(l.blur * k * tf.s).toFixed(1)}px)`;
      ctx.fillStyle = shapeFill(ctx, l, w, h); ctx.strokeStyle = l.c1; ctx.lineWidth = Math.max(1, l.stroke); ctx.lineCap = 'round';
      if (sh === 'rect') { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(l.radius, w / 2, h / 2)) : ctx.rect(-w / 2, -h / 2, w, h); l.stroke > 0 ? ctx.stroke() : ctx.fill(); }
      else if (sh === 'circle') { ctx.beginPath(); ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, 6.2832); l.stroke > 0 ? ctx.stroke() : ctx.fill(); }
      else if (sh === 'star') { starPath(ctx, w, h); l.stroke > 0 ? ctx.stroke() : ctx.fill(); }
      else if (sh === 'glow') {
        ctx.save(); ctx.scale(1, h / w);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w / 2);
        g.addColorStop(0, l.c1); g.addColorStop(0.45, (l.c2 || l.c1) + '88'); g.addColorStop(1, (l.c2 || l.c1) + '00');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, w / 2, 0, 6.2832); ctx.fill(); ctx.restore();
      } else if (sh === 'blob') {
        ctx.beginPath();
        for (let i = 0; i <= 64; i++) {
          const a = i / 64 * 6.2832, r = 1 + 0.09 * Math.sin(3 * a + t * 1.3) + 0.06 * Math.sin(5 * a - t * 0.9) + 0.04 * Math.sin(2 * a + t * 0.6);
          const x = Math.cos(a) * r * w / 2, y = Math.sin(a) * r * h / 2;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.closePath(); ctx.fill();
      } else if (LINES[sh]) { const d = l.draw, p = d ? Math.min(1, Math.max(0, (t - d.t0) / Math.max(0.01, d.dur))) : 1; ctx.lineWidth = Math.max(1, l.stroke || 6); if (p > 0) lines(ctx, sh, w, h, 1 - Math.pow(1 - p, 3)); }
      else if (FILLS[sh]) { ctx.beginPath(); FILLS[sh](ctx, w, h); ctx.closePath(); ctx.lineJoin = 'round'; l.stroke > 0 ? ctx.stroke() : ctx.fill(); }
      else if (sh === 'streak') {
        const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
        g.addColorStop(0, l.c1 + '00'); g.addColorStop(0.5, l.c1); g.addColorStop(1, l.c1 + '00');
        ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
      } else if (sh === 'grid') {
        const cell = Math.max(10, l.radius || 60); ctx.lineWidth = Math.max(1, l.stroke || 1.5); ctx.beginPath();
        const d = l.draw, nx = Math.max(1, Math.ceil(w / cell)), ny = Math.max(1, Math.ceil(h / cell)), go = i => { if (!d) return 1; const u = Math.min(1, Math.max(0, ((t - d.t0) / Math.max(0.01, d.dur) - i * 0.45) / 0.55)); return 1 - Math.pow(1 - u, 3); };
        for (let x = -w / 2, i = 0; x <= w / 2 + 0.1; x += cell, i++) { const p = go(i / nx); if (p > 0) { ctx.moveTo(x, -h / 2); ctx.lineTo(x, -h / 2 + h * p); } }
        for (let y = -h / 2, i = 0; y <= h / 2 + 0.1; y += cell, i++) { const p = go(i / ny); if (p > 0) { ctx.moveTo(-w / 2, y); ctx.lineTo(-w / 2 + w * p, y); } }
        ctx.stroke();
      }
      b = { x: -w / 2, y: -h / 2, w, h };
    }
    ctx.restore();
    return b ? sbox({ x: tf.x + b.x, y: tf.y + b.y, w: b.w, h: b.h }, tf, tf.x, tf.y) : null;
  }

  // st: settings, as: assets {logo, avatar, ring(canvas)}, t: video time, D: loop length,
  // opt: {bg, ring, text, snow, ui, sel}, T: per-layer transform {x,y,s,r,o} at time t
  function snow(ctx, q, t, D, W, H) { // q: amount, colour, crystals, speed, size and wind; every flake is back where it began when the video loops
    const ps = snowField(Math.round(q.amount * Math.sqrt(W * H / (1080 * 1350))), D, W, H, q.crystals, q.speed || 1), fl = flakeSprite(q.color), dt = dotSprite(q.color), span = H + 140, wide = W + 140, z = q.size || 1, wind = q.wind || 0; ctx.save();
    for (const p of ps) {
      const y = ((p.y0 + p.n * t / D) % 1) * span - 70, drift = wind ? Math.round(p.n * wind * H / W) || Math.sign(wind) : 0; let x = p.x0 + p.A * Math.sin(6.2832 * p.m * t / D + p.ph); if (drift) x = (((x + 70 + drift * wide * t / D) % wide) + wide) % wide - 70; const s = p.size * z;
      ctx.globalAlpha = p.a; if (p.big) { ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot0 + 6.2832 * p.turns * t / D); ctx.drawImage(fl, -s / 2, -s / 2, s, s); ctx.restore(); } else ctx.drawImage(dt, x - s / 2, y - s / 2, s, s);
    }
    ctx.restore();
  }
  function draw(ctx, st, as, t, D, opt, T) {
    const F = FMT[st.fmt], W = ctx.canvas.width, k = W / F.W;
    const boxes = {};
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    const intro = st.head.intro ? t : 99;

    if (opt.bg && st.bgx && typeof BG !== 'undefined') {
      try { BG.draw(ctx, st.bgx, t, D, F.W, F.H, st.bgx.type === 'image' ? as.bgImg : null); } catch (e) { console.warn(e); }
    } else if (opt.bg) {
      const g = ctx.createLinearGradient(0, 0, 0, F.H);
      g.addColorStop(0, st.bg.top); g.addColorStop(0.55, st.bg.mid); g.addColorStop(1, st.bg.bottom);
      ctx.fillStyle = g; ctx.fillRect(0, 0, F.W, F.H);
    }
    if (opt.bg && st.arcs.on) {
      ctx.save(); ctx.strokeStyle = st.arcs.color; ctx.lineWidth = st.arcs.width; ctx.globalAlpha = 0.9;
      const hy = st.head.y, ry = st.ring.y;
      ctx.beginPath(); ctx.moveTo(-40, hy + 158); ctx.quadraticCurveTo(F.W / 2, hy + 567, F.W + 40, hy + 136); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-40, ry + 119); ctx.quadraticCurveTo(F.W / 2, ry - 292, F.W + 40, ry + 140); ctx.stroke();
      ctx.restore();
    }
    const fadeIn = clamp01(intro / 0.5);
    const parts = {
      ring: () => {
    const R = T.ring, rs = st.ring.s * R.s;
    if (opt.ring && as.ring) {
      ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, R.o));
      if (R.r) { ctx.translate(R.x, R.y); ctx.rotate(R.r * Math.PI / 180); ctx.translate(-R.x, -R.y); }
      if (as.ring) ctx.drawImage(as.ring, 0, 0, F.W, F.H);
      ctx.restore();
    }
    if (st.ring.on !== false) boxes.ring = { x: R.x - 330 * rs, y: R.y - 400 * rs, w: 660 * rs, h: 740 * rs };

      },
      head: () => {
    if (opt.text && st.head.on) {
      const h = st.head, tf = T.head, lines = h.lines.filter(l => l.text.trim());
      ctx.save();
      ctx.font = `${h.weight} ${h.size}px "${h.font}", "Plus Jakarta Sans", system-ui, sans-serif`;
      if ('letterSpacing' in ctx) ctx.letterSpacing = (h.track * h.size).toFixed(2) + 'px';
      ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      const ws = lines.map(l => ctx.measureText(l.text).width), maxW = Math.max(0, ...ws);
      const hh = h.size * (0.95 + Math.max(0, lines.length - 1) * h.lh);
      const px = h.align === 'left' ? tf.x + maxW / 2 : h.align === 'right' ? tf.x - maxW / 2 : tf.x, py = tf.y + hh / 2;
      xf(ctx, tf, px, py);
      const a0 = ctx.globalAlpha;
      let minX = 1e9, maxX = -1e9;
      lines.forEach((l, i) => {
        const w = ws[i];
        const x0 = h.align === 'left' ? tf.x : h.align === 'right' ? tf.x - w : tf.x - w / 2;
        minX = Math.min(minX, x0); maxX = Math.max(maxX, x0 + w);
        const by = tf.y + h.size * 0.80 + i * h.size * h.lh;
        const p = Ring.eio(clamp01((intro - 0.10 - 0.22 * i) / 0.75));
        if (p <= 0) return;
        ctx.globalAlpha = a0 * p;
        if (hasFilter) ctx.filter = p < 1 ? `blur(${((1 - p) * 16 * k * tf.s).toFixed(2)}px)` : 'none';
        ctx.fillStyle = lineGradient(ctx, x0, x0 + w, l.c1, l.c2);
        ctx.fillText(l.text, x0, by + (1 - p) * 30);
      });
      ctx.restore();
      if (lines.length) boxes.head = sbox({ x: minX - 10, y: tf.y - 6, w: maxX - minX + 20, h: hh + 12 }, tf, px, py);
    }

      },
      pill: () => {
    if (opt.text && st.pill.on) {
      const p = st.pill, tf = T.pill, s = p.s, w = 202 * s, hgt = 64 * s;
      const n = st.head.on ? st.head.lines.filter(l => l.text.trim()).length : 0;
      const q = clamp01((intro - 0.25 - 0.22 * n) / 0.55);
      if (q > 0) {
        ctx.save();
        xf(ctx, tf, tf.x, tf.y);
        ctx.translate(tf.x, tf.y); const sc = 0.55 + 0.45 * backOut(q); ctx.scale(sc, sc); ctx.globalAlpha *= Math.min(1, q * 1.6);
        const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
        g.addColorStop(0, p.c1); g.addColorStop(0.42, p.c1); g.addColorStop(1, p.c2);
        ctx.shadowColor = glowOf(p.c1, p.c2, (p.sh ?? 0.5) * 0.44); ctx.shadowBlur = 18 * s * k * tf.s; ctx.shadowOffsetY = 6 * s * k * tf.s;
        rr(ctx, -w / 2, -hgt / 2, w, hgt, hgt / 2); ctx.fillStyle = g; ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.fillStyle = '#fff';
        const ic = ['bookmark', 'heart', 'chat', 'send'], sz = 26 * s, gap = 34 * s;
        ic.forEach((name, i) => {
          ctx.save(); ctx.translate(-gap * 1.5 + i * gap - sz / 2 - 10 * s, -sz / 2); ctx.scale(sz / 24, sz / 24);
          ctx.fill(icon(name)); ctx.restore();
        });
        ctx.restore();
      }
      boxes.pill = sbox({ x: tf.x - w / 2, y: tf.y - hgt / 2, w, h: hgt }, tf, tf.x, tf.y);
    }

      },
      logo: () => {
    if (opt.text && st.logo.on && as.logo) {
      const L = st.logo, tf = T.logo, img = as.logo, h = L.h, w = h * img.width / img.height;
      const lk = typeof Anim !== 'undefined' ? Anim.keys(st, 'logo') : [];
      if (L.mo && lk.length) { ctx.save(); if (!L.mo.in) ctx.globalAlpha *= fadeIn; Motion.draw(ctx, { type: 'image', w, mo: L.mo }, img, t, D, F, k, q => Anim.at(st, 'logo', q), lk); ctx.restore(); }
      else { ctx.save(); xf(ctx, tf, tf.x, tf.y); if (!(lk.length && lk[0].t < 1 && lk[0].o < 0.05)) ctx.globalAlpha *= fadeIn; ctx.drawImage(img, tf.x - w / 2, tf.y - h / 2, w, h); ctx.restore(); }
      boxes.logo = sbox({ x: tf.x - w / 2, y: tf.y - h / 2, w, h }, tf, tf.x, tf.y);
    }

      },
      handle: () => {
    if (opt.text && st.handle.on) {
      const H = st.handle, tf = T.handle, s = H.s, hgt = 58 * s, d = 44 * s;
      ctx.save();
      ctx.font = `600 ${21 * s}px "Plus Jakarta Sans", system-ui, sans-serif`;
      const tw = ctx.measureText(H.name).width;
      const w = 7 * s + d + 12 * s + tw + 24 * s, x = tf.x - w / 2, y = tf.y - hgt / 2;
      xf(ctx, tf, tf.x, tf.y); ctx.globalAlpha *= fadeIn;
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, '#26241f'); g.addColorStop(0.55, '#3b3834'); g.addColorStop(1, '#8c8784');
      rr(ctx, x, y, w, hgt, hgt / 2); ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = 1.6 * s; ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.stroke();
      const ax = x + 7 * s + d / 2, ay = tf.y;
      ctx.save(); ctx.beginPath(); ctx.arc(ax, ay, d / 2, 0, 6.2832); ctx.clip();
      if (as.avatar) {
        const a = as.avatar, sc = Math.max(d / a.width, d / a.height);
        ctx.drawImage(a, ax - a.width * sc / 2, ay - a.height * sc / 2, a.width * sc, a.height * sc);
      } else {
        ctx.fillStyle = '#5b5752'; ctx.fillRect(ax - d / 2, ay - d / 2, d, d);
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText((H.name.trim()[0] || '@').toUpperCase(), ax, ay + 1);
      }
      ctx.restore();
      ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillText(H.name, x + 7 * s + d + 12 * s, tf.y + 1 * s);
      ctx.restore();
      boxes.handle = sbox({ x, y, w, h: hgt }, tf, tf.x, tf.y);
    }

      },
    };
    for (const id of (st.order || ['ring', 'head', 'pill', 'logo', 'handle'])) {
      if (parts[id]) { parts[id](); continue; }
      const l = (st.layers || []).find(q => q.id === id);
      if (!l || !opt.text || l.on === false || !T[id]) continue;
      const A = typeof Anim !== 'undefined', at = A ? q => Anim.at(st, id, q) : null, ks = A ? Anim.keys(st, id) : null;
      if (l.type === 'effect') { if (FXON && T[id].o > 0) Fx.under(ctx, l, { k, F, t, o: T[id].o, span: spanOf(l, ks, D) }); continue; }
      const b = FXON && l.efx && l.efx.length && Fx.canvasFx(l).length ? withFx(ctx, l, T[id], t, k, as, D, F, at, ks) : drawUser(ctx, l, T[id], t, k, as, D, F, at, ks); if (b) boxes[id] = b;
    }

    if (opt.bg && st.bgx && st.bgx.overFront) { try { BG.over(ctx, st.bgx, t, D, F.W, F.H); } catch (e) { console.warn(e); } }
    if (opt.snow && st.snow.on && st.snow.amount > 0) snow(ctx, st.snow, t, D, F.W, F.H);

    if (opt.ui) {
      const col = opt.selColor || '#C8F135', u = 1 / Math.max(k, 0.25);
      if (st.safe) {
        ctx.save(); ctx.globalAlpha = 1;
        if (F.H / F.W > 1.7) { ctx.fillStyle = 'rgba(255,40,90,.12)'; ctx.fillRect(0, 0, F.W, 210); ctx.fillRect(0, F.H - 440, F.W, 440); ctx.fillRect(F.W - 150, 210, 150, F.H - 650); }
        ctx.setLineDash([10 * u, 8 * u]); ctx.lineWidth = 1.5 * u; ctx.strokeStyle = 'rgba(255,255,255,.55)';
        const m = Math.min(F.W, F.H) * 0.06; ctx.strokeRect(m, m, F.W - 2 * m, F.H - 2 * m); ctx.restore();
      }
      if (opt.guides) {
        ctx.save(); ctx.globalAlpha = 1; ctx.strokeStyle = col; ctx.lineWidth = 1.5 * u; ctx.setLineDash([6 * u, 6 * u]);
        if (opt.guides.x) { ctx.beginPath(); ctx.moveTo(F.W / 2, 0); ctx.lineTo(F.W / 2, F.H); ctx.stroke(); }
        if (opt.guides.y) { ctx.beginPath(); ctx.moveTo(0, F.H / 2); ctx.lineTo(F.W, F.H / 2); ctx.stroke(); }
        ctx.restore();
      }
      if (opt.hov && opt.hov !== opt.sel && boxes[opt.hov]) {
        const b = boxes[opt.hov];
        ctx.save(); ctx.globalAlpha = 0.9; ctx.setLineDash([8 * u, 6 * u]); ctx.lineWidth = 1.5 * u; ctx.strokeStyle = col; ctx.strokeRect(b.x, b.y, b.w, b.h); ctx.restore();
      }
      if (opt.sel && boxes[opt.sel]) {
        const b = boxes[opt.sel], rx = b.x + b.w / 2, ry = b.y - 40 * u, wide = b.w > 90 * u, tall = b.h > 90 * u;
        const line = f => { ctx.strokeStyle = 'rgba(12,14,9,.38)'; ctx.lineWidth = 3.6 * u; f(); ctx.strokeStyle = col; ctx.lineWidth = 1.9 * u; f(); }, knob = f => { ctx.shadowColor = 'rgba(0,0,0,.42)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1; ctx.fillStyle = '#fff'; ctx.beginPath(); f(); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = 'rgba(12,14,9,.24)'; ctx.lineWidth = 0.9 * u; ctx.stroke(); };
        ctx.save(); ctx.globalAlpha = 1; line(() => ctx.strokeRect(b.x, b.y, b.w, b.h)); line(() => { ctx.beginPath(); ctx.moveTo(rx, b.y); ctx.lineTo(rx, ry + 9 * u); ctx.stroke(); });
        knob(() => ctx.arc(rx, ry, 9.5 * u, 0, 6.2832)); ctx.strokeStyle = '#171913'; ctx.lineWidth = 1.7 * u; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(rx, ry, 4.4 * u, -2.5, 1.7); ctx.stroke(); ctx.fillStyle = '#171913'; ctx.beginPath(); ctx.arc(rx - 0.6 * u, ry + 4.4 * u, 1.7 * u, 0, 6.2832); ctx.fill();
        const R = (x, y, w, h) => (ctx.roundRect ? ctx.roundRect(x - w / 2, y - h / 2, w, h, Math.min(w, h) / 2) : ctx.rect(x - w / 2, y - h / 2, w, h));
        for (const [x, y] of [[0.5, 0], [0.5, 1]]) if (wide) knob(() => R(b.x + b.w * x, b.y + b.h * y, 18 * u, 6.5 * u));
        for (const [x, y] of [[0, 0.5], [1, 0.5]]) if (tall) knob(() => R(b.x + b.w * x, b.y + b.h * y, 6.5 * u, 18 * u));
        for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) knob(() => ctx.arc(b.x + b.w * x, b.y + b.h * y, 6 * u, 0, 6.2832));
        ctx.restore();
      }
    }
    return boxes;
  }

  return { FMT, SIZES, out, unit, SHEET, layout, draw, one: drawUser, snow, hasFilter, span: (st, l, D) => spanOf(l, typeof Anim !== 'undefined' ? Anim.keys(st, l.id) : [], D) };
})();
