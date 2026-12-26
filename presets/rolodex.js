// Rolodex: big soft sheets on a turning axle, like the card file on an old desk. One falls forward, the next one is right behind it.
const LENS = 2500; // a longer lens: calmer perspective, so the next sheet looks over the one in front
//@use lib
// how far round the axle a sheet hangs: 0 is the one in front, 1 the one that has just fallen, -1 the next one
const ROUND = [[-6, -124], [-5, -120], [-4, -112], [-3, -98], [-2, -58], [-1, -5], [0, 36], [1, 104], [2, 146], [3, 168], [4, 178], [5, 182], [6, 184]];
const angleOf = q => { q = clamp(q, -5.999, 5.999); let i = 0; while (ROUND[i + 1][0] <= q) i++; const Y = n => ROUND[clamp(n, 0, 12)][1], a = Y(i), b = Y(i + 1), u = q - ROUND[i][0], m = (Y(i + 1) - Y(i - 1)) / 2, n = (Y(i + 2) - Y(i)) / 2, u2 = u * u, u3 = u2 * u; return ((2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * b + (u3 - u2) * n) * RAD; };
function make(o, v) {
  const N = o.real || o.n, FH = o.FH, sp = o.speed, A = frameSize(o), E = curves(v), tr = 0.86 * sp, hold = o.hold * 0.72 + 0.25, P = hold + tr, D = P * N, H = 900 * FH / FW, hw = 450, r0 = 120 * v.gap;
  const W0 = mul(Ry(v.turn * RAD), Rx(v.tilt * RAD), Rz(v.lean * RAD)), drift = 0.055 * v.drift;
  // where the wheel stands: it creeps on, then falls to the next sheet and settles
  const place_ = t => { const k = floor(t / P), m = t - k * P; if (m < hold) return k + drift * (m / hold - 0.5); const u = m - hold, a = E.GO(seg(u, 0, tr * 0.72)), s = v.bounce > 0.02 ? 0.10 * v.bounce * exp(-7.5 * u / tr) * sin(8.5 * max(0, u / tr - 0.36)) * seg(u, tr * 0.36, tr * 0.42) * (1 - seg(u, tr * 0.9, tr)) : 0; return k + drift * 0.5 + (1 - drift) * a + s; };
  const p_ = t => place_(t), speed = t => (p_(t) - p_(t - 0.035)) / 0.035;
  // fit: the sheet in front fills the page, with room for the next one above it and the fallen one under it
  let S = 1, X = 0, Y = 0; for (let n = 0; n < 7; n++) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [q, w] of [[0, 1], [-1, 0.52], [1, 1]]) { const M = mul(W0, Rx(angleOf(q))); for (const x of [-hw, hw]) for (const h of [r0, r0 + H * (q ? (q < 0 ? 1 : 0.9) : 1)]) { const l = mulv(M, x, -h, 0), s = seen([X + l[0] * S, Y + l[1] * S, 500 + l[2] * S]); if (q === 0 || h > r0) { a = min(a, s[0] * (q ? 0.86 : 1)); b = max(b, s[0] * (q ? 0.86 : 1)); c = min(c, s[1]); d = max(d, s[1]); } } } S *= clamp(min(A.W * 0.90 / (b - a), A.H * 0.90 / (d - c)), 0.5, 2); X -= (a + b) / 2 * 1.3; Y -= (c + d) / 2 * 1.3; }
  S *= v.size; X += v.x * A.W * 0.5; Y += v.y * A.H * 0.5; const paper = rgb(v.paper), edge = rgb(v.paper);
  function cards(t) {
    t = mod(t, D); const p = p_(t), ops = [], k0 = floor(p + 0.5), vel = clamp(speed(t), -1, 7), lag = clamp(speed(t - 0.05), -1, 7), O = [X, Y, 500]; if (ownBack(v)) ops.push({ k: 'bg', c: rgb(v.b1), c2: rgb(v.b2), c3: mixv(rgb(v.b1), [1, 1, 1], 0.6), g1: [-0.15, -0.25, 0.7, 0.35], vig: 0.10 });
    const L = []; for (let j = k0 - 4; j <= k0 + 5; j++) { const q = p - j, f = angleOf(q), near = exp(-q * q * 1.4), b = -v.bend * (0.16 * vel * (0.35 + near) + 0.07 * lag * near) + 0.07 * v.bend * sin(t * 1.3 + j) * near, M = mul(W0, Rx(f)); L.push({ q, j, f, M, b, near }); }
    // from the ones at the back to the one in front
    L.sort((a, b) => abs(b.q - 0.15) - abs(a.q - 0.15)); for (const c of L) {
      const dark = c.q > 0.4 ? lerp(1, 0.80, seg(c.q, 0.4, 2)) : c.q < -0.4 ? lerp(1, 0.90, seg(-c.q, 0.4, 2)) : 1;
      ops.push({ k: 'slab', i: mod(c.j, N), p: O, M: c.M, s: S, hw, H, h0: r0, r: v.round * 300, th: 5, b: [c.b * 0.35, c.b, 0, 0.16 * v.bend * clamp(vel * 0.22, -0.3, 1)], c: paper, c2: edge, back: v.back === 'plain' ? '' : v.back, lit: dark * (1 + 0.13 * c.near), gl: v.gloss, ao: [0.42, -0.05, 0, 0.30 * v.shadow * (c.q < -0.3 ? 1 : c.q > 0.6 ? 0.8 : 0.25)], shine: 0.25 * sin(t * 0.7) });
    }
    ops.push(...cornerLogo(v, A)); return frameOf(ops, p * 2200 * S);
  }
  const windows = Array.from({ length: N }, (_, i) => ({ i, a: mod(i * P - tr * 0.4, D), b: mod(i * P - tr * 0.4, D) + P, open: i * P }));
  return { N: o.n, D, per: P, start: 0, cards, windows, clicks: [], subs: (t, fps, n = 5) => { const m = mod(t, P) - hold; if (m < -0.02) return [t]; if (n > 3 && m > tr * 0.12 && m < tr * 0.5) n = n * 2 + 1; return Array.from({ length: n }, (_, j) => t + j / n * 0.42 / fps); } };
}
const controls = [
  { h: 'Colours' }, looks([['Light grey', '#efefef', '#e2e2e4'], ['Cream', '#f6f0e4', '#e9dcc6'], ['Night', '#17181c', '#08090b'], ['Blue', '#2f6bff', '#1238c4'], ['Lime', '#d4f55a', '#a6d91c'], ['Orange', '#ff7a2f', '#e8481a'], ['Pink', '#ffb3cf', '#ff6fa5'], ['Green', '#1f9d55', '#0c5f33']], ['b1', 'b2']),
  C_('b1', 'Background', '#efefef'), C_('b2', 'Background, lower', '#e2e2e4'), C_('paper', 'Back of the sheets', '#ffffff'),
  { h: 'Sheets' }, R_('round', 'Round corners', 0.3, 0, 0.6, 0.02, pct), R_('bend', 'Softness', 1, 0, 2, 0.05, pct), R_('gap', 'Size of the wheel', 1, 0.2, 2.5, 0.05, pct), R_('gloss', 'Shine', 0.6, 0, 2, 0.05, pct), R_('shadow', 'Shadow', 1, 0, 2, 0.05, pct), P_('back', 'On the back', 'read', [['read', 'The flyer'], ['same', 'Upside down'], ['plain', 'Plain']]),
  ...moves(0.8, 0.5), R_('drift', 'Slow creep', 1, 0, 3, 0.1, pct),
  ...angles([['Normal', 20, 0, 9], ['Straight', 0, 0, 0], ['From the left', 34, 4, 6], ['From the right', -30, 2, -9], ['From above', 14, 24, 5], ['From below', 16, -18, 6]], 20, 0, 9), ...place, ...logoSet('tl'), ...backSet('Only the rolodex'),
];
return { controls, make, stage };
