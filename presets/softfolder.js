// Soft folder: a folder made of bendy plastic. The mouse pulls the front down, it curls over like a real sheet, and the flyers rise out of it.
const LENS = 2300;
//@use mousegl
//@use lib
//@use mouse
const YB = 380, LOW = 660, UP = 74, BACKH = 790; // the fold is at YB; the front is LOW high on the left and a step higher on the right
const autoN = n => (n <= 6 ? max(1, n) : clamp(ceil(n / 2), 4, 7));
// the front one first: to the side, how far out, how much it leans
const fanOf = n => { const X = [0, 0, 84, 120, 142, 160, 172, 184][n], A = [0, 0, 0.17, 0.32, 0.41, 0.48, 0.53, 0.58][n], drop = [0, 0, 60, 150, 215, 260, 290, 315][n], L = Array.from({ length: n }, (_, i) => (n < 2 ? 0 : -1 + 2 * i / (n - 1))); return L.sort((a, b) => abs(a) - abs(b) || a - b).map(u => [u * X, 1 - drop / 700 * u * u, u * A - 0.03]); };
function make(o, v) {
  const real = o.real || o.n, FH = o.FH, sp = o.speed, A = frameSize(o), E = curves(v), q0 = min(real, +v.per || autoN(real)), C = max(1, ceil(real / q0)), fan = fanOf(q0), hasM = v.mouse !== 'off';
  const c1 = 0.74 * sp, op = c1 + 0.03 * sp, En = 1.95 * sp + o.hold, c2 = En + 0.62 * sp, cl = c2 + 0.05 * sp, P = c2 + 1.34 * sp, D = P * C, soft = v.soft;
  const f0 = min(640 / 900, 745 / FH), grow = 1.20 * v.fSize * [0, 1.12, 1.06, 1, 0.97, 0.93, 0.9, 0.87][q0], HF = FH * f0, back = (x, a) => x * x * ((a + 1) * x - a);
  const camOf = a => mul(Ry(v.turn * RAD * a), Rx(v.tilt * RAD * a), Rz(v.lean * RAD * a)), flapB = (f, late) => [0.16 * f, 1.18 * f * lerp(0.75, 1.12, soft / 2 + 0.25), 1.15 * late * soft, 0.05 * f * soft];
  // the state of the folder at moment m
  let S = min(A.W / 1120, A.H / 1500), XO = 0, YO = 0;
  function body(m) {
    const tt = (m - op) / sp, shut = E.IN(seg(m, cl + 0.16 * sp, cl + 0.50 * sp)), swing = E.GO(seg(m, cl + 0.02 * sp, cl + 0.64 * sp)), a = spr(tt, 7.6 * E.hz, E.damp(0.72)) * (1 - swing), f = spr(tt, 9.6 * E.hz, E.damp(0.48)) * (1 - shut), late = spr(tt - 0.07, 8.6 * E.hz, E.damp(0.40)) * (1 - E.IN(seg(m, cl + 0.10 * sp, cl + 0.42 * sp)));
    const press = c => E.IN(seg(m, c - 0.07 * sp, c)) * (1 - E.OUT(seg(m, c + 0.03 * sp, c + 0.3 * sp))), pr = hasM ? press(c1) + press(c2) : 0, live = E.SOFT(seg(m, op + 0.5 * sp, op + 1.3 * sp)) * (1 - E.SOFT(seg(m, En - 0.1 * sp, c2 + 0.2 * sp))), near = E.GO(seg(m, 0.16 * sp, c1 - 0.04 * sp)) * (1 - E.OUT(seg(m, op, op + 0.3 * sp)));
    const land = cl + 0.50 * sp, th = (m - land) / sp, thud = th > 0 ? exp(-6 * th) * sin(14 * th) * (1 - E.SOFT(seg(m, P - 0.24 * sp, P))) : 0, M = mul(camOf(lerp(0.45, 1, a)), Ry(-0.07 * near + 0.05 * live * sin(tt * 1.1)), Rx(0.05 * near + 0.09 * pr - 0.07 * thud + 0.02 * live * sin(tt * 0.9 + 1)), Rz(0.022 * live * sin(tt * 0.8) + 0.02 * thud));
    const zs = lerp(1.14, 1, a) * (1 - 0.04 * pr - 0.04 * thud) * v.size, p = [v.x * A.W * 0.5 + XO * lerp(0.55, 1, a) * S, v.y * A.H * 0.5 + (YO * a + 24 * thud - 9 * live * sin(tt * 1.25)) * S + (1 - a) * 0.02 * A.H, 60 * pr], wob = 0.10 * live * sin(tt * 1.7);
    return { M, p, S: S * zs, a, f, late, live, pr, tt, thud, fb: flapB(f + 0.4 * max(0, thud) + wob * 0.25, late + 0.5 * max(0, thud) + wob), fr: 0.035 + 0.20 * f - 0.03 * pr };
  }
  const local = (B, x, y, z) => { const w = mulv(B.M, x, y, z); return [B.p[0] + w[0] * B.S, B.p[1] + w[1] * B.S, B.p[2] + w[2] * B.S]; };
  // the front sheet of the folder: a point of it (x across, h up along the sheet), and how the sheet lies there
  const flapM = B => mul(B.M, Rx(B.fr)), flapAt = (B, x, h) => { const s = h / LOW, g = clamp((x / 500 + 0.25) / 1.25), g2 = g * g * (3 - 2 * g), [y, z, a] = bendAt(LOW, B.fb, s, g2), w = mulv(flapM(B), x, -y, -z), o0 = local(B, 0, YB, -34); return { p: [o0[0] + w[0] * B.S, o0[1] + w[1] * B.S, o0[2] + w[2] * B.S], M: mul(flapM(B), Rx(a)) }; };
  // the flyers lie on each other like a real pile: all of them on ONE bent surface, each in its own layer. That way they can never go into each other
  function sheet(B, m, q, k) {
    const c = fan[q], side = abs(c[0]) / 184, gone = back(E.IN(seg(m, cl, cl + 0.40 * sp)), 0.8), up = spr((m - op - 0.10 * sp - 0.02 * q * sp) / sp, 8.6 * E.hz, E.damp(0.62)) * (1 - gone), sd = spr((m - op - (0.24 + 0.07 * side) * sp) / sp, 8.6 * E.hz, E.damp(0.60)) * (1 - back(E.GO(seg(m, cl - 0.14 * sp, cl + 0.16 * sp)), 0.6)), w = B.live * (q ? 1 : 0.7);
    const s = f0 * lerp(1, grow, clamp(up)), u0 = lerp(8, max(8, LOW * 0.60 * v.fUp + 40), up) * lerp(1, c[1], sd) + 6 * w * sin(B.tt * 1.3 + q * 1.7), lean = c[2] * v.fSpread * sd + 0.012 * w * sin(B.tt * 1.1 + q), x = c[0] * v.fSpread * sd + 4 * w * sin(B.tt * 1.0 + q * 2), f = max(0, B.f) * 0.20 * soft;
    return { k: 'slab', i: mod(q0 * k + q, real), p: local(B, 0, YB, 0), M: mul(B.M, Rx(B.fr * 0.10)), s: B.S, hw: 450, H: FH, h0: 0, r: v.round * 300, th: 3, pre: [cos(lean), sin(lean), x, u0], lay: [s, LOW, -6 - 15 * q], b: [0.10 * f, 1.18 * f, min(1.3, 0.62 * v.curl * soft) * clamp(sd) * clamp(B.f) * (1 + 0.22 * B.live * sin(B.tt * 1.4)), 0], c: [1, 1, 1], c2: [0.95, 0.95, 0.96], back: 'same', gl: 0.7, lit: 1.03 - 0.03 * q, ao: [0.34, 0.0, 0, 0.30], shine: 0.2 * sin(m) };
  }
  const shadowOf = d => ({ ...d, k: 'slab', m: 5, i: -1, th: 0, hw: d.hw + 60, H: d.H + 120, pre: [d.pre[0], d.pre[1], d.pre[2] - d.lay[0] * d.pre[1] * 60 + 5, d.pre[3] - d.lay[0] * d.pre[0] * 60 - 10], lay: [d.lay[0], d.lay[1], d.lay[2] - 6], c: [0, 0, 0.02], a: 0.42 * v.shadow * clamp((d.pre[3] - 90) / 160), rim: [72, 0], r: 60, ao: [0, 1, 0, 0] });
  // fit: open, everything stays inside the page
  { const m = En - 0.2 * sp, keep = v.size; for (let n = 0; n < 7; n++) { const B = body(m); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; const see = p => { const s = seen(p); a = min(a, s[0]); b = max(b, s[0]); c = min(c, s[1]); d = max(d, s[1]); }; for (const x of [-500, 500]) { see(local(B, x, YB, 0)); see(local(B, x, YB - BACKH, 30)); for (const h of [300, LOW]) see(flapAt(B, x, h).p); } for (let q = 0; q < q0; q++) { const c_ = sheet(B, m, q, 0); for (const x of [-450, 450]) for (const h of [0.5, 1]) { const [X, y, z] = pileAt(c_.b, c_.pre, c_.lay, x, h * FH), w = mulv(c_.M, X, -y, -z); see([c_.p[0] + w[0] * c_.s, c_.p[1] + w[1] * c_.s, c_.p[2] + w[2] * c_.s]); } } const cx = (a + b) / 2 - v.x * A.W * 0.5, cy = (c + d) / 2 - v.y * A.H * 0.5; XO -= cx / (S * keep); YO -= cy / (S * keep); if (n < 6) S *= clamp(min(A.W * 0.88 / (b - a), A.H * 0.86 / (d - c)) * keep, 0.6, 1.6); } }
  const ms = 0.60 * v.mouseS * S * v.size, hit = [70, 455], tipAt = (B, off = 20) => { const f = flapAt(B, hit[0], hit[1]), n = mulv(f.M, 0, 0, -1); return { p: add(f.p, n, off * B.S), M: f.M, on: f.p }; };
  // the mouse flies on arcs, touches the front, pulls it down with it, lets go, waits, and comes back to push it shut
  function flight(m, B) {
    const tip = tipAt(B).p, px = A.W / 1000, pt = (Q, x, y, z) => { const s = seen(Q); return at(s[0] + x * px, s[1] + y * px, Q[2] + z); }, rest = at(A.W * 0.33 + v.x * A.W * 0.5, A.H * 0.36 + v.y * A.H * 0.5, -260), look = at(A.W * 0.30 + v.x * A.W * 0.5 + 9 * px * sin(B.tt * 1.2), A.H * 0.33 + v.y * A.H * 0.5 + 9 * px * sin(B.tt * 0.95 + 0.6), -230 + 40 * sin(B.tt * 0.8)), hang = pt(tip, 14, -8, -110), let_ = c1 + 0.17 * sp;
    const jab = c => E.IN(seg(m, c - 0.10 * sp, c));
    if (m < let_) { const u = E.GO(seg(m, 0, c1 - 0.10 * sp)), p = arc(rest, pt(rest, 50, -250, -160), pt(hang, 170, -150, -160), hang, u), j = jab(c1); return mixv(p, tip, j); }
    if (m < En - 0.04 * sp) return arc(tip, pt(tip, 30, 120, -260), pt(look, 160, 90, -120), look, E.OUT(seg(m, let_, c1 + 1.02 * sp)));
    const s2 = c2 + 0.30 * sp; if (m < s2) { const p = arc(look, pt(look, 130, -150, -140), pt(hang, 190, -60, -140), hang, E.GO(seg(m, En - 0.04 * sp, c2 - 0.10 * sp))), j = jab(c2); return mixv(p, tip, j); }
    return arc(tip, pt(tip, 150, -130, -220), pt(rest, 110, -140, -60), rest, E.GO(seg(m, s2, P - 0.03 * sp)));
  }
  function mouseAt(m, B) {
    const e = 0.022 * sp, T = flight(m, B), a = max(0, m - e), b = min(P - 1e-4, m + e), Q = flight(a, body(a)), Z = flight(b, body(b)), k = 0.62 / ((b - a) / sp * 1000 * S * 1.2), vx = clamp((Z[0] - Q[0]) * k, -1, 1), vy = clamp((Z[1] - Q[1]) * k, -1, 1), vz = clamp((Z[2] - Q[2]) * k, -1, 1), g = v.m3d, tch = clamp(B.pr), L = B.live, tip = tipAt(B, 0), away = clamp((hypot(...add(T, tip.p, -1)) - 25 * S) / (300 * S));
    const R = mul(Ry(g * (0.40 + 0.36 * vx - 0.08 * tch + 0.16 * L * sin(B.tt * 0.9))), Rx(g * (-0.44 - 0.34 * vy + 0.22 * vz - 0.24 * tch + 0.13 * L * sin(B.tt * 1.2 + 0.7))), Rz(-0.10 + g * (0.26 * vx + 0.10 * L * sin(B.tt * 0.7 + 2)))); return { k: 'mouse', t0: 'over', T, R, s: ms, on: 1 - away, c: v.mouseC, kind: v.mouse };
  }
  function cards(t) {
    t = mod(t, D); const k = floor(t / P), m = t - k * P, B = body(m), ops = [], y1 = rgb(v.c1), y2 = rgb(v.c2); if (ownBack(v)) ops.push({ k: 'bg', ang: 0.25, c: rgb(v.b1), c2: rgb(v.b2), c3: mixv(rgb(v.b2), [1, 1, 1], 0.6), g1: [0.05, 0.02, 0.6, 0.30 * v.glow], vig: 0.10 });
    if (v.shadow > 0) { const g = local(B, 20, YB + 10, 260), k3 = rgb(v.b1).map(x => x * 0.22), Z = B.M; ops.push({ k: 'glow', p: g, M: [Z[0] * 1.25, Z[1] * 0.62, Z[2], Z[3] * 1.25, Z[4] * 0.62, Z[5], Z[6] * 1.25, Z[7] * 0.62, Z[8]], s: B.S * 820, a: 0.55 * v.shadow, c: k3, c2: k3 }); }
    ops.push({ k: 'slab', m: 1, p: local(B, 0, YB, 14 + 15 * q0 + 10), M: mul(B.M, Rx(-0.05 - 0.05 * B.a)), s: B.S, hw: 500, H: BACKH, h0: 0, r: 46, th: 12, b: [0, 0, 0, 0.001], c: y1.map(x => x * 0.93), c2: mixv(y1, y2, 0.55), gl: 0.5, ao: [0.85, 0, 0, 0.45 * B.a] });
    for (let q = q0 - 1; q >= 0; q--) { const d = sheet(B, m, q, k); if (v.shadow > 0) ops.push(shadowOf(d)); ops.push(d); }
    const lo = v.logoP === 'left' ? -1 : v.logoP === 'right' ? 1 : 0; ops.push({ k: 'slab', m: 1, p: local(B, 0, YB, -34), M: flapM(B), s: B.S, hw: 500, H: LOW, h0: 0, r: 46, th: 9, b: B.fb, w: [-UP, -90, 40, 0], c: y1, c2: y2, gl: 0.9, shine: 0.25 * B.f, logo: v.logoC === 'off' ? null : [lo, lo ? -1 : 0.42, 84 * v.logoS, 620] });
    const Mo = hasM ? mouseAt(m, B) : null; if (Mo) ops.push(Mo); const s = Mo ? seen(Mo.T) : [0, 0]; return frameOf(ops, 1).map(c => ({ ...c, dx: s[0], thT: s[1], tiltX: B.fb[1] * 1.2 + v.tilt * RAD * B.a, tiltY: v.turn * RAD * B.a, rollV: 900 * spr((m - op) / sp, 8, 0.7) * (1 - E.IN(seg(m, cl, cl + 0.4 * sp))) }));
  }
  const windows = Array.from({ length: real }, (_, i) => { const c = floor(i / q0), q = i % q0, n = min(q0, real - c * q0), L = P / n; return { i, a: c * P + q * L, b: c * P + q * L + L, open: c * P + op + 0.25 * sp + q * 0.05 }; }), still = m => m > op + 1.9 * sp && m < En - 0.05 * sp, ks = Array.from({ length: C }, (_, c) => c * P);
  return { N: o.n, D, per: P / q0, start: 0, cards, windows, clicks: hasM ? ks.flatMap(k => [{ t: k + c1 - 0.02, g: 1 }, { t: k + c2 - 0.02, g: 0.8 }]) : [], subs: (t, fps, n = 5) => { const m = mod(t, P); if (still(m)) return [t]; if (n > 3 && ((m > cl && m < cl + 0.55 * sp) || (m > op && m < op + 0.3 * sp) || (m > 0.2 * sp && m < 0.36 * sp))) n = n * 2 + 1; return Array.from({ length: n }, (_, j) => t + j / n * 0.42 / fps); } };
}
const controls = [
  { h: 'Folder' }, looks([['Yellow', '#e9cf12', '#fff6cf', '#6c84ab', '#babdc3'], ['Blue', '#2468ff', '#cfe2ff', '#a9c4e6', '#e6eaf0'], ['Green', '#16a34a', '#d6ffe2', '#7fa08c', '#cfd6d0'], ['Pink', '#ff3f8e', '#ffd9e9', '#c79ab2', '#ecdfe5'], ['Orange', '#ff6a1a', '#ffe1c9', '#a8937f', '#dcd5cc'], ['Red', '#e01e2e', '#ffd5d2', '#8d8f99', '#c9cbd0'], ['Purple', '#7a3cff', '#e7dbff', '#8f86b8', '#d6d2e4'], ['White', '#dfe3ea', '#ffffff', '#7f93b4', '#c9ced6'], ['Black', '#26282d', '#8d929c', '#cfd3da', '#f1f2f4']], ['c1', 'c2', 'b1', 'b2']),
  C_('c1', 'Folder colour', '#e9cf12'), C_('c2', 'Light on it', '#fff6cf'), R_('soft', 'Softness', 1, 0.2, 1.5, 0.05, pct), R_('shadow', 'Shadow', 1, 0, 2, 0.05, pct),
  { h: 'Logo on the folder' }, { t: 'image', k: 'logo', label: 'Logo', brand: 1, tint: 'logoC' }, P_('logoC', 'Colour', 'white', [['white', 'White'], ['black', 'Black'], ['own', 'Its own'], ['off', 'Hide']]), P_('logoP', 'Place', 'left', [['left', 'Left'], ['mid', 'Middle'], ['right', 'Right']]), R_('logoS', 'Logo size', 1, 0.4, 3.5, 0.05, pct),
  ...mouseSet, ...moves(0.8, 0.5),
  { h: 'Your flyers' }, P_('per', 'At a time', 'auto', [['auto', 'Auto'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6'], ['7', '7']]), R_('fSize', 'Flyer size', 1, 0.6, 1.3, 0.02, pct), R_('fSpread', 'Spread', 1, 0.3, 1.6, 0.02, pct), R_('fUp', 'Height', 1, 0.7, 1.3, 0.01, pct), R_('curl', 'Curl', 1, 0, 2.5, 0.05, pct), R_('round', 'Round corners', 0.1, 0, 0.4, 0.02, pct),
  ...angles([['Normal', 16, -6, -7], ['Front', 0, 4, 0], ['From the left', 28, 4, 5], ['From the right', -28, 4, -6], ['From above', 10, 24, -4], ['From below', 12, -20, -5]], 16, -6, -7), ...place,
  { h: 'Background' }, C_('b1', 'Background', '#6c84ab'), C_('b2', 'Background, lower', '#babdc3'), R_('glow', 'Light behind', 1, 0, 2, 0.05, pct), P_('bg', 'Its own background', 'auto', [['auto', 'Auto'], ['own', 'Always'], ['app', 'Never']]), { t: 'back' }, { t: 'solo', k: 'solo', label: 'Only the folder', d: true },
];
return { controls, make, stage };
