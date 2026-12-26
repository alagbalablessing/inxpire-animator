// Layer motion in the Kriative Motion language: springs with a little overshoot, everything on a beat grid,
// words that arrive one by one, soft wipes, card morphs, motion blur, a slow camera push and nothing ever fully still.
const Motion = (() => {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
  const eo = x => 1 - Math.pow(1 - clamp(x), 3), eio = x => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }, ss = x => { x = clamp(x); return x * x * (3 - 2 * x); }, ei = x => { x = clamp(x); return x * x * x; };
  // damped spring, 0 to 1: w is stiffness, z damping (0.5 = about 16 % overshoot, 0.8 = almost none)
  const spr = (t, w = 15, z = 0.5) => { if (t <= 0) return 0; const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t)); };
  const exo = x => { x = clamp(x); return x >= 1 ? 1 : 1 - Math.pow(2, -9.5 * x) * (1 - x * 0.35); }; // fast then a very long glide, never past the mark
  const bnc = x => { x = clamp(x); const n = 7.5625, d = 2.75; return x < 1 / d ? n * x * x : x < 2 / d ? n * (x -= 1.5 / d) * x + 0.75 + 0 : x < 2.5 / d ? n * (x -= 2.25 / d) * x + 0.9375 : n * (x -= 2.625 / d) * x + 0.984375; }; // drops, hits the floor, bounces
  const rnd = i => { const q = Math.sin(i * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q); };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const hasFilter = (() => { try { const c = mk(1, 1).getContext('2d'); c.filter = 'blur(2px)'; return c.filter === 'blur(2px)'; } catch (e) { return false; } })();

  /* ---------- lettering cut into words, straight from its pixels ---------- */
  const segs = new WeakMap();
  function words(img, hint) { // hint: {lines, text}
    const hit = segs.get(img); if (hit && !(hint && hint.words && !hit.sure)) return hit;
    const k = Math.min(1, 700 / img.width), W = Math.max(1, Math.round(img.width * k)), H = Math.max(1, Math.round(img.height * k)), c = mk(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, on = new Uint8Array(W * H), row = new Float32Array(H); for (let i = 0; i < W * H; i++) if (d[i * 4 + 3] > 40) { on[i] = 1; row[i / W | 0]++; }
    let B = [], s = -1; for (let y = 0; y <= H; y++) { const v = y < H && row[y] > 0; if (v && s < 0) s = y; if (!v && s >= 0) { B.push([s, y]); s = -1; } }
    const hs = B.map(b => b[1] - b[0]).sort((a, b) => a - b), big = hs[hs.length - 1] || H;
    for (let i = 0; i < B.length; i++) if (B[i][1] - B[i][0] < big * 0.28 && B.length > 1) { const up = i > 0 ? B[i][0] - B[i - 1][1] : 1e9, dn = i < B.length - 1 ? B[i + 1][0] - B[i][1] : 1e9; if (Math.min(up, dn) < big * 0.35) { if (up <= dn) { B[i - 1][1] = B[i][1]; } else B[i + 1][0] = B[i][0]; B.splice(i, 1); i--; } }
    // lines set so tight they touch: cut at the emptiest rows
    const want = hint && hint.lines || 0; if (want > B.length && B.length === 1) { const [a, b] = B[0], h = (b - a) / want; B = []; let p = a; for (let i = 1; i < want; i++) { let best = a + i * h, bv = 1e9; for (let y = Math.round(a + (i - 0.28) * h); y < a + (i + 0.28) * h; y++) if (row[y] < bv) { bv = row[y]; best = y; } B.push([p, best]); p = best; } B.push([p, b]); }
    const out = []; B.forEach(([a, b], li) => {
      const col = new Uint8Array(W); for (let y = a; y < b; y++) for (let i = 0; i < W; i++) if (on[y * W + i]) col[i] = 1;
      const run = []; let q = -1; for (let i = 0; i <= W; i++) { const v = i < W && col[i]; if (v && q < 0) q = i; if (!v && q >= 0) { run.push([q, i]); q = -1; } }
      const gaps = run.slice(1).map((r, i) => r[0] - run[i][1]), sorted = gaps.slice().sort((m, n) => m - n), hh = b - a, wc = hint && hint.words && hint.words.length === B.length ? hint.words[li] : 0; let th = hh * 0.2;
      if (wc > 0) th = wc > gaps.length + 1 ? 0 : wc === 1 ? 1e9 : sorted[sorted.length - (wc - 1)] - 0.5;
      else { let best = 1.45; for (let i = 1; i < sorted.length; i++) if (sorted[i] > hh * 0.09 && sorted[i] / Math.max(hh * 0.02, sorted[i - 1]) > best) { best = sorted[i] / Math.max(hh * 0.02, sorted[i - 1]); th = (sorted[i] + sorted[i - 1]) / 2; } }
      const cut = []; run.forEach(r => { const n = Math.max(1, Math.round((r[1] - r[0]) / (hh * 0.85))); for (let i = 1; i <= n; i++) cut.push((r[0] + (r[1] - r[0]) * i / n)); }); const g = []; run.forEach((r, i) => { if (i && gaps[i - 1] <= th) g[g.length - 1][1] = r[1]; else g.push(r.slice()); });
      const y0 = li ? (B[li - 1][1] + a) / 2 : 0, y1 = li < B.length - 1 ? (b + B[li + 1][0]) / 2 : H;
      g.forEach((r, i) => { const x0 = i ? (g[i - 1][1] + r[0]) / 2 : 0, x1 = i < g.length - 1 ? (r[1] + g[i + 1][0]) / 2 : W; out.push({ x: x0 / W, y: y0 / H, w: (x1 - x0) / W, h: (y1 - y0) / H, li, l: r[0] / W, r: r[1] / W, cx: (r[0] + r[1]) / 2 / W, cy: (a + b) / 2 / H, ih: (b - a) / H, ch: cut.filter(v => v > x0 - 0.01 && v <= x1 + 0.01).map((v, j, A) => (j === A.length - 1 ? x1 : v + 0.6) / W) }); });
    });
    const r = { list: out.length ? out : [{ x: 0, y: 0, w: 1, h: 1, l: 0, r: 1, li: 0, cx: 0.5, cy: 0.5, ih: 1, ch: [1] }], lines: B.length || 1, sure: !!(hint && hint.words) }; segs.set(img, r); return r;
  }

  const tones = new WeakMap();
  function tone(img) { // the colour a picture is known by: its strongest hue, or the average when it is grey
    if (tones.has(img)) return tones.get(img); const c = mk(48, 48), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 48, 48); const d = x.getImageData(0, 0, 48, 48).data, bin = Array.from({ length: 13 }, () => [0, 0, 0, 0]);
    for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; if (a < 0.3) continue; const R = d[i], G = d[i + 1], B = d[i + 2], M = Math.max(R, G, B), m = Math.min(R, G, B), C = M - m, add = (b, w) => { b[0] += R * w; b[1] += G * w; b[2] += B * w; b[3] += w; }; add(bin[12], a); if (C > 40) { const h = M === R ? ((G - B) / C + 6) % 6 : M === G ? (B - R) / C + 2 : (R - G) / C + 4; add(bin[Math.floor(h * 2) % 12], a * (C / 255) ** 2); } }
    const all = bin[12], top = bin.slice(0, 12).sort((p, q) => q[3] - p[3])[0], b = top[3] > all[3] * 0.06 ? top : all, o = b[3] ? `rgb(${b.slice(0, 3).map(v => Math.round(v / b[3])).join(',')})` : '#fff'; tones.set(img, o); return o;
  }
  const splits = new WeakMap();
  function split(img, flat) { // the red and cyan halves of a picture; flat: solid red and cyan copies, for lettering
    let S = splits.get(img); if (!S) splits.set(img, S = {}); const n = flat ? 'f' : 'c'; if (S[n]) return S[n];
    const k = Math.min(1, 900 / Math.max(img.width, img.height)), f = col => { const c = mk(img.width * k, img.height * k), x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height); x.globalCompositeOperation = flat ? 'source-atop' : 'multiply'; x.globalAlpha = flat ? 0.82 : 1; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); if (!flat) { x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0, c.width, c.height); } return c; };
    return S[n] = flat ? [f('#ff1f4b'), f('#19e3ff')] : [f('#ff0000'), f('#00ffff')];
  }

  /* ---------- movement that sits on top of the keyframes ---------- */
  function turn(tf, piv, dx, dy, ds, dr) { // scale and turn about a point, then shift
    const a = dr * Math.PI / 180, X = (tf.x - piv.x) * ds, Y = (tf.y - piv.y) * ds, c = Math.cos(a), s = Math.sin(a);
    return { x: piv.x + X * c - Y * s + dx, y: piv.y + X * s + Y * c + dy, s: tf.s * ds, r: tf.r + dr, o: tf.o };
  }
  function live(l, tf, t, D, F) {
    const m = l.mo; if (!m) return tf; let o = tf;
    if (m.life) { const f = m.life, e = ss((t - f.t0) / 1.1) * (1 - ss((t - f.t1 + 0.5) / 0.5)); if (e > 0) { const a = 6.2832 * (t - f.t0) / f.per, w = Math.sin(a), v = Math.sin(a * 0.5 + 1.1) - Math.sin(1.1); o = turn(o, f.piv || o, (f.x || 0) * v * e, (f.y || 0) * w * e, 1 + (f.s || 0) * (0.5 - 0.5 * Math.cos(a)) * e, (f.r || 0) * w * e); } }
    if (m.beat && t > m.beat.t0 && t < m.beat.t1) { const u = (t - m.beat.t0) % m.beat.per, q = Math.exp(-u * 6) * Math.sin(u * 13); o = turn(o, m.beat.piv || o, 0, 0, 1 + m.beat.a * q, 0); }
    if (m.punch && t > m.punch.t0) { const v = t - m.punch.t0, q = spr(v, 11, 0.6) * (1 - ss((v - m.punch.hold) / 0.9)); if (q) o = turn(o, m.cp || o, 0, 0, 1 + m.punch.a * q, 0); }
    if (m.hang && t < m.hang.t1) { const u = t / m.hang.t1; o = turn(o, o, 0, -Math.sin(3.1416 * u) * m.hang.y, 1, Math.sin(6.2832 * u) * m.hang.r); }
    if (m.push) { const k = m.loop ? 0.5 - 0.5 * Math.cos(6.2832 * t / D) : t / D; o = turn(o, m.cp || { x: F.W / 2, y: F.H / 2 }, 0, 0, 1 + m.push * k, 0); if (m.push2) o = turn(o, m.cp2 || o, 0, 0, 1 + m.push2 * k, 0); }
    if (m.win) { let a = 0; for (const [t0, t1, fi, fo] of m.win) a = Math.max(a, (fi ? ss((t - t0) / fi) : t >= t0 ? 1 : 0) * (1 - ss((t - t1) / (fo || 0.01)))); o = { ...o, o: o.o * a }; }
    if (m.rig) return Scene.view(o, m, t, D, F);
    if (m.cam) { const c = m.cam, e = t < c.t0 ? 0 : t < c.t1 ? 1 - Math.pow(1 - ss((t - c.t0) / c.dur), 2.7) : 1 - eio((t - c.t1) / Math.max(0.05, D - c.t1)); if (e < 1) { const z = lerp(c.z, 1, e), cx = lerp(m.cp.x, c.at.x, e), cy = lerp(m.cp.y, c.at.y, e); o = { ...o, x: cx + (o.x - c.at.x) * z, y: cy + (o.y - c.at.y) * z, s: o.s * z }; } }
    return o;
  }

  /* ---------- nothing gets cut ----------
     A zoom can make a piece bigger, but never pushes part of it off the page. A picture that already runs off an edge in the
     design stays on that edge, so the straight cut along its side never shows. m.fr: the box of the whole object, measured
     from this layer in widths of the layer. m.fh: the thing it rides on, which it follows. */
  const lin = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3]], spin = (r, s) => { const a = r * Math.PI / 180, c = Math.cos(a) * s, n = Math.sin(a) * s; return [c, n, -n, c]; };
  const KEEP = 0.55; // how much of its distance to the edge a piece always keeps
  function stay(o, fr, w, L, F, strict) { // how far to shift and resize what is drawn at o so that it stays whole; L: where it rests
    const k = L.s * w, B = [Math.max(0, L.x + fr[0] * k), Math.max(0, L.y + fr[1] * k), Math.min(F.W, L.x + fr[2] * k), Math.min(F.H, L.y + fr[3] * k)], // only what the design shows of it
      g = o.s / (L.s || 1), M0 = spin(o.r - L.r, g), M = o.a ? lin(o.a, M0) : M0;
    const at = (x, y) => [o.x + M[0] * (x - L.x) + M[2] * (y - L.y), o.y + M[1] * (x - L.x) + M[3] * (y - L.y)], p = at(B[0], B[1]), q = at(B[2], B[1]), r = at(B[0], B[3]), u = at(B[2], B[3]), C = at((B[0] + B[2]) / 2, (B[1] + B[3]) / 2), e = F.W * 0.008, gg = g * (o.q || 1), fog = (o.bl || 0) * 1.3, A = []; // out of focus, its side is soft as well: that goes past the edge too
    for (const i of [0, 1]) {
      const S = i ? F.H : F.W, lo = B[i], hi = B[i + 2], half = (hi - lo) / 2, c = C[i], a = i ? [p[1], q[1]] : [p[0], r[0]], b = i ? [r[1], u[1]] : [q[0], u[0]], cl = lo <= e, ch = hi >= S - e;
      const oL = o.a ? Math.min(...a) : c - half * gg, oH = o.a ? Math.max(...b) : c + half * gg, free = (keep, moved) => Math.max(0, keep - moved) * (1 - strict); // what a plain slide would push out is left alone
      const kl = lo * KEEP - free(lo * KEEP, c - half), kh = S - (S - hi) * KEEP + free(c + half, S - (S - hi) * KEEP);
      A.push({ S, cl, ch, tl: lo - fog, th: hi + fog, kl, kh, c, iL: Math.max(...a), iH: Math.min(...b), oL, oH });
    }
    let z = 1; for (const v of A) if (v.cl && v.ch) z = Math.max(z, Math.min(4, (v.th - v.tl) / Math.max(1, v.iH - v.iL)));
    if (z < 1.0005) { z = 1; for (const v of A) { if (v.cl && v.ch) continue; const a = v.cl ? v.iL : v.oL, b = v.ch ? v.iH : v.oH; if (b > a) z = Math.min(z, ((v.ch ? v.th : v.kh) - (v.cl ? v.tl : v.kl)) / (b - a)); } z = Math.max(0.05, z); }
    const d = A.map(v => { const f = x => v.c + (x - v.c) * z; let s = 0; if (v.cl && f(v.iL) > v.tl) s = v.tl - f(v.iL); if (v.ch && f(v.iH) + s < v.th) s = v.th - f(v.iH); if (!v.cl && f(v.oL) + s < v.kl) s = v.kl - f(v.oL); if (!v.ch && f(v.oH) + s > v.kh) s = v.kh - f(v.oH); return s; });
    return z === 1 && !d[0] && !d[1] ? null : { z, x: C[0], y: C[1], dx: d[0], dy: d[1] };
  }
  const nudge = (o, c) => { const v = { ...o, x: c.x + (o.x - c.x) * c.z + c.dx, y: c.y + (o.y - c.y) * c.z + c.dy }; if (o.a) { v.a = o.a.map(n => n * c.z); v.q = o.q * c.z; } else v.s = o.s * c.z; return v; };
  const CARRY = ['loop', 'cp', 'push', 'push2', 'cp2', 'life', 'punch', 'cam', 'rig', 'z'];
  function place(l, tf, t, D, F, ks) { // where a layer is, kept whole
    const o = live(l, tf, t, D, F), m = l.mo; if (!m || !m.fr || !ks || ks.length !== m.kn) return o; const L = m.fl && ks[m.fl] && !(m.out && m.fl >= m.ko) ? ks[m.fl] : ks[m.ki + 1]; if (!L || !L.s || !l.w) return o; // the key where it has landed
    const strict = m.rig ? 1 : ss((t - L.t) / 0.5) * (m.out && !m.cam ? 1 - ss((t - m.out.t0) / 0.15) : 1); let c, v = o;
    if (m.fh) { const n = {}; for (const k of CARRY) if (m[k] !== undefined) n[k] = m[k]; c = stay(live({ mo: n }, L, t, D, F), m.fh, l.w, L, F, strict); if (c) v = nudge(v, c); }
    c = stay(v, m.fr, l.w, L, F, strict); return c ? nudge(v, c) : v;
  }
  let pg = null; // the page as the layer being drawn sees it
  // the same for one word or one picture inside its layer. x, y: its centre; hw, hh: half its size; v: { s, dx, dy }, the zoom and shift about to be used
  function keep(x, y, hw, hh, v) {
    if (!pg) return v; const M = pg.M, ew = Math.abs(M[0]) * hw + Math.abs(M[2]) * hh, eh = Math.abs(M[1]) * hw + Math.abs(M[3]) * hh, R = [pg.x + M[0] * x + M[2] * y, pg.y + M[1] * x + M[3] * y], N = [R[0] + M[0] * v.dx + M[2] * v.dy, R[1] + M[1] * v.dx + M[3] * v.dy], e = pg.W * 0.008, gap = pg.W * 0.012;
    const lim = [[R[0], ew, pg.W, N[0]], [R[1], eh, pg.H, N[1]]].map(([r, h, S, n]) => ({ lo: Math.min(gap, r - h), hi: Math.max(S - gap, r + h), h, n, r, cl: r - h <= e, ch: r + h >= S - e, a: Math.max(0, r - h), b: Math.min(S, r + h) }));
    let s = v.s; if (s > 1) for (const q of lim) s = Math.min(s, Math.max(1, (q.hi - q.lo) / Math.max(1, 2 * q.h))); else for (const q of lim) if (q.cl && q.ch) s = 1;
    const d = lim.map(q => { const h = q.h * s; let n = q.n; if (s < 1 && (q.cl || q.ch)) { if (q.cl) n = Math.min(n, q.a - (q.a - q.r) * s); if (q.ch) n = Math.max(n, q.b - (q.b - q.r) * s); return n - q.n; } if (n - h < q.lo) n = q.lo + h; if (n + h > q.hi) n = q.hi - h; return n - q.n; });
    if (s === v.s && !d[0] && !d[1]) return v; const D = M[0] * M[3] - M[1] * M[2] || 1; return { s, dx: v.dx + (M[3] * d[0] - M[2] * d[1]) / D, dy: v.dy + (M[0] * d[1] - M[1] * d[0]) / D };
  }

  /* ---------- drawing one picture layer, centred on 0,0 in its own space ---------- */
  const pool = []; let depth = 0; const pad = (w, h) => { let c = pool[depth]; if (!c) c = pool[depth] = mk(8, 8); depth++; if (c.width < w || c.height < h) { c.width = Math.max(c.width, Math.ceil(w)); c.height = Math.max(c.height, Math.ceil(h)); } const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none'; x.clearRect(0, 0, c.width, c.height); return x; };
  let df = 0; // out of focus, in the layer's own units
  let xb = 0; // extra softness between motion-blur samples, in canvas pixels
  const inU = (m, t) => m && m.in && m.in.type ? (t - m.in.t0) / Math.max(0.01, m.in.dur) : 9, outU = (m, t) => m && m.out ? (t - m.out.t0) / Math.max(0.01, m.out.dur) : -1;

  const TEXT = new Set(['rush', 'glow', 'solo', 'blurup', 'stomp', 'roll', 'slide', 'pop', 'dolly', 'echo', 'drop', 'elastic', 'track', 'mask', 'glide', 'type', 'block', 'flipw']);
  // a picture turned in real perspective, drawn as thin strips
  function turned(ctx, img, w, h, a, vert, b, k) { // b: the box it turns in, so pieces of one object turn together
    const n = 48, P = Math.max(b.w, b.h) * 2.1, L = vert ? h : w, o = vert ? -b.y : -b.x, v = vert ? -b.x : -b.y, c = Math.cos(a), s = Math.sin(a), q = [], R = Math.max(w, h) * 0.45, cw = Math.ceil((w + R * 2) * k), ch = Math.ceil((h + R * 2) * k), x0 = cw / 2, y0 = ch / 2, p = pad(cw, ch); p.imageSmoothingQuality = 'high';
    for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * L + o, f = P / (P + x * s); q.push([Math.round((x * c * f - o) * k + (vert ? y0 : x0)), f]); }
    for (let i = 0; i < n; i++) { const [p0, f0] = q[i], [p1, f1] = q[i + 1], f = (f0 + f1) / 2, lo = Math.min(p0, p1), e = Math.abs(p1 - p0), m = v * f - v; if (!e) continue;
      if (vert) p.drawImage(img, 0, i / n * img.height, img.width, img.height / n, x0 + (-w * f / 2 + m) * k, lo, w * f * k, e); else p.drawImage(img, i / n * img.width, 0, img.width / n, img.height, lo, y0 + (-h * f / 2 + m) * k, e, h * f * k); }
    ctx.drawImage(p.canvas, 0, 0, cw, ch, -cw / 2 / k, -ch / 2 / k, cw / k, ch / k); depth--;
  }
  // torn into sliding bands with red and cyan edges; v is how strong, seed changes 24 times a second
  function glitched(ctx, img, w, h, v, seed, k, flat) {
    const [R, C] = split(img, flat), a = ctx.globalAlpha, n = 9, d = Math.max(w, h) * (flat ? 0.055 : 0.03) * v, sh = i => { const q = rnd(seed * 7.3 + i * 3.1); return q > 1 - 0.75 * v ? (rnd(seed * 3.7 + i) - 0.5) * 2 * Math.min(170, Math.max(w, h) * 0.3) * v : 0; };
    const r1 = 0.6 + rnd(seed), r2 = 0.6 + rnd(seed + 5), pass = (x, im, ox) => { for (let i = 0; i < n; i++) { const y0 = i / n; x.drawImage(im, 0, y0 * im.height, im.width, im.height / n, -w / 2 + ox + sh(i), (y0 - 0.5) * h, w, h / n); } };
    if (flat) { ctx.globalAlpha = a * 0.75; pass(ctx, R, d * r1); pass(ctx, C, -d * r2); ctx.globalAlpha = a; pass(ctx, img, 0); return; }
    const M = Math.min(260, Math.max(w, h) * 0.4), cw = Math.ceil((w + M * 2) * k), ch = Math.ceil(h * k), p = pad(cw, ch); p.setTransform(k, 0, 0, k, cw / 2, ch / 2); p.globalCompositeOperation = 'lighter'; pass(p, R, d * r1); pass(p, C, -d * r2); ctx.drawImage(p.canvas, 0, 0, cw, ch, -cw / 2 / k, -ch / 2 / k, cw / k, ch / k); depth--;
  }
  /* ---------- a logo cut into its own pieces: letters, icon, dots, found from the gaps between them ---------- */
  const pcs = new WeakMap();
  function pieces(img) {
    const hit = pcs.get(img); if (hit) return hit; const k = Math.min(1, 900 / Math.max(img.width, img.height)), W = Math.max(1, Math.round(img.width * k)), H = Math.max(1, Math.round(img.height * k)), c = mk(W, H), x = c.getContext('2d', { willReadFrequently: true }), TH = 188; x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, id = new Int16Array(W * H).fill(-1), B = [], st = [];
    for (let s = 0; s < W * H && B.length < 3000; s++) { if (id[s] >= 0 || d[s * 4 + 3] < TH) continue; const n = B.length, b = { x0: W, y0: H, x1: 0, y1: 0, a: 0, ids: [n] }; st.push(s); id[s] = n; while (st.length) { const p = st.pop(), px = p % W, py = (p / W) | 0; b.a++; if (px < b.x0) b.x0 = px; if (px > b.x1) b.x1 = px; if (py < b.y0) b.y0 = py; if (py > b.y1) b.y1 = py; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const qx = px + i, qy = py + j, q = qy * W + qx; if (qx >= 0 && qy >= 0 && qx < W && qy < H && id[q] < 0 && d[q * 4 + 3] >= TH) { id[q] = n; st.push(q); } } } B.push(b); }
    const all = B.reduce((s, b) => s + b.a, 0), join = (a, b) => { a.x0 = Math.min(a.x0, b.x0); a.y0 = Math.min(a.y0, b.y0); a.x1 = Math.max(a.x1, b.x1); a.y1 = Math.max(a.y1, b.y1); a.a += b.a; a.ids.push(...b.ids); };
    let P = B.slice().sort((a, b) => b.a - a.a), out = [];
    for (const b of P) { // dots, accents and bits inside another piece belong to it; dust joins its nearest neighbour
      const bw = b.x1 - b.x0 + 1, bh = b.y1 - b.y0 + 1, ov = (a, q) => Math.max(0, Math.min(a.x1, q.x1) - Math.max(a.x0, q.x0) + 1), oh = (a, q) => Math.max(0, Math.min(a.y1, q.y1) - Math.max(a.y0, q.y0) + 1);
      let host = (b.a < all * 0.008 && out.find(a => ov(a, b) > bw * 0.7 && oh(a, b) > bh * 0.7)) || out.find(a => b.a < a.a * 0.55 && ov(a, b) > bw * 0.6 && Math.max(a.y0 - b.y1, b.y0 - a.y1) < Math.max(a.y1 - a.y0, 4) * 0.45 && (a.x1 - a.x0) < W * 0.5);
      if (!host && b.a < all * 0.0025 && out.length) host = out.slice().sort((m, n) => Math.hypot((m.x0 + m.x1 - b.x0 - b.x1) / 2, (m.y0 + m.y1 - b.y0 - b.y1) / 2) - Math.hypot((n.x0 + n.x1 - b.x0 - b.x1) / 2, (n.y0 + n.y1 - b.y0 - b.y1) / 2))[0]; if (host) join(host, b); else out.push(b);
    }
    let R; if (out.length > 30) R = words(img).list.map(q => ({ x: q.x, y: q.y, w: q.w, h: q.h }));
    else if (out.length < 2) { const tall = H > W * 1.25, n = 6; R = Array.from({ length: n }, (_, i) => (tall ? { x: 0, y: i / n, w: 1, h: 1 / n } : { x: i / n, y: 0, w: 1 / n, h: 1 })); R.cut = true; }
    else { // reading order: line by line, then left to right
      out.sort((a, b) => (Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > Math.min(a.y1 - a.y0, b.y1 - b.y0) * 0.35 ? a.x0 - b.x0 : a.y0 - b.y0)); const own = new Int16Array(B.length); out.forEach((o, i) => o.ids.forEach(j => { own[j] = i; })); const pad_ = Math.max(2, Math.round(W / 300));
      R = out.map((o, i) => { const x0 = Math.max(0, o.x0 - pad_), y0 = Math.max(0, o.y0 - pad_), x1 = Math.min(W, o.x1 + 1 + pad_), y1 = Math.min(H, o.y1 + 1 + pad_), q = { x: x0 / W, y: y0 / H, w: (x1 - x0) / W, h: (y1 - y0) / H }, near = out.some((p, j) => j !== i && p.x0 < x1 && p.x1 >= x0 && p.y0 < y1 && p.y1 >= y0); if (!near) return q;
        const m = mk(x1 - x0, y1 - y0), mx = m.getContext('2d'), D = mx.createImageData(m.width, m.height); for (let y = 0; y < m.height; y++) for (let a = 0; a < m.width; a++) { let on = 0; for (let j = -pad_; j <= pad_ && !on; j++) for (let e = -pad_; e <= pad_; e++) { const gx = x0 + a + e, gy = y0 + y + j, v = gx >= 0 && gy >= 0 && gx < W && gy < H ? id[gy * W + gx] : -1; if (v >= 0 && own[v] === i) { on = 1; break; } } const here = id[(y0 + y) * W + x0 + a]; if (here >= 0 && own[here] !== i) on = 0; D.data[(y * m.width + a) * 4 + 3] = on ? 255 : 0; } mx.putImageData(D, 0, 0);
        const cv = mk(q.w * img.width, q.h * img.height), v = cv.getContext('2d'); v.imageSmoothingQuality = 'high'; v.drawImage(m, 0, 0, cv.width, cv.height); v.globalCompositeOperation = 'source-in'; v.drawImage(img, q.x * img.width, q.y * img.height, cv.width, cv.height, 0, 0, cv.width, cv.height); q.img = cv; return q; });
    }
    R.unit = R.slice().sort((a, b) => a.h - b.h)[R.length >> 1].h; pcs.set(img, R); return R;
  }
  const PU = (w, h) => clamp(Math.min(w, h) * 0.85, Math.max(w, h) * 0.22, Math.max(w, h)); // how far "one step" is for a picture moved as a whole
  function moved(ctx, img, w, h, k, v, box, unit, blur, src, line) { // draws one piece displaced by v
    if (!v || v.a <= 0.003) return; if (pg && v.s !== undefined && Math.abs(v.s - 1) > 0.002 && !line) { const q = keep((box.x + box.w / 2 - 0.5) * w, (box.y + box.h / 2 - 0.5) * h, box.w * w / 2, box.h * h / 2, { s: v.s, dx: (v.dx || 0) * unit, dy: (v.dy || 0) * unit }); v = { ...v, s: q.s, dx: q.dx / unit, dy: q.dy / unit }; }
    const a0 = ctx.globalAlpha, cx = (box.x + box.w / 2 - 0.5) * w, cy = (box.y + box.h / 2 - 0.5) * h; ctx.save(); ctx.globalAlpha = a0 * clamp(v.a === undefined ? 1 : v.a);
    if (line) { ctx.beginPath(); ctx.rect(-w * 0.6, (box.y - 0.5) * h - h * 0.02, w * 1.2, box.h * h + h * 0.04); ctx.clip(); }
    ctx.translate(cx + (v.dx || 0) * unit, cy + (v.dy || 0) * unit); if (v.r) ctx.rotate(v.r * Math.PI / 180); if (v.sk) ctx.transform(1, 0, v.sk, 1, 0, 0); const s = v.s === undefined ? 1 : v.s; ctx.scale(s * (v.sx === undefined ? 1 : v.sx), s * (v.sy === undefined ? 1 : v.sy)); ctx.translate(-cx, -cy); if (v.bl) blur(v.bl * unit); else blur(0);
    src(box); ctx.restore();
  }
  /* ---------- reveals made for logos: how much of the picture shows, and what draws its edge ---------- */
  const sil = new WeakMap(), flatOf = (img, col) => { let S = sil.get(img); if (!S) sil.set(img, S = {}); if (S[col]) return S[col]; const q = Math.min(1, 1000 / Math.max(img.width, img.height)), c = mk(img.width * q, img.height * q), x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height); if (col === 'grey') { const d = x.getImageData(0, 0, c.width, c.height); for (let i = 0; i < d.data.length; i += 4) { const g = d.data[i] * 0.3 + d.data[i + 1] * 0.59 + d.data[i + 2] * 0.11; d.data[i] = d.data[i + 1] = d.data[i + 2] = g; } x.putImageData(d, 0, 0); } else { x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); } return S[col] = c; };
  function edgeOf(img, w) { let S = sil.get(img); if (!S) sil.set(img, S = {}); if (S.edge) return S.edge; const col = tone(img), f0 = flatOf(img, col), f = mk(f0.width, f0.height), fx = f.getContext('2d'); fx.drawImage(f0, 0, 0); { const D = fx.getImageData(0, 0, f.width, f.height); for (let i = 3; i < D.data.length; i += 4) D.data[i] = clamp((D.data[i] - 90) * 1.55, 0, 255); fx.putImageData(D, 0, 0); } const e = Math.max(1.5, Math.max(f.width, f.height) * 0.006), c = mk(f.width + e * 4, f.height + e * 4), x = c.getContext('2d'); for (let i = 0; i < 16; i++) x.drawImage(f, e * 2 + Math.cos(i / 16 * 6.2832) * e, e * 2 + Math.sin(i / 16 * 6.2832) * e); x.globalCompositeOperation = 'destination-out'; x.drawImage(f, e * 2, e * 2); S.edge = { c, sx: c.width / f.width, sy: c.height / f.height }; return S.edge; }
  const T2 = 6.2832, shape = f => ({ clip: f });
  const REVEAL = { // clip: draw the visible window for e (0 to 1). paint: does all the drawing itself
    wr: { label: 'Wipe to the right', soft: [-1, 0, 1, 0] }, wl: { label: 'Wipe to the left', soft: [1, 0, -1, 0] }, wu: { label: 'Wipe up', soft: [0, 1, 0, -1] }, wd: { label: 'Wipe down', soft: [0, -1, 0, 1] }, wdg: { label: 'Diagonal wipe', soft: [-1, -1, 1, 1] }, wdb: { label: 'Diagonal wipe, rising', soft: [-1, 1, 1, -1] },
    mid: { label: 'Open from the middle', ...shape((c, w, h, e) => c.rect(-w / 2 * e, -h / 2, w * e, h)) }, midv: { label: 'Open like eyes', ...shape((c, w, h, e) => c.rect(-w / 2, -h / 2 * e, w, h * e)) }, sides: { label: 'Close from the sides', ...shape((c, w, h, e) => { c.rect(-w / 2, -h / 2, w / 2 * e, h); c.rect(w / 2 - w / 2 * e, -h / 2, w / 2 * e, h); }) },
    circle: { label: 'Circle', ...shape((c, w, h, e) => c.arc(0, 0, Math.hypot(w, h) / 2 * e, 0, T2)) }, corner: { label: 'Circle from the corner', ...shape((c, w, h, e) => c.arc(-w / 2, h / 2, Math.hypot(w, h) * e, 0, T2)) }, diamond: { label: 'Diamond', ...shape((c, w, h, e) => { const a = (w + h) / 2 * e; c.moveTo(0, -a); c.lineTo(a, 0); c.lineTo(0, a); c.lineTo(-a, 0); c.closePath(); }) },
    star: { label: 'Star', ...shape((c, w, h, e) => { const R = Math.hypot(w, h) * 1.25 * e, r0 = 1.2 * e; for (let i = 0; i < 10; i++) { const a = i / 10 * T2 - 1.5708 + r0, r = i % 2 ? R * 0.42 : R; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }) }, lens: { label: 'Camera shutter', ...shape((c, w, h, e) => { const R = Math.hypot(w, h) * 0.6 * e; for (let i = 0; i < 6; i++) { const a = i / 6 * T2 + 1.4 * (1 - e); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); } c.closePath(); }) },
    clock: { label: 'Clock hand', ...shape((c, w, h, e) => { c.moveTo(0, 0); c.arc(0, 0, Math.hypot(w, h), -1.5708, -1.5708 + T2 * e); c.closePath(); }) }, fanx: { label: 'Fan open', ...shape((c, w, h, e) => { c.moveTo(0, h / 2); c.arc(0, h / 2, Math.hypot(w, h) * 1.1, -1.5708 - 1.62 * e, -1.5708 + 1.62 * e); c.closePath(); }) },
    bars: { label: 'Blinds, upright', ...shape((c, w, h, e) => { for (let i = 0; i < 9; i++) c.rect(-w / 2 + i * w / 9, -h / 2, w / 9 * clamp(e * 1.7 - i * 0.08) + 0.4, h); }) }, rows: { label: 'Blinds, flat', ...shape((c, w, h, e) => { for (let i = 0; i < 7; i++) c.rect(-w / 2, -h / 2 + i * h / 7, w, h / 7 * clamp(e * 1.6 - i * 0.09) + 0.4); }) }, stripes: { label: 'Slanted stripes', ...shape((c, w, h, e) => { const L = w + h, n = 10; for (let i = 0; i < n; i++) { const x = -w / 2 - h + i * L / n, q = L / n * clamp(e * 1.6 - i * 0.06) + 0.5; c.moveTo(x, h / 2); c.lineTo(x + q, h / 2); c.lineTo(x + q + h, -h / 2); c.lineTo(x + h, -h / 2); c.closePath(); } }) },
    checks: { label: 'Checker tiles', ...shape((c, w, h, e) => { const n = Math.max(4, Math.min(14, Math.round(w / h * 5))), m = 5; for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const q = clamp(e * 2 - ((x + y) % 2 ? 0.75 : 0) - x / n * 0.25); if (q > 0) c.rect(-w / 2 + (x + 0.5 - q / 2) * w / n, -h / 2 + (y + 0.5 - q / 2) * h / m, w / n * q + 0.4, h / m * q + 0.4); } }) }, pixels: { label: 'Pixels', ...shape((c, w, h, e) => { const s = Math.max(w, h) / 22, n = Math.ceil(w / s), m = Math.ceil(h / s); for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) if (rnd(y * n + x) < e * 1.05) c.rect(-w / 2 + x * s, -h / 2 + y * s, s + 0.4, s + 0.4); }) }, dots: { label: 'Growing dots', ...shape((c, w, h, e) => { const s = Math.max(w, h) / 13, n = Math.ceil(w / s) + 1, m = Math.ceil(h / s) + 1; for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const r = s * 0.78 * clamp(e * 1.9 - x / n * 0.85); if (r > 0.3) { const X = -w / 2 + x * s, Y = -h / 2 + y * s; c.moveTo(X + r, Y); c.arc(X, Y, r, 0, T2); } } }) },
    liquid: { label: 'Fill like water', ...shape((c, w, h, e, t) => { const y = h / 2 - h * 1.16 * e + h * 0.08, a = h * 0.07 * (1 - e * e); c.moveTo(-w / 2, h / 2 + 2); for (let i = 0; i <= 30; i++) c.lineTo(-w / 2 + w * i / 30, y + Math.sin(i / 30 * T2 * 1.5 + t * 7) * a); c.lineTo(w / 2, h / 2 + 2); c.closePath(); }) }, drip: { label: 'Paint drips', ...shape((c, w, h, e) => { const n = 12; for (let i = 0; i < n; i++) { const q = clamp(e * (1.25 + 0.7 * rnd(i + 4)) - 0.12 * rnd(i)), x = -w / 2 + i * w / n, y = -h / 2 + (h + w / n) * q; c.rect(x, -h / 2, w / n + 0.5, Math.max(0, y + h / 2)); c.moveTo(x + w / n, y); c.arc(x + w / n / 2, y, w / n / 2 + 0.3, 0, T2); } }) },
    outline: { label: 'Outline, then fill', len: 1.5, paint: (c, img, w, h, u) => { const E = edgeOf(img), a = c.globalAlpha, e = eio(u / 0.62), f = ss((u - 0.5) / 0.5); if (f < 1) { c.save(); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, Math.hypot(w, h), -2.4, -2.4 + T2 * Math.max(0.0001, e)); c.closePath(); c.clip(); c.globalAlpha = a * (1 - f); c.drawImage(E.c, -w * E.sx / 2, -h * E.sy / 2, w * E.sx, h * E.sy); c.restore(); } if (f > 0) { c.globalAlpha = a * f; c.drawImage(img, -w / 2, -h / 2, w, h); c.globalAlpha = a; } } },
    beam: { label: 'Light sweep', len: 1.3, paint: (c, img, w, h, u) => { const s = h * 0.7 + w * 0.08, x = -w / 2 - s + (w + s * 2) * eio(u), a = c.globalAlpha; c.save(); c.beginPath(); c.moveTo(-w / 2 - 2, -h / 2 - 2); c.lineTo(x + h * 0.25, -h / 2 - 2); c.lineTo(x - h * 0.25, h / 2 + 2); c.lineTo(-w / 2 - 2, h / 2 + 2); c.closePath(); c.clip(); c.drawImage(img, -w / 2, -h / 2, w, h); c.restore(); const f = flatOf(img, '#ffffff'); for (let i = 6; i > 0; i--) { const q = s * i / 6; c.save(); c.beginPath(); c.moveTo(x + h * 0.25 - q, -h / 2 - 2); c.lineTo(x + h * 0.25 + q * 0.25, -h / 2 - 2); c.lineTo(x - h * 0.25 + q * 0.25, h / 2 + 2); c.lineTo(x - h * 0.25 - q, h / 2 + 2); c.closePath(); c.clip(); c.globalAlpha = a * 0.26; c.drawImage(f, -w / 2, -h / 2, w, h); c.restore(); } } },
    flash: { label: 'White flash', paint: (c, img, w, h, u) => { const a = c.globalAlpha, z = keep(0, 0, w / 2, h / 2, { s: 1 + 0.35 * (1 - eo(u)), dx: 0, dy: 0 }); c.save(); c.translate(z.dx, z.dy); c.scale(z.s, z.s); c.globalAlpha = a * clamp(u * 6); c.drawImage(img, -w / 2, -h / 2, w, h); c.globalAlpha = a * clamp(u * 6) * (1 - ss((u - 0.12) / 0.8)); c.drawImage(flatOf(img, '#ffffff'), -w / 2, -h / 2, w, h); c.restore(); } }, ink: { label: 'Colour comes in', len: 1.3, paint: (c, img, w, h, u, t) => { const a = c.globalAlpha, g = flatOf(img, 'grey'); c.globalAlpha = a * ss(u * 2.4); c.drawImage(g, -w / 2, -h / 2, w, h); c.save(); c.beginPath(); c.arc(0, 0, Math.hypot(w, h) / 2 * eio((u - 0.3) / 0.7) + 0.01, 0, T2); c.clip(); c.drawImage(img, -w / 2, -h / 2, w, h); c.restore(); c.globalAlpha = a; } }, shadow: { label: 'Out of the dark', paint: (c, img, w, h, u) => { const a = c.globalAlpha; c.globalAlpha = a * ss(u * 3); c.drawImage(img, -w / 2, -h / 2, w, h); c.globalAlpha = a * ss(u * 3) * (1 - ss((u - 0.25) / 0.75)); c.drawImage(flatOf(img, '#07080a'), -w / 2, -h / 2, w, h); c.globalAlpha = a; } },
    zoomecho: { label: 'Zoom echo', len: 1.15, paint: (c, img, w, h, u) => { const a = c.globalAlpha; for (let i = 5; i >= 0; i--) { const v = clamp(u * 1.5 - i * 0.1), e = eo(v), z = lerp(2.4, 1, e); if (v <= 0) continue; const q = keep(0, 0, w / 2, h / 2, { s: z, dx: 0, dy: 0 }); c.save(); c.globalAlpha = a * (i ? 0.24 * (1 - e) : clamp(v * 3)); c.translate(q.dx, q.dy); c.scale(q.s, q.s); c.drawImage(img, -w / 2, -h / 2, w, h); c.restore(); } } },
    halves: { label: 'Two halves meet', paint: (c, img, w, h, u) => { const e = 1 - spr(u * 0.62, 12, 0.72) * (1 - ss((u - 0.8) / 0.2)) - ss((u - 0.8) / 0.2); for (const s of [-1, 1]) { c.save(); c.globalAlpha *= clamp(u * 5); c.translate(s * e * w * 0.8, 0); c.beginPath(); c.rect(-w / 2 - 1, s < 0 ? -h / 2 - 1 : 0, w + 2, h / 2 + 1); c.clip(); c.drawImage(img, -w / 2, -h / 2, w, h); c.restore(); } } }, corners: { label: 'Four corners meet', paint: (c, img, w, h, u) => { const e = 1 - exo(u); for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.save(); c.globalAlpha *= clamp(u * 4); c.translate(x * e * w * 0.5, y * e * h * 0.9); c.beginPath(); c.rect(x < 0 ? -w / 2 - 1 : 0, y < 0 ? -h / 2 - 1 : 0, w / 2 + 1, h / 2 + 1); c.clip(); c.drawImage(img, -w / 2, -h / 2, w, h); c.restore(); } } },
    slats: { label: 'Slices slide in', paint: (c, img, w, h, u) => { const n = 9; for (let i = 0; i < n; i++) { const v = clamp(u * 1.7 - i * 0.07), e = 1 - exo(v); if (v <= 0) continue; c.save(); c.globalAlpha *= clamp(v * 4); c.beginPath(); c.rect(-w * 2, -h / 2 + i * h / n - 0.3, w * 4, h / n + 0.6); c.clip(); c.drawImage(img, -w / 2 + (i % 2 ? 1 : -1) * e * w * 0.9, -h / 2, w, h); c.restore(); } } }, columns: { label: 'Columns rise', paint: (c, img, w, h, u) => { const n = 14; for (let i = 0; i < n; i++) { const v = clamp(u * 1.8 - i * 0.055), e = 1 - exo(v); if (v <= 0) continue; c.save(); c.beginPath(); c.rect(-w / 2 + i * w / n - 0.3, -h / 2, w / n + 0.6, h); c.clip(); c.drawImage(img, -w / 2, -h / 2 + e * h * (i % 2 ? 1 : -1), w, h); c.restore(); } } },
    tear: { label: 'Signal glitch', paint: (c, img, w, h, u, t, k) => { if (u < 0.3 && rnd(Math.floor(t * 24) + 3) < 0.3) return; const v = Math.pow(1 - u, 0.8); if (v > 0.02) glitched(c, img, w, h, v, Math.floor(t * 24), k, false); else c.drawImage(img, -w / 2, -h / 2, w, h); } }, turn3: { label: 'Spin in 3D', len: 1.4, paint: (c, img, w, h, u, t, k) => { const a = (1 - eo(u)) * T2 * 1.5, q = Math.cos(a), z = 0.55 + 0.45 * eo(u); c.save(); c.globalAlpha *= clamp(u * 5); c.scale(z, z); if (q < 0) c.scale(-1, 1); turned(c, img, w, h, q < 0 ? Math.atan(Math.tan(a)) : Math.asin(Math.sin(a)), false, { x: 0, y: 0, w, h }, k); c.restore(); } }, unfold: { label: 'Unfold', paint: (c, img, w, h, u) => { const n = 6, e = spr(u * 0.7, 10, 0.75), f = clamp(lerp(0.05, 1, e + (1 - e) * ss((u - 0.8) / 0.2)), 0.05, 1.06); c.save(); c.globalAlpha *= clamp(u * 4); for (let i = 0; i < n; i++) { const sw = w / n * f, x = (i - n / 2) * sw, y = Math.sqrt(Math.max(0, 1 - Math.min(1, f) ** 2)) * h * 0.12; c.save(); c.transform(1, (i % 2 ? -1 : 1) * y / sw, 0, 1, x, (i % 2 ? y : 0) - y / 2); c.drawImage(img, i / n * img.width, 0, img.width / n, img.height, 0, -h / 2, sw + 0.4, h); c.restore(); } c.restore(); } },
  };
  function reveal(ctx, name, img, w, h, u, t, k) { const R = REVEAL[name]; if (!R || u <= 0) return; if (u >= 1) { ctx.drawImage(img, -w / 2, -h / 2, w, h); return; }
    if (R.paint) { ctx.save(); R.paint(ctx, img, w, h, u, t, k); ctx.restore(); return; }
    if (R.clip) { ctx.save(); ctx.beginPath(); R.clip(ctx, w, h, Math.max(0.0001, eio(u)), t); ctx.clip(); ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore(); return; }
    const cw = Math.ceil(w * k) + 2, ch = Math.ceil(h * k) + 2, c = pad(cw, ch), [a, b, d, e] = R.soft, q = eio(u), sf = 0.3, p = q * (1 + sf); c.setTransform(k, 0, 0, k, cw / 2, ch / 2); c.drawImage(img, -w / 2, -h / 2, w, h); const g = c.createLinearGradient(a * w / 2, b * h / 2, d * w / 2, e * h / 2); g.addColorStop(clamp(p - sf), '#000'); g.addColorStop(clamp(p), 'rgba(0,0,0,0)'); if (p < 1) g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalCompositeOperation = 'destination-in'; c.fillStyle = g; c.fillRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4); ctx.drawImage(c.canvas, 0, 0, cw, ch, -cw / 2 / k, -ch / 2 / k, cw / k, ch / k); depth--; }
  /* ---------- loops that need the picture itself ---------- */
  const PLOOP = { shine: 'Passing shine', coin: 'Coin turn', rock3: 'Rock in 3D', jelly: 'Jelly', flag: 'Flag wave', rings: 'Echo rings', neon: 'Neon flicker', tears: 'Glitch bursts', shiver: 'Shiver', wavep: 'Pieces wave', hopp: 'Pieces hop', popp: 'Pieces pop', turnp: 'Pieces turn', scan: 'Scan line' };
  function looped(ctx, img, w, h, t, D, k, L, e) { // e: how much of it is on, so it eases in after the entrance
    const cyc = f => T2 * Math.max(1, Math.round(D * f)) / D, ph = f => (t * Math.max(1, Math.round(D * f)) / D) % 1, pic = (c = ctx) => c.drawImage(img, -w / 2, -h / 2, w, h), y = L.type, a0 = ctx.globalAlpha, amt = (L.a === undefined ? 1 : L.a) * e;
    if (y === 'shine' || y === 'scan') { pic(); const p = ph(y === 'scan' ? 0.4 : 0.3) * 1.7 - 0.2; if (p < -0.15 || p > 1.15) return; const cw = Math.ceil(w * k) + 2, ch = Math.ceil(h * k) + 2, c = pad(cw, ch); c.setTransform(k, 0, 0, k, cw / 2, ch / 2); pic(c); c.globalCompositeOperation = 'source-in'; const s = Math.max(w * 0.16, h * 0.45), x = -w / 2 + w * p, g = y === 'scan' ? c.createLinearGradient(0, -h / 2 + h * p - h * 0.16, 0, -h / 2 + h * p + h * 0.03) : c.createLinearGradient(x - s, -s * 0.4, x + s, s * 0.4); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(y === 'scan' ? 0.9 : 0.5, `rgba(255,255,255,${clamp(0.75 * amt)})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4); ctx.drawImage(c.canvas, 0, 0, cw, ch, -cw / 2 / k, -ch / 2 / k, cw / k, ch / k); depth--; return; }
    if (y === 'coin' || y === 'rock3') { const a = y === 'coin' ? T2 * ss(clamp((ph(0.22) - 0.25) / 0.5)) * (e > 0.5 ? 1 : 0) : Math.sin(t * cyc(0.28)) * 0.62 * amt, q = Math.cos(a); if (Math.abs(Math.sin(a)) < 0.004) { pic(); return; } ctx.save(); if (q < 0) ctx.scale(-1, 1); turned(ctx, img, w, h, q < 0 ? Math.atan(Math.tan(a)) : Math.asin(Math.sin(a)), false, { x: 0, y: 0, w, h }, k); ctx.restore(); return; }
    if (y === 'jelly') { const u = ph(0.55), v = Math.exp(-u * 4.5) * Math.sin(u * 26) * 0.16 * amt; ctx.save(); ctx.translate(0, h / 2); ctx.scale(1 + v, 1 - v); ctx.translate(0, -h / 2); pic(); ctx.restore(); return; }
    if (y === 'flag') { const n = Math.min(60, Math.max(16, Math.round(w * k / 6))), q = cyc(0.6); for (let i = 0; i < n; i++) { const u = i / n; ctx.drawImage(img, u * img.width, 0, img.width / n, img.height, -w / 2 + u * w, -h / 2 + Math.sin(u * 7 - t * q) * h * 0.09 * (0.25 + 0.75 * u) * amt, w / n + 0.5, h); } return; }
    if (y === 'rings') { const f = flatOf(img, tone(img)), p = ph(0.5); for (let i = 0; i < 2; i++) { const u = (p + i / 2) % 1, z = 1 + 0.55 * u; ctx.save(); ctx.globalAlpha = a0 * 0.4 * (1 - u) ** 1.6 * amt; ctx.scale(z, z); ctx.drawImage(f, -w / 2, -h / 2, w, h); ctx.restore(); } pic(); return; }
    if (y === 'neon') { const f = Math.floor(t * 18), g = rnd(f) < 0.09 ? 0.35 : rnd(f + 9) < 0.08 ? 0.7 : 1; ctx.globalAlpha = a0 * lerp(1, g, amt); pic(); if (hasFilter) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a0 * 0.4 * g * amt; ctx.filter = `blur(${(h * 0.12 * k).toFixed(1)}px)`; pic(); ctx.restore(); } ctx.globalAlpha = a0; return; }
    if (y === 'tears') { const u = (ph(0.6) + 0.45) % 1; if (u < 0.16 && amt > 0.4) { glitched(ctx, img, w, h, 0.55 * (1 - u / 0.16), Math.floor(t * 24), k, false); return; } pic(); return; }
    if (y === 'shiver') { const u = ph(0.6), v = Math.exp(-u * 8) * amt; ctx.save(); ctx.translate(Math.sin(t * 95) * h * 0.06 * v, 0); ctx.rotate(Math.sin(t * 70) * 0.05 * v); pic(); ctx.restore(); return; }
    const P = pieces(img), n = P.length, U = P.unit * h, u = ph(y === 'wavep' ? 0.5 : 0.36), src = b => (b.img ? ctx.drawImage(b.img, (b.x - 0.5) * w, (b.y - 0.5) * h, b.w * w, b.h * h) : ctx.drawImage(img, b.x * img.width, b.y * img.height, b.w * img.width, b.h * img.height, (b.x - 0.5) * w, (b.y - 0.5) * h, b.w * w, b.h * h));
    P.forEach((b, i) => { const v = clamp((u * (n + 5) - i) / 5), q = Math.sin(v * Math.PI); moved(ctx, img, w, h, k, y === 'wavep' ? { dy: Math.sin(T2 * u - i * 0.55) * 0.1 * amt } : y === 'hopp' ? { dy: -0.42 * q * amt } : y === 'popp' ? { s: 1 + 0.26 * q * amt } : { r: 360 * ss(v) * (amt > 0.3 ? 1 : 0) }, b, U, () => {}, src); });
  }
  // the library moves for pictures, as a whole or piece by piece; I is the way in, O the way out
  function library(ctx, l, img, w, h, t, k, D) {
    const m = l.mo, I = m.in && m.in.type === 'mv' ? m.in : null, O = m.out && m.out.type === 'mv' ? m.out : null, blur = v => { if (hasFilter) ctx.filter = v > 0.25 ? `blur(${(v * k).toFixed(2)}px)` : 'none'; }, end = I ? I.t0 + I.dur + (I.span || 0) : -1e9;
    const out = O && t > O.t0, Q = out ? O : I && t < end + I.dur * 1.4 ? I : null, bl0 = xb / Math.max(0.2, k) + df;
    const whole = () => { if (m.lp && t > end - 0.05) { const e = ss((t - end) / 0.5) * (O ? 1 - ss((t - O.t0 + 0.35) / 0.35) : 1); if (e > 0.001) { looped(ctx, img, w, h, t, D, k, m.lp, e); return; } } blur(bl0); ctx.drawImage(img, -w / 2, -h / 2, w, h); };
    ctx.save(); if (!Q) { whole(); ctx.restore(); return; }
    if (Q.rv) { const u = (t - Q.t0) / Q.dur; if (!out && u >= 1) whole(); else reveal(ctx, Q.rv, img, w, h, out ? 1 - u : u, t, k); ctx.restore(); return; }
    const M = Moves.LIST[Q.mv]; if (!M) { whole(); ctx.restore(); return; } const amt = Q.a === undefined ? 1 : Q.a, at = i => (out ? Moves.go(M, (t - Q.t0 - i.d) / i.len, i.i, i.n, amt) : Moves.come(M, (t - Q.t0 - i.d) / i.len, i.i, i.n, amt));
    if (Q.by !== 'part') { const v = at({ d: 0, len: Q.dur, i: 0, n: 1 }); if (!out && t > end + Q.dur * 1.3) whole(); else if (v) { if (bl0) v.bl = (v.bl || 0) + bl0 / PU(w, h); moved(ctx, img, w, h, k, v, { x: 0, y: 0, w: 1, h: 1 }, PU(w, h), blur, () => ctx.drawImage(img, -w / 2, -h / 2, w, h), M.clip); } ctx.restore(); return; }
    const P = pieces(img), n = P.length, U = Math.max(P.unit * h, Math.max(w, h) * 0.1), gap = (Q.span || 0) / Math.max(1, Moves.last(n, Q.ord)), src = b => (b.img ? ctx.drawImage(b.img, (b.x - 0.5) * w, (b.y - 0.5) * h, b.w * w, b.h * h) : ctx.drawImage(img, b.x * img.width, b.y * img.height, b.w * img.width, b.h * img.height, (b.x - 0.5) * w, (b.y - 0.5) * h, b.w * w, b.h * h));
    if (!out && t > end + Q.dur * 1.35) { whole(); ctx.restore(); return; }
    P.forEach((b, i) => { const v = at({ d: Moves.rank(i, n, Q.ord) * gap, len: Q.dur, i, n }); if (v) moved(ctx, img, w, h, k, v, b, U, blur, src, M.clip); }); ctx.restore();
  }
  function paint(ctx, l, img, w, h, t, k, D) { // k: canvas pixels per unit here
    { const q = l.mo, a = q && q.in, b = q && q.out; if (q && (q.lp || (a && a.type === 'mv') || (b && b.type === 'mv'))) { const go = b && t > b.t0; if (go ? b.type === 'mv' : !a || !a.type || a.type === 'mv' || t > a.t0 + (a.dur || 0) + 1.6) { library(ctx, l, img, w, h, t, k, D); return; } } } // library moves; a Smart PSD entrance still plays its own way in
    const m = l.mo || {}, I = m.in || {}, O = m.out || {}, a0 = ctx.globalAlpha, blur = v => { if (hasFilter) ctx.filter = v > 0.25 ? `blur(${(v * k).toFixed(2)}px)` : 'none'; };
    const text = TEXT.has(I.type);
    if (text) {
      const S = words(img, m.hint), L = S.list, V = m.wave, n = L.length, by = I.unit === 'line', ix = q => by ? q.li : L.indexOf(q), N = by ? S.lines : n, last = I.type === 'solo' ? I.t0 + I.n * I.gap + I.hold + 1.6 : I.type === 'type' ? I.t0 + L.reduce((s, q) => s + q.ch.length, 0) * I.gap + 1.5 : I.t0 + (N - 1) * I.gap + I.dur * 1.25 + (I.tail || 0), lo = O.t0 === undefined ? 1e9 : O.t0;
      const chars = I.type === 'type' ? L.reduce((s, q) => s + q.ch.length, 0) : 0;
      if (t >= last && t <= lo) {
        if (!V || t < V.t0 || t > V.t0 + V.gap * N + 1.1) { ctx.drawImage(img, -w / 2, -h / 2, w, h); return; }
        for (const q of L) { const v = t - V.t0 - ix(q) * V.gap, b = v > 0 ? Math.exp(-v * 5) * Math.sin(v * 11) : 0, cx = (q.cx - 0.5) * w, cy = (q.cy - 0.5) * h; ctx.save(); ctx.translate(cx, cy - b * q.ih * h * V.a * 1.6); ctx.scale(1 + b * V.a, 1 + b * V.a); ctx.translate(-cx, -cy); ctx.drawImage(img, q.x * img.width, q.y * img.height, q.w * img.width, q.h * img.height, (q.x - 0.5) * w, (q.y - 0.5) * h, q.w * w, q.h * h); ctx.restore(); }
        return;
      }
      if (I.type === 'type' && t <= lo) { // letters typed one by one behind a caret
        let left = Math.floor((t - I.t0) / I.gap); if (left < 0) return; const done = left >= chars; let end = null;
        for (const q of L) { if (left <= 0) break; const m = Math.min(left, q.ch.length), x1 = q.ch[m - 1], x0 = q.x; left -= m; ctx.drawImage(img, x0 * img.width, q.y * img.height, (x1 - x0) * img.width, q.h * img.height, (x0 - 0.5) * w, (q.y - 0.5) * h, (x1 - x0) * w, q.h * h); end = [m === q.ch.length ? q.r : x1, q]; }
        const q = end ? end[1] : L[0], lh = Math.min(q.ih * h, h), x = ((end ? end[0] : L[0].x) - 0.5) * w + (done ? lh * 0.1 : lh * 0.04), blink = !done || Math.floor((t - I.t0 - chars * I.gap) / 0.32) % 2 === 0; if (blink) { ctx.save(); ctx.globalAlpha = a0; ctx.fillStyle = tone(img); ctx.fillRect(x, (q.cy - 0.5) * h - lh * 0.56, Math.max(1.5, lh * 0.075), lh * 1.12); ctx.restore(); }
        return;
      }
      if (I.type === 'block' && t <= lo) { // a solid bar sweeps along each line and leaves the words behind it
        for (let li = 0; li < S.lines; li++) {
          const G = L.filter(q => q.li === li); if (!G.length) continue; const u = clamp((t - I.t0 - li * I.gap) / I.dur); if (u <= 0) continue;
          const x0 = Math.min(...G.map(q => q.l)), x1 = Math.max(...G.map(q => q.r)), q = G[0], X0 = (x0 - 0.5) * w, W = (x1 - x0) * w, lh = q.ih * h, y0 = (q.cy - 0.5) * h - lh * 0.6, a = eio(u / 0.5), b = eio((u - 0.46) / 0.54);
          if (b > 0) { ctx.save(); ctx.beginPath(); ctx.rect(X0 - lh, y0 - lh * 0.4, lh + W * b, lh * 2); ctx.clip(); for (const g of G) ctx.drawImage(img, g.x * img.width, g.y * img.height, g.w * img.width, g.h * img.height, (g.x - 0.5) * w, (g.y - 0.5) * h, g.w * w, g.h * h); ctx.restore(); }
          if (b < 1) { ctx.save(); ctx.fillStyle = I.col || tone(img); ctx.fillRect(X0 + W * b, y0, W * (a - b), lh * 1.2); ctx.restore(); }
        }
        return;
      }
      if (I.type === 'solo' && t <= lo) {
        const C = I.c, tl = I.t0 + I.n * I.gap, ap = (z, cx, cy, tx, ty) => { ctx.translate(tx, ty); ctx.scale(z, z); ctx.translate(-cx, -cy); };
        if (t < tl) { const i = Math.floor((t - I.t0) / I.gap) - I.i0; if (t < I.t0 || i < 0 || i >= n) return; const q = L[i], v = t - I.t0 - (I.i0 + i) * I.gap, z = Math.min(I.zm, I.fw * 0.84 / (q.w * w), I.fh * 0.3 / (q.ih * h)) * (1 + 0.1 * (1 - spr(v, 26, 0.55)) + 0.05 * v / I.gap); ctx.save(); ap(z, (q.cx - 0.5) * w, (q.cy - 0.5) * h, C.x, C.y); ctx.drawImage(img, q.x * img.width, q.y * img.height, q.w * img.width, q.h * img.height, (q.x - 0.5) * w, (q.y - 0.5) * h, q.w * w, q.h * h); ctx.restore(); return; }
        const v = t - tl, e = spr(v - I.hold, 9, 0.86), z = lerp(I.zf * (1 + 0.07 * (1 - spr(v, 20, 0.6))), 1, e), tx = lerp(C.x, I.u.x, e), ty = lerp(C.y, I.u.y, e); ctx.save(); ap(z, I.u.x, I.u.y, tx, ty); ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore(); return;
      }
      const ZM = /^(stomp|pop|dolly|rush|glow|elastic|track)$/.test(I.type), box = by && ZM ? Array.from({ length: S.lines }, (_, li) => { const G = L.filter(q => q.li === li), a = Math.min(...G.map(q => q.l)), b = Math.max(...G.map(q => q.r)), v = G[0] || { cy: 0.5, ih: 1 }; return { cx: (a + b) / 2, l: a, r: b, cy: v.cy, ih: v.ih }; }) : null; // words that move as one line are kept whole as one line
      const far = /^(slide|echo|glide)$/.test(I.type) && pg ? Array.from({ length: S.lines }, (_, li) => { // a line slides only as far as there is page beside it
        const G = L.filter(q => q.li === li); if (!G.length) return null; const v = G[0], go = { slide: 2.4, echo: 3.4, glide: 3 }[I.type] * v.ih * h * (I.dir || (I.type === 'glide' ? 1 : -1)), M = pg.M, c = (Math.min(...G.map(q => q.l)) + Math.max(...G.map(q => q.r))) / 2, hw = (Math.max(...G.map(q => q.r)) - Math.min(...G.map(q => q.l))) * w / 2 * Math.abs(M[0]), X = pg.x + M[0] * (c - 0.5) * w + M[2] * (v.cy - 0.5) * h, room = f => Math.max(0, M[0] * go * f > 0 ? pg.W - X - hw : X - hw); return [1, -1].map(f => clamp(room(f) / Math.max(1, Math.abs(M[0] * go)), 0.16, 1)); }) : null;
      for (const q of L) {
        const i = ix(q), dt = t - I.t0 - i * I.gap, u = clamp(dt / I.dur); if (u <= 0) continue;
        const e = eo(u), sp = spr(dt, I.w || 14, I.z || 0.55), ou = t > lo ? clamp((t - lo - (N - 1 - i) * Math.min(O.gap || 0, O.dur * 0.5 / Math.max(1, N))) / (O.dur * 0.62)) : 0, oe = ei(ou); if (ou >= 1) continue;
        const cx = (q.cx - 0.5) * w, cy = (q.cy - 0.5) * h, lh = q.ih * h, way = far && far[q.li] ? far[q.li][0] : 1; let dx = 0, dy = 0, s = 1, r = 0, al = e, bl = 0, clip = false, sk = 0, sy = 1, sx = 1, trail = 0, halo = 0;
        if (I.type === 'blurup') { dy = (1 - e) * lh * 0.38; bl = (1 - e) * Math.min(16, lh * 0.2); }
        else if (I.type === 'stomp') { s = lerp(1.75, 1, sp); al = clamp(u * 3.2); bl = (1 - eo(u * 1.7)) * Math.min(18, lh * 0.2); }
        else if (I.type === 'roll') { dy = (1 - sp) * lh * 1.12; r = (1 - e) * 5; clip = true; al = clamp(u * 6); }
        else if (I.type === 'slide') { dx = (1 - sp) * lh * 2.4 * (I.dir || -1) * way; sk = (1 - e) * 0.28 * (I.dir || -1); al = clamp(u * 3); bl = (1 - e) * lh * 0.12; }
        else if (I.type === 'pop') { s = lerp(0.35, 1, sp); al = clamp(u * 4); }
        else if (I.type === 'dolly') { const p = exo(u), z = lerp(0.06, 1, p); s = z; dx = cx * (z - 1); dy = cy * (z - 1); al = clamp(u * 2.6); bl = (1 - p) * Math.min(20, lh * 0.22); }
        else if (I.type === 'rush') { const p = exo(u), z = lerp(4.4, 1, p) + 0.05 * Math.exp(-Math.max(0, dt - I.dur * 0.55) * 9) * Math.sin(Math.max(0, dt - I.dur * 0.55) * 26); s = z; dx = cx * (z - 1); dy = cy * (z - 1); al = clamp(u * 3.4); bl = (1 - p) * Math.min(30, lh * 0.3); } // from behind the viewer down on to the page
        else if (I.type === 'glow') { s = lerp(1.09, 1, e); dy = (1 - e) * lh * 0.1; al = ss(u * 1.5); bl = (1 - e) * Math.min(18, lh * 0.2); halo = (1 - ss((u - 0.25) / 0.75)) * ss(u * 3); }
        else if (I.type === 'echo') { dx = (1 - sp) * lh * 3.4 * (I.dir || -1) * way; al = clamp(u * 3.4); trail = clamp((1 - u) * 1.5); }
        else if (I.type === 'drop') { const b = bnc(u), v = u < 0.36 ? 0 : Math.exp(-(u - 0.364) * 9) * Math.cos((u - 0.364) * 26); dy = -(1 - b) * lh * (q.li ? 1.05 : 2.3); sy = 1 - 0.2 * v; sx = 1 + 0.1 * v; dy += (1 - sy) * lh * 0.5; al = clamp(u * 7); }
        else if (I.type === 'elastic') { s = lerp(0.05, 1, sp); r = (1 - sp) * -14; al = clamp(u * 6); }
        else if (I.type === 'track') { const p = eo(u); dx = cx * 0.2 * (1 - p); al = ss(u * 1.25); bl = (1 - p) * Math.min(18, lh * 0.2); }
        else if (I.type === 'mask') { dy = (1 - exo(u)) * lh * 1.2; clip = true; al = 1; }
        else if (I.type === 'glide') { const p = exo(u); dx = (1 - p) * lh * 3 * (I.dir || 1) * way; al = ss(u * 2.2); bl = (1 - p) * Math.min(8, lh * 0.08); }
        else if (I.type === 'flipw') { const a = (1 - sp) * 1.72; sy = Math.max(0.01, Math.abs(Math.cos(a))); sx = 1 + 0.2 * Math.sin(Math.max(0, a)); dy = -Math.sin(a) * lh * 0.3; al = clamp(u * 5); }
        if (ou > 0 && I.type === 'mask') dy = -oe * lh * 1.25;
        else if (ou > 0 && (I.type === 'dolly' || I.type === 'rush')) { const z = 1 + oe * 1.6; s = z; dx = cx * (z - 1); dy = cy * (z - 1); al *= 1 - ss(ou * 1.1); bl += oe * Math.min(18, lh * 0.2); }
        else if (ou > 0 && I.type === 'glide') { dx = -oe * lh * 3 * (I.dir || 1) * (far && far[q.li] ? far[q.li][1] : 1); al *= 1 - oe; bl += oe * 6; }
        else if (ou > 0) { al *= 1 - oe; dy -= oe * lh * 0.42; bl += oe * Math.min(14, lh * 0.18); s *= 1 - oe * 0.04; clip = false; }
        if (ZM && pg && (s > 1.001 || I.type === 'track')) { const g = box ? box[q.li] : q, gx = (g.cx - 0.5) * w, gy = (g.cy - 0.5) * h, mid = I.type === 'rush' || I.type === 'dolly' || I.type === 'track', f = I.type === 'track' ? (cx ? dx / cx : 0) : s - 1, ox = mid ? gx * f : dx, oy = mid && I.type !== 'track' ? gy * f : dy, K = keep(gx, gy, (g.r - g.l) * w / 2, g.ih * h * 0.52, { s, dx: ox, dy: oy }), p = K.s / s; dx = gx + K.dx + (cx + dx - gx - ox) * p - cx; dy = gy + K.dy + (cy + dy - gy - oy) * p - cy; s = K.s; }
        ctx.save(); ctx.globalAlpha = a0 * clamp(al);
        if (clip) { ctx.beginPath(); ctx.rect((q.x - 0.5) * w - lh * 0.1, (q.cy - 0.5) * h - lh * 0.66, q.w * w + lh * 0.2, lh * 1.32); ctx.clip(); }
        ctx.translate(cx + dx, cy + dy); if (r) ctx.rotate(r * Math.PI / 180); if (sk) ctx.transform(1, 0, sk, 1, 0, 0); ctx.scale(s * sx, s * sy); ctx.translate(-cx, -cy); blur(bl);
        if (halo > 0.02) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a0 * halo * 0.55; blur(Math.min(26, lh * 0.32)); ctx.drawImage(img, q.x * img.width, q.y * img.height, q.w * img.width, q.h * img.height, (q.x - 0.5) * w, (q.y - 0.5) * h, q.w * w, q.h * h); ctx.restore(); }
        if (trail > 0.02) for (let g = 4; g > 0; g--) { const o = (1 - spr(dt - g * 0.045, I.w || 14, I.z || 0.55)) * lh * 3.4 * (I.dir || -1) * way - dx; ctx.globalAlpha = a0 * trail * 0.34 * (1 - g / 5.5) * clamp((dt - g * 0.045) * 14); ctx.drawImage(img, q.x * img.width, q.y * img.height, q.w * img.width, q.h * img.height, (q.x - 0.5) * w + o, (q.y - 0.5) * h, q.w * w, q.h * h); } if (trail) ctx.globalAlpha = a0 * clamp(al);
        ctx.drawImage(img, q.x * img.width, q.y * img.height, q.w * img.width, q.h * img.height, (q.x - 0.5) * w, (q.y - 0.5) * h, q.w * w, q.h * h); ctx.restore();
      }
      return;
    }
    const u = I.open ? Math.max(1e-4, inU(m, t)) : inU(m, t), ou = clamp(outU(m, t)), oe = ei(ou); if (u <= 0 || (ou >= 1 && !O.keep)) return;
    let bl = xb / Math.max(0.2, k) + df, al = 1; if (I.blur && u < 1) bl += I.blur * (1 - eo((I.lag ? Math.max(0, u - I.lag) / (1 - I.lag) : u) * 1.15)); if (ou > 0) { bl += (O.blur || 0) * oe; al = O.keep ? 1 : 1 - ss(ou); } if (I.fade && u < 1) al *= eo(u * (I.fade === 1 ? 1.4 : I.fade));
    ctx.globalAlpha = a0 * al;
    const src = (g = ctx, M0 = 0) => {
      if (m.tile) { // the backdrop goes on past its edges, mirrored, so the camera never sees where it stops
        const T = ctx.getTransform().inverse(), C = ctx.canvas, P = [[-M0, -M0], [C.width + M0, -M0], [-M0, C.height + M0], [C.width + M0, C.height + M0]].map(([x, y]) => [T.a * x + T.c * y + T.e, T.b * x + T.d * y + T.f]), x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1]));
        for (const gx of [-1, 0, 1]) for (const gy of [-1, 0, 1]) { if ((!gx && !gy) || (gx < 0 && x0 > -w / 2) || (gx > 0 && x1 < w / 2) || (gy < 0 && y0 > -h / 2) || (gy > 0 && y1 < h / 2)) continue; g.save(); g.translate(gx * w, gy * h); const ov = 1 + Math.max(0.004, 3 / Math.max(8, Math.min(w, h) * k)); g.scale(gx ? -ov : ov, gy ? -ov : ov); g.drawImage(img, -w / 2, -h / 2, w, h); g.restore(); }
      }
      g.drawImage(img, -w / 2, -h / 2, w, h);
    };
    const bx = I.box || { x: 0, y: 0, w, h }, rev = ou > 0 && O.rev; // the window is shared by every piece of the same object
    const win = p => { ctx.beginPath(); if ((I.open || I.type) === 'iris') { ctx.arc(bx.x, bx.y, Math.hypot(bx.w, bx.h) / 2 * p * 1.01, 0, 6.2832); return; }
      const n = 7, vert = bx.w > bx.h * 1.6, sw = (vert ? bx.h : bx.w) / n; for (let i = 0; i < n; i++) { const j = I.dir === 'left' ? n - 1 - i : i, e = rev ? p : eio((p * 1.75 - j * 0.75 / (n - 1))), a = (vert ? bx.y - bx.h / 2 : bx.x - bx.w / 2) + i * sw; if (e > 0) vert ? ctx.rect(bx.x - bx.w / 2, a, bx.w, sw * e + 0.6) : ctx.rect(a, bx.y - bx.h / 2, sw * e + 0.6, bx.h); } };
    if (I.open && u < 1.02) { // the backdrop is already there but soft; the sharp picture opens on top of it
      if (I.open === 'glitch') { if (u < 0.75) { glitched(ctx, img, w, h, 0.5 * (1 - u / 0.75), Math.floor(t * 24), k, false); return; } }
      else { const g = 1 + 0.11 * ss(u * 4); ctx.save(); blur(I.soft || 24); ctx.translate(bx.x, bx.y); ctx.scale(g, g); ctx.translate(-bx.x, -bx.y); src(); ctx.restore(); ctx.save(); win(I.open === 'iris' ? eio(u) : clamp(u)); ctx.clip(); src(); ctx.restore(); return; }
    }
    if ((u < 1.02 || rev) && (I.type === 'iris' || I.type === 'blinds')) {
      const p = rev ? 1 - eio(ou) : I.type === 'iris' ? eio(u) : clamp(u); if (p <= 0) return; ctx.globalAlpha = rev ? a0 : a0 * al; ctx.save(); win(p);
      ctx.clip(); const z = rev ? 1 : lerp(1.16, 1, eo(u)); ctx.translate(bx.x, bx.y); ctx.scale(z, z); ctx.translate(-bx.x, -bx.y); src(); ctx.restore(); return;
    }
    if ((u < 1.02 || rev) && I.type === 'rise') { // slides up from behind its own bottom edge
      const e = rev ? ei(ou) : 1 - exo(u), d = I.dir || 'up'; ctx.globalAlpha = a0; ctx.save(); ctx.beginPath(); ctx.rect(bx.x - bx.w / 2 - 1, bx.y - bx.h / 2 - 1, bx.w + 2, bx.h + 2); ctx.clip(); if (d === 'up') ctx.translate(0, e * bx.h * 1.02); else ctx.translate((d === 'left' ? 1 : -1) * e * bx.w * 1.02, 0); src(); ctx.restore(); return;
    }
    if (u < 1.3 && I.type === 'flip') { const a = (1 - spr(t - I.t0, I.w || 11, I.z || 0.6)) * (I.a || 1.9) * (1 - ss((u - 1) / 0.3)); ctx.save(); blur(bl); if (Math.cos(a) > 0) turned(ctx, img, w, h, a * (I.dir || 1), I.vert, bx, k); ctx.restore(); return; }
    if (I.type === 'bar' && u < 1) { const a = eio(u / 0.5), b = eio((u - 0.46) / 0.54), X0 = bx.x - bx.w / 2, Y0 = bx.y - bx.h / 2; ctx.globalAlpha = a0; if (b > 0) { ctx.save(); ctx.beginPath(); ctx.rect(X0, Y0, bx.w * b, bx.h); ctx.clip(); const z = lerp(1.12, 1, eo((u - 0.46) / 0.54)); ctx.translate(bx.x, bx.y); ctx.scale(z, z); ctx.translate(-bx.x, -bx.y); src(); ctx.restore(); } if (b < 1 && I.lead) { ctx.fillStyle = I.col || '#fff'; ctx.fillRect(X0 + bx.w * b, Y0, bx.w * (a - b), bx.h); } return; }
    { let v = 0; if (I.type === 'glitch' && u < 1) v = Math.pow(1 - u, 0.8); if (m.gl && t > m.gl.t0 && t < m.gl.t1) { const q = (t - m.gl.t0) % m.gl.per; if (q < m.gl.dur) v = Math.max(v, m.gl.a * (1 - q / m.gl.dur)); } if (I.type === 'glitch' && ou > 0) v = Math.max(v, 0.25 + ou * 0.75);
      if (v > 0.02) { const sd = Math.floor(t * 24); if (I.type === 'glitch' && u < 0.3 && rnd(sd + 3) < 0.3) return; glitched(ctx, img, w, h, v, sd, k, !!m.hint); return; } }
    if (I.type === 'zoom' && t < I.t0 + 1.3) { const q = spr(t - I.t0, I.w || 15, I.z || 0.55), z = lerp(I.s0 || 0.3, 1, q + (1 - q) * ss((t - I.t0 - 0.9) / 0.4)), g = keep(0, 0, w / 2, h / 2, { s: z, dx: 0, dy: 0 }); ctx.save(); blur(bl); ctx.translate(g.dx, g.dy); ctx.scale(g.s, g.s); src(); ctx.restore(); return; } // pops on its own spot
    if (u < 1.02 && I.type === 'card') { // a small rounded card that opens up to the full picture while the photo settles inside it
      const p = spr(t - I.t0, I.w || 12, I.z || 0.68), q = clamp(p, 0, 1.04), cw = w * lerp(0.34, 1, q), ch = h * lerp(I.pill ? 0.12 : 0.3, 1, I.pill ? spr(t - I.t0 - 0.12, I.w || 12, I.z || 0.68) : q), rad = lerp(Math.min(cw, ch) / 2, 0, eo(u * 1.05 - 0.05)), z = lerp(1.28, 1, eo(u));
      ctx.save(); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-cw / 2, -ch / 2, cw, ch, Math.max(0, Math.min(rad, cw / 2, ch / 2))) : ctx.rect(-cw / 2, -ch / 2, cw, ch); ctx.clip(); blur(bl); ctx.scale(z, z); src(); ctx.restore(); return;
    }
    if (u < 1 && I.type === 'grow') { // a pill or bar that opens from one side or the middle, keeping its round ends
      const p = clamp(spr(t - I.t0, I.w || 14, I.z || 0.6), 0, 1.06), e = Math.min(h, w) / 2, cw = Math.min(w, lerp(Math.min(w, h), w, p)), x0 = I.from === 'left' ? -w / 2 : I.from === 'right' ? w / 2 - cw : -cw / 2, kx = img.width / w, ky = img.height, g = Math.min(e, cw / 2);
      ctx.save(); blur(bl); ctx.scale(lerp(0.6, 1, Math.min(1, p * 1.6)), lerp(0.6, 1, Math.min(1, p * 1.6)));
      ctx.drawImage(img, 0, 0, g * kx, ky, x0, -h / 2, g, h); ctx.drawImage(img, img.width - g * kx, 0, g * kx, ky, x0 + cw - g, -h / 2, g, h); if (cw > g * 2) ctx.drawImage(img, img.width / 2 - (cw / 2 - g) * kx, 0, (cw - 2 * g) * kx, ky, x0 + g - 0.5, -h / 2, cw - 2 * g + 1, h); ctx.restore(); return;
    }
    if (u < 1 && I.type === 'wipe') { // soft-edged reveal
      const q = eio(u), soft = 0.34, c = pad(w * k + 4, h * k + 4), cw = w * k, ch = h * k; c.setTransform(k, 0, 0, k, cw / 2, ch / 2); if (hasFilter && bl > 0.25) c.filter = `blur(${(bl * k).toFixed(2)}px)`; c.drawImage(img, -w / 2, -h / 2, w, h); c.filter = 'none';
      const v = I.dir === 'up' ? [0, h / 2, 0, -h / 2] : I.dir === 'down' ? [0, -h / 2, 0, h / 2] : I.dir === 'left' ? [w / 2, 0, -w / 2, 0] : [-w / 2, 0, w / 2, 0], g = c.createLinearGradient(...v), p = q * (1 + soft); g.addColorStop(clamp(p - soft), '#000'); g.addColorStop(clamp(p), 'rgba(0,0,0,0)'); if (p < 1) g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalCompositeOperation = 'destination-in'; c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h); ctx.drawImage(c.canvas, 0, 0, cw, ch, -w / 2, -h / 2, w, h); depth--; return;
    }
    if (m.tile && hasFilter && bl * k > 0.25) { // the copies are joined first and softened together, or a pale line shows where they meet
      const R = bl * k, M = Math.ceil(R * 3) + 2, cw = ctx.canvas.width, ch = ctx.canvas.height, T = ctx.getTransform(), q = Math.min(1, 7 / R + 0.25), c = pad(Math.ceil((cw + M * 2) * q), Math.ceil((ch + M * 2) * q)); c.setTransform(T.a * q, T.b * q, T.c * q, T.d * q, (T.e + M) * q, (T.f + M) * q); src(c, M);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = `blur(${R.toFixed(2)}px)`; ctx.drawImage(c.canvas, 0, 0, Math.ceil((cw + M * 2) * q), Math.ceil((ch + M * 2) * q), -M, -M, cw + M * 2, ch + M * 2); ctx.restore(); depth--;
    } else { ctx.save(); blur(bl); src(); ctx.restore(); }
    if (m.shine && t > m.shine.t0 && t < m.shine.t0 + m.shine.dur) { // a light passes over it once
      const p = eio((t - m.shine.t0) / m.shine.dur), c = pad(w * k + 4, h * k + 4), cw = w * k, ch = h * k; c.setTransform(k, 0, 0, k, cw / 2, ch / 2); c.drawImage(img, -w / 2, -h / 2, w, h); c.globalCompositeOperation = 'source-in';
      const s = Math.max(w * 0.22, h * 0.5), x0 = lerp(-w / 2 - s * 1.6, w / 2 + s * 1.6, p), g = c.createLinearGradient(x0 - s, -s * 0.4, x0 + s, s * 0.4); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${m.shine.a || 0.5})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h);
      ctx.drawImage(c.canvas, 0, 0, cw, ch, -w / 2, -h / 2, w, h); depth--;
    }
  }
  // studio lights over the finished picture: nearly dark, two flickers, then the room opens from the hero outwards
  function lights(ctx, m, t, D, F) {
    const u = t - m.t0; let v = 0.13, open = 0, glow = 0; // v: light on the hero, open: how far it has spread
    if (u > 0 && u < 0.07) { v = 0.62; open = 0.12; } else if (u > 0.17 && u < 0.27) { v = 0.8; open = 0.25; } else if (u >= 0.4) { const e = eo((u - 0.4) / m.dur); v = lerp(0.35, 1, eo((u - 0.4) / 0.22)); open = e; glow = 0.12 * (1 - eo((u - 0.4) / 0.7)); }
    if (t > m.t1) { const e = eio((t - m.t1) / Math.max(0.05, D - m.t1)); v = lerp(v, 0.13, e); open *= 1 - e; }
    if (open >= 1 && v >= 1 && glow < 0.004) return; const R = Math.hypot(F.W, F.H) * lerp(0.42, 2.6, open), d = a => `rgba(3,4,8,${clamp(1 - a).toFixed(3)})`, g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, R);
    g.addColorStop(0, d(v)); g.addColorStop(0.35, d(v * lerp(0.75, 1, open))); g.addColorStop(1, d(lerp(0.03, 1, clamp(open * 1.6 - 0.6)))); ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = g; ctx.fillRect(-F.W, -F.H, F.W * 3, F.H * 3); if (glow > 0.004) { ctx.fillStyle = `rgba(255,255,255,${glow.toFixed(3)})`; ctx.fillRect(-F.W, -F.H, F.W * 3, F.H * 3); } ctx.restore();
  }
  // the whole layer: movement, motion blur while it travels fast, then the picture
  function draw(ctx, l0, img, t, D, F, k, at, ks) {
    const m0 = synced(l0.mo, ks), l = m0 === l0.mo ? l0 : { ...l0, mo: m0 };
    const mm = l.mo; if (mm && mm.step) t = Math.min(D, Math.floor(t * mm.step + 0.001) / mm.step); ctx.imageSmoothingQuality = 'high'; if (mm && mm.fxB) Scene.fx(ctx, mm.fxB, t, D, F, 'back'); const w = l.w, h = l.w * img.height / img.width, sh = 1 / 60, T1 = place(l, at(t), t, D, F, ks), T0 = mm && mm.step && mm.wob ? turn(T1, mm.wobp || T1, 0, 0, 1 + (rnd(Math.round(t * mm.step) + 40) - 0.5) * 0.008 * mm.wob, (rnd(Math.round(t * mm.step)) - 0.5) * 1.5 * mm.wob) : T1;
    const put = (c, tf, al) => { c.save(); c.globalAlpha *= clamp(tf.o) * al; c.translate(tf.x, tf.y); if (tf.a) c.transform(tf.a[0], tf.a[1], tf.a[2], tf.a[3], 0, 0); if (tf.r) c.rotate(tf.r * Math.PI / 180); c.scale(tf.s, tf.s); df = (tf.bl || 0) / Math.max(0.05, tf.s * (tf.q || 1)); const M = spin(tf.r || 0, tf.s); pg = { x: tf.x, y: tf.y, M: tf.a ? lin(tf.a, M) : M, W: F.W, H: F.H }; paint(c, l, img, w, h, t, k * tf.s * (tf.q || 1), D); pg = null; df = 0; c.restore(); };
    if (mm && mm.echo && mm.in && ((t > mm.in.t0 && t < mm.in.t0 + mm.in.dur + 0.3) || (mm.out && t > mm.out.t0))) for (let g = mm.echo; g > 0; g--) { const tt = t - g * 0.05, q = place(l, at(Math.max(0, tt)), tt, D, F, ks), gap = Math.hypot(q.x - T0.x, q.y - T0.y) + Math.abs(q.s - T0.s) * w * 0.5; if (tt > mm.in.t0 && gap > 3) { ctx.save(); ctx.globalAlpha *= clamp(q.o) * 0.3 * (1 - g / (mm.echo + 1.5)) * clamp(gap / 40); ctx.translate(q.x, q.y); if (q.r) ctx.rotate(q.r * Math.PI / 180); ctx.scale(q.s, q.s); paint(ctx, l, img, w, h, t, k * q.s, D); ctx.restore(); } }
    let N = 1, Ta = T0, Tb = T0;
    if (l.mo && l.mo.mb !== 0) { Ta = place(l, at(Math.max(0, t - sh / 2)), t, D, F, ks); Tb = place(l, at(Math.min(D, t + sh / 2)), t, D, F, ks); const v = (Math.hypot(Tb.x - Ta.x, Tb.y - Ta.y) + Math.abs(Tb.s * (Tb.q || 1) - Ta.s * (Ta.q || 1)) * Math.max(w, h) * 0.5 + Math.abs(Tb.r - Ta.r) * 0.0175 * Math.max(w, h) * 0.5) * k; if (v > 4) { N = Math.min(13, Math.max(3, Math.round(v / 4))); xb = Math.min(12, v / (N - 1) * 0.42); } }
    if (N === 1 || T0.o < 0.02) { xb = 0; put(ctx, T0, 1); }
    else {
      const W = ctx.canvas.width, H = ctx.canvas.height, c = pad(W, H); c.setTransform(ctx.getTransform()); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < N; i++) { const q = i / (N - 1), tf = {}; for (const p of ['x', 'y', 's', 'r', 'o']) tf[p] = lerp(Ta[p], Tb[p], q); if (Ta.a && Tb.a) { tf.a = Ta.a.map((v, j) => lerp(v, Tb.a[j], q)); tf.q = lerp(Ta.q, Tb.q, q); tf.bl = lerp(Ta.bl, Tb.bl, q); } put(c, tf, 1 / N); }
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c.canvas, 0, 0, W, H, 0, 0, W, H); ctx.restore(); depth--; xb = 0;
    }
    if (mm && mm.lights) lights(ctx, mm.lights, t, D, F); if (mm && mm.fxF) Scene.fx(ctx, mm.fxF, t, D, F, 'front');
    return T0;
  }
  // remember which keys start and end the move, so dragging them on the timeline carries the effects along
  function stamp(m, ks) { let i = 0; if (m.in) { i = ks.findIndex(k => Math.abs(k.t - m.in.t0) < 0.02); if (i < 0) for (let j = i = 0; j < ks.length && (!m.fl || j < m.fl); j++) if (Math.abs(ks[j].t - m.in.t0) < Math.abs(ks[i].t - m.in.t0)) i = j; } /* pieces of one object arrive a little before or after their key: they belong to the nearest one on the way in */ if (ks[i + 1] && Math.abs(ks[i + 1].t - ks[i].t) < 0.001) i++; m.kn = ks.length; m.ki = i; m.kt = ks[i].t; m.kd = ks[i + 1] ? ks[i + 1].t - ks[i].t : 1; if (m.out) { m.ko = ks.length - 2; m.kot = ks[m.ko].t; } return m; }
  function synced(m, ks) {
    if (!ks || ks.length !== m.kn) return m; const a = ks[m.ki].t - m.kt, r = ks[m.ki + 1] ? (ks[m.ki + 1].t - ks[m.ki].t) / m.kd : 1, b = m.out ? ks[m.ko].t - m.kot : 0;
    if (Math.abs(a) < 0.002 && Math.abs(b) < 0.002 && Math.abs(r - 1) < 0.01) return m;
    const o = { ...m }, mv = q => q && { ...q, t0: q.t0 + a }; if (m.in) { o.in = { ...m.in, t0: m.kt + a + (m.in.t0 - m.kt) * r, dur: m.in.dur * r, gap: (m.in.gap || 0) * r, span: (m.in.span || 0) * r }; } o.shine = mv(m.shine); o.wave = mv(m.wave); if (m.fly) o.fly = { ...m.fly, t0: m.kt + a + (m.fly.t0 - m.kt) * r, dur: m.fly.dur * r }; o.gl = m.gl && { ...m.gl, t0: m.gl.t0 + a }; o.life = m.life && { ...m.life, t0: m.life.t0 + a, t1: m.life.t1 + b }; o.beat = m.beat && { ...m.beat, t0: m.beat.t0 + a, t1: m.beat.t1 + b }; if (m.out) o.out = { ...m.out, t0: m.out.t0 + b }; return o;
  }
  return { REVEAL, PLOOP, stay, place, pieces, spr, exo, bnc, tone, eo, eio, ss, words, turn, live, draw, stamp };
})();
