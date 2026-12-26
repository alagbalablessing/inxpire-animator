// Time wheel: a big dial with marks and names round its edge. It clicks on by one, and the flyer that arrives at the pointer grows and lights up.
const LENS = 2600;
//@use lib
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
function make(o, v) {
  const N = o.real || o.n, FH = o.FH, sp = o.speed, A = frameSize(o), E = curves(v), tr = 0.80 * sp, hold = o.hold * 0.62 + 0.18, P = hold + tr, D = P * N, ar = FH / FW, left = v.side !== 'right', sd = left ? 1 : -1;
  const names = v.names === 'months' || v.names === 'days', gutter = v.names === 'none' ? 0.075 : names ? 0.225 : 0.135, M_ = min(A.W, A.H * 0.86), tall = A.H / A.W, wide = A.W > A.H * 1.15;
  // the size of the dial: big enough to bend gently through the page, with room for the lit flyer and its neighbours
  const R = max(A.H * 0.66, A.W * 0.52) * v.dial; let wa = min(M_ * 0.60, A.H * 0.54 / ar) * v.fSize, stp = 0.5, wn = 0; const small = 0.44;
  for (let i = 0; i < 30; i++) { wn = wa * small; const r = R - wn, need = wa * ar / 2 + M_ * 0.028, f = a => r * sin(a) - wn * ar / 2 * cos(a); stp = 0.1; while (f(stp) < need && stp < 1.3) stp += 0.01; if ((R - wn / 2) * sin(stp) + wn * ar * 0.38 < A.H / 2 || stp > 1.29 && i > 25) break; wa *= 0.965; }
  const gW = M_ * gutter, block = gW + wa, x0 = (wide ? -wa * 0.46 : -A.W / 2 + max(A.W * 0.05, (A.W - block) * 0.42) + gW), C = [sd * (x0 + R) + v.x * A.W * 0.5, v.y * A.H * 0.5, 0], W = mul(Ry(v.turn * RAD), Rx(v.tilt * RAD), Rz(v.lean * RAD)), sz = v.size, ink = rgb(v.ink), acc = rgb(v.acc), dark = rgb(v.b1), light = lumi(dark) > 0.5;
  const p_ = t => { const k = floor(t / P), m = t - k * P, d = 0.018 * v.drift; if (m < hold) return k + d * (m / hold - 0.5); const u = (m - hold) / tr, a = E.GO(clamp(u / 0.74)), s = 0.09 * v.bounce * exp(-6.5 * u) * sin(9 * max(0, u - 0.40)) * seg(u, 0.4, 0.46) * (1 - seg(u, 0.86, 1)); return k + d * 0.5 + (1 - d) * a + s; };
  const grow = q => { const a = clamp(1 - abs(q) / 0.80); return a * a * (3 - 2 * a); }, put = (r, a, z = 0) => { const q = mulv(W, (-sd * r * cos(a)) * sz, (-r * sin(a) * 1) * sz, z * sz), c0 = mulv(W, sd * (x0 + R) * sz, 0, 0); return [c0[0] + q[0] + v.x * A.W * 0.5, c0[1] + q[1] + v.y * A.H * 0.5, c0[2] + q[2]]; };
  const label = j => (v.names === 'months' ? MONTHS[mod(j + (+v.from || 0), 12)] : v.names === 'days' ? DAYS[mod(j + (+v.from || 0), 7)] : String(mod(j, N) + 1).padStart(2, '0'));
  function cards(t) {
    t = mod(t, D); const p = p_(t), ops = [], vel = clamp((p_(t) - p_(max(0, t - 0.03))) / 0.03, -2, 8); if (ownBack(v)) ops.push({ k: 'bg', c: dark, c2: rgb(v.b2), c3: mixv(ink, acc, 0.15), g1: [-sd * 0.1, 0, 0.62, (light ? 0.03 : 0.13) * v.glow], vig: 0.2 });
    // the marks: four small ones between two names
    const span = ceil(1.25 / stp) + 1, rm = R + M_ * 0.032, marks = 8;
    if (v.marks) for (let i = floor((p - span) * marks); i <= (p + span) * marks; i++) { const q = i / marks - p, a = q * stp, big = mod(i, marks) === 0, on = exp(-q * q * 9), f = clamp(1.15 - abs(a) / 1.05); if (f <= 0.01) continue; const len = M_ * (big ? 0.036 : 0.021) * (1 + 0.25 * on); ops.push({ k: 'bar', p: put(rm + len * 0.5, a, 2), M: mul(W, Rz(sd * a)), s: sz, hw: len / 2, hh: M_ * 0.0017 * (big ? 1.5 : 1), c: mixv(ink, acc, big ? on : on * 0.6), a: f * (big ? 0.7 + 0.3 * on : 0.55) }); }
    const L = []; for (let j = floor(p) - span; j <= ceil(p) + span; j++) L.push({ j, q: j - p }); L.sort((a, b) => abs(b.q) - abs(a.q));
    for (const { j, q } of L) {
      const a = q * stp, g = grow(q), f = clamp(1.22 - abs(a) / 1.15), w = wa * lerp(small, 1, g), M = mul(W, Rz(sd * a), Ry(sd * (0.30 * (1 - g) * v.depth + 0.05 * vel * g * v.depth)), Rx(-0.20 * clamp(q, -1.5, 1.5) * v.depth)); if (f <= 0.01) continue;
      const lit = lerp(lerp(0.30, 0.62, f), 1.05, g), c = put(R - w / 2, a, lerp(120, 0, g) - 30 * g), i = mod(j, N), fade = lerp(0.30, 0, g) + 0.55 * (1 - f) * (1 - g);
      if (g > 0.02 && v.shadow > 0) ops.push({ k: 'shade', p: add(c, mulv(M, 0, w * ar * 0.05, 26)), M, s: sz, hw: w * 0.46, hh: w * ar * 0.46, soft: w * 0.13, a: (light ? 0.42 : 0.75) * g * v.shadow, r: 40 }); if (g > 0.02 && v.glow > 0 && !light) ops.push({ k: 'glow', p: add(c, [0, 0, 60]), s: w * 0.95 * sz, M, c: mixv(ink, acc, 0.4), c2: mixv(ink, acc, 0.4), a: 0.15 * g * v.glow });
      ops.push({ k: 'slab', i, p: c, M, s: sz * w / 900, hw: 450, H: 900 * ar, r: v.round * 300, th: 14, c: ink, c2: light ? [1, 1, 1] : mixv(ink, [1, 1, 1], 0.4), back: 'same', lit: light ? 1.04 : lit, fog: [...dark, light ? fade * 1.1 : fade * 0.5], gl: v.gloss, b: [0.03 * vel * v.depth * 0.4, 0, 0, -0.05 * vel * v.depth * g], shine: 0.2 * sin(t), lod: 0.6 * (1 - g) });
      if (v.names !== 'none') { const on = exp(-q * q * 7); ops.push({ k: 'word', t: label(j), w: on > 0.5 ? 700 : 600, c: v.ink, p: put(rm + M_ * 0.052, a, 1), M: mul(W, Rz(sd * a)), s: sz, h: M_ * (names ? 0.0190 : 0.029) * v.nameS * (1 + 0.24 * on), ax: left ? 1 : 0, a: f * lerp(0.5, 1, on) }); }
    }
    // the pointer
    if (v.point) { const s = M_ * 0.0080, k = 1 + 0.35 * clamp(vel * 0.3, 0, 1); ops.push({ k: 'bar', p: put(R + M_ * 0.017, 0, -8), M: W, s: sz * k, hw: s, hh: s, c: acc, a: 1 }); }
    ops.push(...cornerLogo(v, A)); return frameOf(ops, p * R * stp);
  }
  const windows = Array.from({ length: N }, (_, i) => ({ i, a: mod(i * P - tr * 0.5, D), b: mod(i * P - tr * 0.5, D) + P, open: i * P }));
  return { N: o.n, D, per: P, start: 0, cards, windows, clicks: Array.from({ length: N }, (_, i) => ({ t: mod(i * P - tr * 0.42, D), g: 0.7 })), subs: (t, fps, n = 5) => { const m = mod(t, P) - hold; if (m < -0.02) return [t]; if (n > 3 && m > tr * 0.1 && m < tr * 0.45) n = n * 2 + 1; return Array.from({ length: n }, (_, j) => t + j / n * 0.42 / fps); } };
}
const controls = [
  { h: 'Colours' }, looks([['Black', '#050505', '#0d0d0f', '#ffffff', '#ff3b30'], ['White', '#ffffff', '#eeeff2', '#101114', '#ff3b30'], ['Navy', '#06102c', '#0a1c4a', '#e9f0ff', '#4d8bff'], ['Green', '#04150d', '#062a1a', '#e6fff2', '#2fe58a'], ['Cream', '#f6efe2', '#ebdfc8', '#2a2016', '#e2571e'], ['Purple', '#12071f', '#260c45', '#f3e9ff', '#b46bff'], ['Lime', '#d4f55a', '#b9e01f', '#12160a', '#12160a'], ['Red', '#d6121f', '#a80b16', '#ffffff', '#ffd23f']], ['b1', 'b2', 'ink', 'acc']),
  C_('b1', 'Background', '#050505'), C_('b2', 'Background, lower', '#0d0d0f'), C_('ink', 'Words and marks', '#ffffff'), C_('acc', 'Pointer', '#ff3b30'),
  { h: 'Dial' }, P_('names', 'Names', 'numbers', [['numbers', 'Numbers'], ['months', 'Months'], ['days', 'Days'], ['none', 'Hide']]), P_('from', 'First name', '0', [['0', '1st'], ['1', '2nd'], ['2', '3rd'], ['3', '4th'], ['4', '5th'], ['5', '6th'], ['6', '7th'], ['7', '8th'], ['8', '9th'], ['9', '10th'], ['10', '11th'], ['11', '12th']]), R_('nameS', 'Name size', 1, 0.6, 2, 0.05, pct), { t: 'switch', k: 'marks', label: 'Small marks', d: true }, { t: 'switch', k: 'point', label: 'Pointer', d: true }, P_('side', 'Side', 'left', [['left', 'Left'], ['right', 'Right']]), R_('dial', 'Dial size', 1, 0.7, 2, 0.02, pct),
  { h: 'Flyers' }, R_('fSize', 'Flyer size', 1, 0.6, 1.3, 0.02, pct), R_('round', 'Round corners', 0.12, 0, 0.5, 0.02, pct), R_('depth', '3D depth', 1, 0, 2, 0.05, pct), R_('shadow', 'Shadow', 1, 0, 2, 0.05, pct), R_('glow', 'Glow', 1, 0, 3, 0.05, pct), R_('gloss', 'Shine', 0.6, 0, 2, 0.05, pct),
  ...moves(0.8, 0.5), R_('drift', 'Slow creep', 1, 0, 3, 0.1, pct),
  ...angles([['Flat', 0, 0, 0], ['Like a table', 0, 26, 0], ['From the left', 24, 0, 0], ['From the right', -24, 0, 0], ['Tilted', 14, 10, -6]], 0, 0, 0), ...place, ...logoSet('off'), ...backSet('Only the dial'),
];
return { controls, make, stage };
