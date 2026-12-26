// Promo scenes: a whole advert in one style. Your flyers go through five different scenes, each with its own light and its own way in and out.
const LENS = 1700;
//@use lib
function make(o, v) {
  const N = o.real || o.n, FH = o.FH, sp = o.speed, A = frameSize(o), E = curves(v), ar = FH / FW, k0 = clamp(v.snap), hs = (0.55 + o.hold * 0.28), m_ = min(A.W, A.H * 0.80), wc = min(A.W * 0.62, A.H * 0.60 / ar) * v.fSize, X0 = v.x * A.W * 0.5, Y0 = v.y * A.H * 0.5, Zs = v.size;
  const c1 = rgb(v.c1), c2 = rgb(v.c2), dk = rgb(v.b1), lt = rgb(v.b2), W1 = [1, 1, 1], tint = (c, k) => mixv(lt, c, k), OV = 0.26 * sp, lightish = lumi(lt) > 0.45, step = (0.95 * hs + 0.05) * sp;
  const inn = bez(lerp(0.3, 0.10, k0), lerp(0.6, 0.85, k0), lerp(0.45, 0.18, k0), 1), steps = (m, a, n) => { let q = 0; for (let i = 0; i < n; i++) q += E.GO(seg(m, a + i * step - 0.02, a + i * step + 0.52 * sp)) + 0.06 * v.bounce * exp(-9 * max(0, (m - a - i * step) / sp - 0.34)) * sin(11 * max(0, (m - a - i * step) / sp - 0.34)); return q; };
  const P3 = (x, y, z) => { const p = at(x * Zs + X0, y * Zs + Y0, z); return p; }, slab = (i, p, M, w, q) => ({ k: 'slab', i, p, M, s: w / 900 * Zs, hw: 450, H: FH, r: 300 * v.round, th: 12, c: W1, c2: W1, back: 'same', gl: 0.8 * v.gloss, ...q });
  const drop = (p, M, w, k, q = {}) => ({ k: 'shade', p: add(p, mulv(M, w * 0.03, w * 0.10, w * 0.12)), M, s: Zs, hw: w * 0.45, hh: w * ar * 0.45, soft: w * 0.16, a: k * v.shadow, r: w * 0.05, c: mixv([0, 0, 0], c1, 0.22), ...q });
  const SC = {
    // inside a room whose walls, floor and ceiling are flyers. The next one comes at you from the far end
    room: { n: 1, len: () => 2.35 * hs * sp + 0.35 * sp, bg: () => ({ c: mixv(lt, W1, 0.5), c2: tint(c1, 0.10), c3: c2, g1: [0.1, 0.1, 0.5, 0.10], vig: 0.05 }),
      draw(m, L, F, t, n_) {
        const O = [], e = inn(seg(m, 0, 1.15 * sp)), out = E.IN(seg(m, L - 0.55 * sp, L + OV)), roll = (-62 * (1 - e) + 2.2 * sin(t * 0.9) + 26 * out) * RAD, G = mul(Rz(roll), Ry(0.03 * sin(t * 0.8)), Rx(0.03 * cos(t * 0.7))), hx = A.W * 0.49, hy = A.H * 0.49, push = -90 * m / sp - 1500 * out, z0 = -LENS * 0.52;
        const sS = min(1.72 * hy / FH, 1.8), sF = min(1.70 * hx / FW, 2100 / FH), W = [[-1, 0, Ry(-PI / 2 + 0.05), sS, FW], [1, 0, Ry(PI / 2 - 0.05), sS, FW], [0, 1, Rx(-PI / 2 + 0.04), sF, FH], [0, -1, Rx(PI / 2 - 0.04), sF, FH]];
        W.forEach(([x, y, M, s, d], i) => { const a = 1 - inn(seg(m, 0.07 * i * sp, (0.95 + 0.07 * i) * sp)), r = 1 + 1.2 * a + 0.9 * out, q = mulv(G, x * hx * r, y * hy * r, z0 + d * s / 2 + push + 500 * a); O.push(slab(F[1 + i], [q[0] + X0, q[1] + Y0, q[2]], mul(G, M), s * 900 / Zs, { gl: 0.5, lit: y < 0 ? 1.28 : 1.0, fog: [...tint(c1, 0.12), 0.05], lod: 0.2 })); });
        const g = inn(seg(m, 0.42 * sp, 1.65 * sp)), z = lerp(6200, 900, g) - 160 * max(0, m - 1.0 * sp) - out * (LENS * 0.94 + 900 - 160), M = mul(Rz(roll * 0.4), Ry(0.16 * sin(t * 1.3)), Rx(0.08 * cos(t))), p = P3(0, 0, z); O.unshift({ ...drop(p, M, wc * 1.25, 0.30 * g) }); O.push(slab(F[0], p, M, wc * 1.25)); return O;
      } },
    // cards standing one behind the other in the dark, with light running round their edges. The front one drops away and the next is there
    stack: { n: 3, len: n => 0.72 * sp + (n - 1) * step + 0.95 * hs * sp + 0.25 * sp, bg: t => ({ c: dk, c2: mixv(dk, c1, 0.16), c3: mixv(dk, c2, 0.75), c4: mixv(dk, c1, 0.8), g1: [-0.38 + 0.06 * sin(t), -0.30, 0.42, 0.42 * v.glow], g2: [0.42, 0.28 + 0.05 * cos(t), 0.5, 0.38 * v.glow], vig: 0.45 }),
      draw(m, L, F, t, n_) {
        const O = [], adv = steps(m, 0.72 * sp + 0.62 * step, n_ - 1), out = E.IN(seg(m, L - 0.42 * sp, L + OV)), w = wc * 1.02, h = w * ar;
        const far = []; for (let j = n_ + 2; j >= 0; j--) {
          const q = j - adv, r = 1 - spr((m + 0.05 * sp - 0.045 * (n_ + 2 - j) * sp) / sp, 8.4 * E.hz, E.damp(0.70)), fall = q < 0 ? min(1.4, -q) : 0, bob = 6 * sin(t * 1.2 + j), M = mul(Ry((5 * sin(t * 0.8) - 16 * fall) * RAD), Rx((-7 + 34 * fall) * RAD), Rz((-14 * fall) * RAD)), p = P3(0, A.H * 0.085 - max(0, q) * h * 0.115 + bob + r * A.H * 1.05 + fall * fall * A.H * 1.05 + out * A.H * (1.15 + 0.12 * j), max(0, q) * 250 - fall * 420);
          if (q < -1.3) continue; const f = clamp(max(0, q) / 4.2), a = clamp(1 - f * 0.9), c = slab(F[j], p, M, w, { lit: lerp(1.05, 0.55, f), fog: [...mixv(dk, c1, 0.55), clamp(0.62 * f + 0.10 * clamp(q))], gl: 1.1 * v.gloss, c2: mixv(c2, W1, 0.4), c: c1, th: 18, shine: 0.3 * sin(t * 0.9 + j) }); O.push({ k: 'glow', p: add(p, [0, -h * 0.30, 40]), s: w * 0.95 * Zs, c: c1, c2, a: 0.34 * a * v.glow * (1 - fall) }, c, { k: 'edge', add: 1, p: add(p, mulv(M, 0, 0, -10)), M, s: Zs, hw: w / 2, hh: h / 2, r: w / 3 * v.round, soft: w * 0.020, a: 0.85 * a * v.glow * (1 - 0.5 * fall), c: mixv(c1, c2, 0.5), c2: mixv(c2, W1, 0.6), turn: t * 2.2 + j });
        }
        if (v.stars) for (const [x, y, z, s, a] of [[-0.40, 0.16, -160, 0.145, 0], [0.41, 0.27, -260, 0.10, 1.6], [0.37, -0.36, 260, 0.075, 3]]) { const r = spr((m - 0.35 * sp - 0.1 * a * sp) / sp, 7, E.damp(0.6)) * (1 - out), M = mul(Ry(t * 1.3 + a), Rz(0.2 + 0.2 * sin(t + a))), p = P3(x * A.W, y * A.H + (1 - r) * 200, z); O.push({ k: 'glow', p, s: s * m_ * 1.1 * r * Zs, c: c2, c2, a: 0.4 * v.glow }, { k: 'star', p, M, s: s * m_ * r * Zs, c: c2, c2: mixv(c2, W1, 0.55) }); }
        return O;
      } },
    // flyers at different depths in soft light, one comes forward
    float: { n: 1, len: () => 2.2 * hs * sp + 0.35 * sp, bg: t => ({ ang: 0.5, c: tint(c1, 0.30), c2: tint(c2, 0.30), c3: tint(mixv(c1, [0.75, 0.55, 1], 0.6), 0.45), c4: mixv(lt, W1, 0.7), g1: [0.45 + 0.08 * sin(t), -0.3, 0.55, 0.8], g2: [-0.35, 0.25 + 0.06 * cos(t), 0.5, 0.75] }),
      draw(m, L, F, t, n_) {
        const O = [], out = E.IN(seg(m, L - 0.50 * sp, L + OV)), e = inn(seg(m, 0, 1.2 * sp)), B = [[-0.44, -0.33, 1900, 0.62, 1], [0.46, -0.30, 1500, 0.74, 2], [0.02, -0.52, 2500, 0.55, 3], [-0.52, 0.34, 1250, 0.80, 4], [0.50, 0.40, 1800, 0.70, 5], [-0.05, 0.56, 2300, 0.6, 1], [-0.86, 0.02, 2200, 0.66, 2], [0.88, 0.05, 2300, 0.66, 3]];
        B.sort((a, b) => b[2] - a[2]).forEach(([x, y, z, s, i], n) => { const d = z - 90 * m / sp - out * (2500 + LENS) + (1 - e) * 2600, M = mul(Ry((-10 * x + 5 * sin(t + n)) * RAD), Rx((8 * y + 4 * cos(t * 0.9 + n)) * RAD), Rz(4 * sin(n * 2.1) * RAD)), p = P3(x * A.W, y * A.H - 26 * m / sp + 14 * sin(t * 1.1 + n * 1.3), d), f = clamp((z - 900) / 1900), w = wc * s * (1 + z / LENS); if (d < -LENS * 0.9) return; O.push(drop(p, M, w, 0.26), slab(F[i], p, M, w, { fog: [...tint(c1, 0.26), 0.10 + 0.42 * f], lod: 1.2 + 2.2 * f, gl: 0.4 })); });
        const a = spr((m - 0.28 * sp) / sp, 6.6 * E.hz, E.damp(0.70)), z = lerp(3600, 0, a) - 50 * m / sp - out * (2500 + LENS), M = mul(Ry((-10 + 5 * sin(t * 1.2) + 50 * (1 - a)) * RAD), Rx((5 + 3 * cos(t)) * RAD), Rz((3 - 10 * (1 - a)) * RAD)), p = P3(0, 0, z); if (z > -LENS * 0.93) O.push(drop(p, M, wc * 1.08, 0.42), slab(F[0], p, M, wc * 1.08)); return O;
      } },
    // a row that slides on by one, with long soft shadows on the wall
    shelf: { n: 3, len: n => 0.70 * sp + (n - 1) * step + 0.95 * hs * sp + 0.2 * sp, bg: t => ({ ang: 0.9, c: tint(c2, 0.22), c2: tint(c1, 0.42), c3: mixv(lt, W1, 0.8), c4: tint(mixv(c1, [0.7, 0.5, 1], 0.5), 0.45), g1: [-0.4, -0.35, 0.6, 0.85], g2: [0.4, 0.4, 0.6, 0.6] }),
      draw(m, L, F, t, n_) {
        const O = [], adv = steps(m, 0.70 * sp + 0.62 * step, n_ - 1), out = E.IN(seg(m, L - 0.42 * sp, L + OV)), w = wc * 0.94, gap = w * 1.13, L_ = []; for (let j = -2; j <= n_ + 2; j++) L_.push(j); L_.sort((a, b) => abs(b - adv) - abs(a - adv));
        for (const pass of [0, 1]) for (const j of L_) { const q = j - adv, e = 1 - spr((m - 0.055 * (j + 2) * sp) / sp, 6.8 * E.hz, E.damp(0.74)), on = clamp(1 - abs(q)), g = on * on * (3 - 2 * on), x = q * gap + e * A.W * 1.5 - out * (A.W * 1.5 + gap), M = mul(Ry(clamp(-q * 7 + (out - e) * 26, -40, 40) * RAD), Rx(2 * RAD)), p = P3(x, 5 * sin(t * 1.2 + j), lerp(170, -40, g)), ww = w * lerp(1.0, 1.06, g); if (abs(x) > A.W * 0.5 + w * 1.6) continue;
          if (!pass) for (let n = 0; n < 4; n++) O.push({ k: 'shade', p: add(p, [ww * (0.10 + 0.17 * n), ww * (0.12 + 0.20 * n), 120 + 60 * n]), M, s: Zs, hw: ww * (0.46 - 0.01 * n), hh: ww * ar * (0.46 - 0.01 * n), soft: ww * (0.10 + 0.07 * n), a: (0.24 - 0.05 * n) * v.shadow, r: 60, c: mixv([0, 0, 0.05], c1, 0.35) });
          else O.push(slab(F[mod(j, F.length)], p, M, ww, { lit: lerp(0.93, 1.03, g), fog: [...tint(c1, 0.35), 0.30 * (1 - g)] })); }
        return O;
      } },
    // one flyer with shiny ribbons curling round it
    ribbon: { n: 1, len: () => 2.45 * hs * sp + 0.4 * sp, bg: () => ({ ang: 0.6, c: tint(c1, 0.26), c2: tint(c1, 0.44), c3: mixv(lt, W1, 0.85), c4: mixv(lt, W1, 0.7), g1: [-0.25, 0.30, 0.55, 0.9], g2: [0.4, -0.35, 0.4, 0.6] }),
      draw(m, L, F, t, n_) {
        const O = [], out = E.IN(seg(m, L - 0.55 * sp, L + OV)), a = spr((m - 0.10 * sp) / sp, 6.4 * E.hz, E.damp(0.62)), w = wc * 1.02, h = w * ar, G = mul(Ry((-20 + 70 * (1 - a) + 7 * sin(t * 0.9)) * RAD), Rx((11 + 4 * cos(t * 0.8)) * RAD), Rz((-9 + 24 * (1 - a) - 30 * out) * RAD)), p = P3(0, (1 - a) * A.H * 0.9 - out * A.H * 1.25 + 8 * sin(t * 1.3), 60 + 500 * (1 - a));
        O.push(drop(p, G, w, 0.40, { soft: w * 0.26 }));
        // each ribbon: where it starts, how it is turned, how long and how curled
        if (v.ribbons > 0) [[-0.62, -0.30, 190, [0.55, 0.2, 0.5], 1.55, 4.0, 1], [0.60, -0.44, 220, [-0.6, -0.5, -0.6], 1.6, 4.3, 0], [-0.70, 0.36, 120, [0.4, 0.7, 1.25], 1.7, 3.9, 0], [0.66, 0.20, 150, [0.3, -0.75, -1.2], 1.75, 4.1, 1], [-0.20, 0.72, -190, [0.9, 0.35, 1.75], 1.5, 3.5, 1], [0.30, -0.74, -150, [-0.8, 0.4, -1.4], 1.4, 3.7, 0]].forEach(([x, y, z, R, len, cu, f], n) => {
          const g = inn(seg(m, (0.10 + 0.06 * n) * sp, (1.05 + 0.06 * n) * sp)) * (1 - E.IN(seg(m, L - (0.50 - 0.02 * n) * sp, L + OV * 0.7))); if (g < 0.02) return; const M = mul(G, Rz(R[2] + 0.10 * sin(t * 0.8 + n) + 0.5 * (1 - g)), Ry(R[1] + 0.16 * sin(t * 0.7 + n * 1.7)), Rx(R[0] + 0.12 * cos(t * 0.9 + n))), q = add(p, mulv(G, x * w * Zs, y * h * Zs, z * w / 700 * Zs));
          O.push({ k: 'slab', m: 2, p: q, M, s: Zs, hw: w * 0.075 * v.ribbons, H: w * len * g, h0: 0, r: w * 0.02, th: 3, b: [cu * g * 0.55, cu * g * 0.62, 0.5, 0.35], c: f ? c1 : mixv([0.82, 0.86, 0.92], c2, 0.12), c2: f ? mixv(c1, [0.86, 0.90, 0.96], 0.75) : c1, shine: 0.35 * sin(t * 0.8 + n) });
        });
        O.push(slab(F[0], p, G, w, { gl: 1.2 * v.gloss, shine: 0.4 * sin(t) })); return O;
      } },
  };
  let list = ['room', 'stack', 'float', 'shelf', 'ribbon'].filter(k => v['s_' + k]); if (!list.length) list = ['room']; if (v.order === 'short') list = list.slice(0, 3); const each = list.reduce((a, k) => a + SC[k].n, 0), longs = list.filter(k => SC[k].n > 1).length, rounds = max(1, ceil(N / (each + longs * 2))), T = []; let time = 0, no = 0;
  let left = max(0, N - each * rounds); for (let r = 0; r < rounds; r++) for (const k of list) { let n = SC[k].n; if (n > 1) while (left > 0 && n < 5) { n++; left--; } const L = SC[k].len(n), F = Array.from({ length: 9 }, (_, i) => mod(no + i, N)); T.push({ k, a: time, L, F, no, n }); time += L; no += n; }
  const D = time, one = (s, m, t) => SC[s.k].draw(m, s.L, s.F, t, s.n);
  function cards(t) {
    t = mod(t, D); let i = T.length - 1; while (T[i].a > t) i--; const s = T[i], m = t - s.a, prev = T[mod(i - 1, T.length)], own = ownBack(v), ops = [];
    if (m < OV) { if (own) ops.push({ k: 'bg', ...SC[prev.k].bg(t) }); ops.push(...one(prev, prev.L + m, m + prev.L + prev.a), { k: 'fresh' }); if (own) ops.push({ k: 'bg', ...SC[s.k].bg(t), a: E.SOFT(seg(m, 0, OV * 0.9)) }); } else if (own) ops.push({ k: 'bg', ...SC[s.k].bg(t) });
    ops.push(...one(s, m, t), ...cornerLogo(v, A)); return frameOf(ops, 1);
  }
  const windows = [], seenF = new Set(); for (const s of T) for (let n = 0; n < s.n; n++) { const i = mod(s.no + n, N), a = s.a + (n ? 0.70 * sp + (n - 0.38) * step : 0), b = n === s.n - 1 ? s.a + s.L : s.a + 0.70 * sp + (n + 0.62) * step; if (!seenF.has(i)) { seenF.add(i); windows.push({ i, a, b, open: a + 0.45 * sp }); } }
  // how fast things go at this moment decides how many pictures are mixed for the blur
  const fast = t => { t = mod(t, D); let i = T.length - 1; while (T[i].a > t) i--; const s = T[i], m = t - s.a; if (m < 0.42 * sp || m > s.L - 0.45 * sp) return 2; if (s.n > 1) for (let n = 0; n < s.n - 1; n++) { const a = 0.70 * sp + (n + 0.62) * step; if (m > a && m < a + 0.5 * sp) return 1; } return m < 1.1 * sp ? 1 : 0; };
  const out = { N: o.n, D, per: D / N, start: 0, cards: t => cards(t).map(c => ({ ...c, dx: go(t) })), windows, clicks: [], subs: (t, fps, n = 5) => { const f = fast(t); if (!f) return [t]; if (n > 3 && f === 2) n = n * 2 + 1; return Array.from({ length: n }, (_, j) => t + j / n * 0.42 / fps); } };
  const go = t => { let x = 0; t = mod(t, D); for (const s of T) if (t > s.a) { const m = min(t - s.a, s.L); x += 2600 * inn(seg(m, 0, 1.1 * sp)) + 2600 * E.IN(seg(m, s.L - 0.5 * sp, s.L + OV)) + (s.n > 1 ? 900 * steps(m, 0.70 * sp + 0.62 * step, s.n - 1) : 0) + 60 * m; } return x; };
  return out;
}
const S_ = (k, label) => ({ t: 'switch', k: 's_' + k, label, d: true });
const controls = [
  { h: 'Colours' }, looks([['Blue', '#2f7bff', '#45e0ea', '#030d1f', '#f1f5fb'], ['Purple', '#7a4dff', '#ff8ad8', '#0d0524', '#f6f2ff'], ['Green', '#12b76a', '#b6ff5c', '#02140b', '#f0faf4'], ['Orange', '#ff6a1a', '#ffd04a', '#1a0a02', '#fff6ee'], ['Red', '#f0243c', '#ff9d5c', '#1a0306', '#fff3f2'], ['Pink', '#ff3d97', '#ffb65c', '#1c0413', '#fff2f8'], ['Gold', '#c9962b', '#ffe59a', '#120c02', '#fbf6ea'], ['Black', '#3b4252', '#c9d4e8', '#07080b', '#f2f3f5']], ['c1', 'c2', 'b1', 'b2']),
  C_('c1', 'Main colour', '#2f7bff'), C_('c2', 'Second colour', '#45e0ea'), C_('b1', 'Dark scene', '#030d1f'), C_('b2', 'Light scenes', '#f1f5fb'),
  { h: 'Scenes' }, S_('room', 'Room of flyers'), S_('stack', 'Glowing stack'), S_('float', 'Floating'), S_('shelf', 'Sliding row'), S_('ribbon', 'Ribbons'),
  { h: 'Details' }, R_('fSize', 'Flyer size', 1, 0.6, 1.3, 0.02, pct), R_('round', 'Round corners', 0.14, 0, 0.5, 0.02, pct), R_('glow', 'Glow', 1, 0, 2, 0.05, pct), R_('shadow', 'Shadow', 1, 0, 2, 0.05, pct), R_('ribbons', 'Ribbon width', 1, 0, 2, 0.05, pct), { t: 'switch', k: 'stars', label: 'Glass stars', d: true }, R_('gloss', 'Shine', 1, 0, 2, 0.05, pct),
  ...moves(0.8, 0.5), ...place, ...logoSet('off'), ...backSet('Only the scenes'),
];
return { controls, make, stage };
