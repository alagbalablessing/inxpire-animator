// Hand of cards: your flyers held like playing cards. The front one is thrown out to the side, the hand moves up by one, and it slides back in behind the others.
const LENS = 2300, { pow } = Math;
//@use lib
function make(o, v) {
  const N0 = o.real || o.n, N = N0 * max(1, ceil(4 / N0)), FH = o.FH, sp = o.speed / clamp(v.pace, 0.4, 2.5), A = frameSize(o), E = curves(v), ar = FH / FW, sd = v.side === 'right' ? -1 : 1, up = v.side === 'up';
  const m = min(N, v.seen === 'auto' ? min(6, max(4, ceil(N0 / 2))) : +v.seen), P = o.hold * 0.55 + 1.62 * sp, D = P * N0, S = min(A.W * 0.535 / 900, A.H * lerp(0.52, 0.66, clamp((A.W / A.H - 0.8) / 0.9)) / (900 * ar)) * v.size, w = 900 * S, h = w * ar, gapZ = 26 + 30 * v.thick;
  const W = mul(Ry(v.turn * RAD), Rx(v.tilt * RAD), Rz(v.lean * RAD)), ctr = [v.x * A.W * 0.5 - (up ? 0 : sd * 0.075 * w), v.y * A.H * 0.5, 0];
  // how each place in the hand lies: 0 is the front one. The ones past the last place wait right behind it, a hair apart
  const sl = Array.from({ length: N + 1 }, (_, k) => { const q = min(k, m - 1) / max(1, m - 1), x = clamp(k - m + 1, 0, 3), e = pow(q, 0.82), a = lerp(-24, 10, e) * v.fan + x * 0.35, s = lerp(1, 0.80, q) - min(x, 6) * 0.004; return { x: (lerp(-0.10, 0.42, pow(q, 0.95)) * lerp(0.55, 1, v.fan) * (0.62 + 0.38 * v.fan)) * w + min(x, 6) * 0.6, y: (0.012 - 0.035 * sin(q * PI) + 0.05 * q) * h, z: k * gapZ, a, s }; });
  const box = (c, a, s) => { const k = cos(a * RAD), n = sin(a * RAD), x = w * s / 2, y = h * s / 2; return [[-x, -y], [x, -y], [x, y], [-x, y]].map(([p, q]) => [c[0] + p * k - q * n, c[1] + p * n + q * k]); };
  const apart = (P1, P2, g) => { for (const Q of [P1, P2]) for (let i = 0; i < 2; i++) { const dx = Q[i + 1][0] - Q[i][0], dy = Q[i + 1][1] - Q[i][1], l = hypot(dx, dy), nx = -dy / l, ny = dx / l, a = P1.map(p => p[0] * nx + p[1] * ny), b = P2.map(p => p[0] * nx + p[1] * ny); if (min(...a) > max(...b) + g || min(...b) > max(...a) + g) return true; } return false; };
  // where the thrown card rests: as near as it can be without lying over any card of the hand
  const pa = up ? -8 : -47, dir = up ? [0.10, -1] : [-1, 0.37 * lerp(1, 0.6, clamp(A.W / A.H - 0.8))]; let far = 0.4 * w; const HAND = []; for (let k = 0; k < min(N, m + 1); k++) HAND.push(box([sl[k].x, sl[k].y], sl[k].a, sl[k].s)); if (N > 1) HAND.push(box([sl[1].x * 0.5 + sl[0].x * 0.5, (sl[0].y + sl[1].y) / 2], (sl[0].a + sl[1].a) / 2, 1.02));
  while (far < 4 * w && !HAND.every(b => apart(box([sl[0].x + dir[0] * far, sl[0].y + dir[1] * far], pa, 1), b, 0.02 * w))) far += 0.02 * w; const park = { x: sl[0].x + dir[0] * far, y: sl[0].y + dir[1] * far, a: pa };
  const T1 = 0.50 * sp, tS = 0.46 * sp, tR = 0.80 * sp, T2 = 0.60 * sp, end = sl[N - 1], front = -(gapZ * 2.4 + 0.20 * w * v.bend), rear = gapZ * (N + 1.5), BACK = bez(lerp(0.30, 0.62, clamp(v.snap)), 0, lerp(0.50, 0.12, clamp(v.snap)), 1);
  const close = (s, t) => lerp(s, 1, E.SOFT(seg(t, P - 0.30 * sp, P)));
  const thrown = t => {
    const a = E.GO(seg(t, 0, T1)), cr = 0.045 * w * E.OUT(seg(t, T1 * 0.8, tR)), b0 = seg(t, tR, tR + T2), b = BACK(b0), b2 = close(spr((t - tR - 0.10 * sp) / sp, 7.4 * E.hz, E.damp(0.70)), t);
    if (t < tR) { const lift = sin(PI * a); return { x: lerp(sl[0].x, park.x, a) + dir[0] * cr, y: lerp(sl[0].y, park.y, a) + dir[1] * cr - lift * 0.05 * h * (up ? 0 : 1), z: front * E.OUT(seg(t, 0, 0.10 * sp)), a: lerp(sl[0].a, park.a, E.GO(seg(t, 0.02 * sp, T1 * 1.12))) - 3 * E.OUT(seg(t, T1, tR)), s: 1 + 0.03 * lift, bend: v.bend * (0.55 * sin(PI * seg(t, 0.06 * sp, T1 * 0.95))), v: 1 }; }
    const p0 = [park.x + dir[0] * cr, park.y + dir[1] * cr, 0], p3 = [end.x, end.y, 0], q = up ? arc(p0, [park.x + 0.75 * w, park.y + 0.1 * h, 0], [end.x + 0.62 * w, end.y - 0.30 * h, 0], p3, b) : arc(p0, [sl[0].x - 0.30 * w, sl[0].y + 0.56 * h, 0], [end.x - 0.06 * w, end.y + 0.40 * h, 0], p3, b), k = clamp(b * 1.0);
    const pop = v.swing * sin(PI * E.SOFT(seg(t, tR + T2 * 0.62, tR + T2 * 1.75))); return { x: q[0] + (up ? -1 : 1) * 0.13 * w * pop, y: q[1], z: lerp(rear, end.z, E.SOFT(seg(t, tR + T2 * 1.7, P - 0.02 * sp))), a: lerp(park.a - 3, end.a, b2) + 8 * pop, s: lerp(1, end.s, E.SOFT(k)), bend: -v.bend * 0.35 * sin(PI * b0), v: 1 };
  };
  const held = (k, t) => { const u = close(spr((t - tS - (k - 1) * 0.045 * sp) / sp, 8.6 * E.hz, E.damp(0.66)), t), a = sl[k], b = sl[k - 1], c = clamp(u); return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) - 0.018 * h * sin(PI * c), z: lerp(a.z, b.z, c), a: lerp(a.a, b.a, u), s: lerp(a.s, b.s, u), bend: v.bend * 0.10 * sin(PI * c) }; };
  const c1 = rgb(v.b1), c2 = rgb(v.b2), edge = rgb(v.edge), dark = lumi(c1) < 0.35;
  function cards(t) {
    t = mod(t, D); const n = floor(t / P), t0 = t - n * P, ops = [], sway = sin(2 * PI * t / D * max(1, round(D / 5.2))) * v.drift; if (ownBack(v)) ops.push({ k: 'bg', c: c1, c2, c3: mixv(c1, [1, 1, 1], dark ? 0.16 : 0.9), g1: [-0.10, -0.12, 0.62, 0.55 * v.glow], vig: dark ? 0.25 : 0.05 });
    const L = []; for (let k = 0; k < N; k++) { if (k > m + 3 && k < N) continue; L.push({ i: mod(n + k, N0), k, ...(k ? held(k, t0) : thrown(t0)) }); } L.sort((a, b) => b.z - a.z);
    for (const c of L) {
      const a = (c.a + sway * 0.9 * (1 - 0.6 * (c.k ? 0 : 1))) * RAD, M = mul(W, Rz(sd * a)), sz = c.s, p = add(ctr, mulv(W, sd * c.x + sd * sway * 0.004 * w, c.y, c.z)), q = min(c.k, m) / m, out = c.k === 0 && t0 < tR ? sin(PI * seg(t0, 0, tR)) : 0;
      if (v.shadow > 0) { const lift = c.k ? 0 : c.z < 0 ? 1 : 0; for (const [sf, al, dy, dx] of [[0.050 + 0.05 * lift, 0.34, 0.022 + 0.030 * lift, 0.004], [0.16, 0.20, 0.060, 0.012]]) ops.push({ k: 'shade', p: add(p, mulv(W, dx * w * (1 + lift), dy * h, (gapZ - 12) * 0.8 + 4)), M, s: 1, hw: w * sz / 2 - 0.012 * w, hh: h * sz / 2 - 0.012 * w, soft: w * sf, r: w * v.round * 0.33, c: dark ? [0, 0, 0] : mixv([0, 0, 0], mixv(c2, [0, 0, 0], 0.55), 0.6), a: (dark ? 1.7 : 1) * al * v.shadow }); }
      ops.push({ k: 'slab', i: c.i, p, M, s: S * sz, hw: 450, H: 900 * ar, r: 300 * v.round, th: 7 + 15 * v.thick, c: edge, c2: edge, back: 'same', lit: lerp(1.05, 0.93, q) + 0.03 * out, gl: v.gloss * 0.8, b: abs(c.bend) > 1e-3 ? [c.bend * 0.12, 0, 0, -c.bend * 0.5] : undefined, shine: 0.25 * sin(2 * PI * t / D * 2) + 0.4 * out });
    }
    ops.push(...cornerLogo(v, A)); return frameOf(ops, 900 * E.GO(seg(t0, 0, T1)) + 900 * BACK(seg(t0, tR, tR + T2)) + n * 1e4);
  }
  const lead = 0.45 * sp, windows = Array.from({ length: N0 }, (_, i) => ({ i, a: mod(i * P - P + lead, D), b: mod(i * P - P + lead, D) + P, open: i * P - P + lead + 0.3 * sp })).map(q => (N0 === 1 ? { ...q, a: 0, b: D } : q));
  return { N: o.n, D, per: P, start: 0, cards, windows, clicks: Array.from({ length: N0 }, (_, i) => [{ t: i * P + 0.05 * sp, g: 0.5 }, { t: i * P + tR + T2 * 0.62, g: 0.7 }]).flat(), subs: (t, fps, n = 5) => { const q = mod(t, P); if (q > tR + T2 * 1.8) return [t]; const fast = q > T1 * 0.15 && q < T1 * 0.85 || q > tR + T2 * 0.1 && q < tR + T2 * 0.75; if (n > 3 && fast) n = n * 2 + 3; return Array.from({ length: n }, (_, j) => t + j / n * 0.5 / fps); } };
}
const controls = [
  { h: 'Colours' }, looks([['Mist', '#eceef2', '#d9dce3', '#ffffff'], ['Black', '#111214', '#050506', '#2a2c31'], ['Lime', '#dcfb6a', '#b7df1c', '#ffffff'], ['Blue', '#3d7bff', '#1443c9', '#ffffff'], ['Orange', '#ff8a3d', '#e8500f', '#ffffff'], ['Green', '#1fae6b', '#0a6a3f', '#ffffff'], ['Pink', '#ffc4dc', '#ff8fbd', '#ffffff'], ['Purple', '#7a4dff', '#3d18b8', '#ffffff'], ['Red', '#e3202e', '#9c0a16', '#ffffff'], ['Cream', '#f6eddc', '#e7d6b8', '#ffffff']], ['b1', 'b2', 'edge']),
  C_('b1', 'Background', '#eceef2'), C_('b2', 'Background, lower', '#d9dce3'), C_('edge', 'Card edge', '#ffffff'), R_('glow', 'Light behind', 1, 0, 2, 0.05, pct),
  { h: 'The hand' }, P_('seen', 'Cards in view', 'auto', [['auto', 'Auto'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6'], ['7', '7']]), R_('fan', 'Spread', 1, 0.3, 1.6, 0.02, pct), P_('side', 'Thrown to', 'left', [['left', 'Left'], ['right', 'Right'], ['up', 'Up']]),
  { h: 'Cards' }, R_('round', 'Round corners', 0.22, 0, 0.6, 0.02, pct), R_('thick', 'Thickness', 0.5, 0, 2, 0.05, pct), R_('bend', 'Paper bend', 1, 0, 2, 0.05, pct), R_('shadow', 'Shadow', 1, 0, 2, 0.05, pct), R_('gloss', 'Shine', 0.6, 0, 2, 0.05, pct),
  ...moves(0.8, 0.5), R_('pace', 'Speed', 1, 0.5, 2, 0.05, pct), R_('swing', 'Swing back in', 1, 0, 2, 0.05, pct), R_('drift', 'Slow sway', 1, 0, 3, 0.1, pct),
  ...angles([['Front', 0, 0, 0], ['From the left', 28, 6, 0], ['From the right', -28, 6, 0], ['From below', 0, -26, 0], ['Like a table', 0, 34, 0], ['Tilted', 18, 14, -8]], 0, 0, 0), ...place, ...logoSet('off'), ...backSet('Only the cards'),
];
return { controls, make, stage };
