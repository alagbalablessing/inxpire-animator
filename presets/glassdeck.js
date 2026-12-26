// Glass deck: your flyers as thick glass cards in a long curved deck. It rushes in, slows down so they can be read, one steps out, and it rushes on to the next angle.
const LENS = 2100;
//@use lib
// the angles the deck is seen from: turn, tilt, lean, the direction of the middle of the picture, twist of each card, place of the middle (in pages), and which way it runs
const VIEWS = [
  { turn: 26, tilt: 26, lean: 0, mid: 32, twist: 34, x: 0.02, y: 0.02, way: 1, r: 1.02 },
  { turn: -30, tilt: 30, lean: 0, mid: -52, twist: -36, x: 0.02, y: 0.0, way: -1, r: 1.02 },
  { turn: 12, tilt: -34, lean: 0, mid: 8, twist: 40, x: 0, y: 0.02, way: 1, r: 1.1 },
];
function make(o, v) {
  const N = o.real || o.n, FH = o.FH, sp = o.speed, A = frameSize(o), E = curves(v), H = 900 * FH / FW, hw = 450, per = min(N, 3), C = max(2, ceil(N / per)), V = v.view === 'mix' ? VIEWS : [VIEWS[+v.view || 0]];
  const inn = 0.95 * sp, one = o.hold * 0.62 + 0.42, step = 0.30 * sp, out = 0.62 * sp, hold = per * one + 0.25, P = inn + hold + out, D = P * C, S = min(A.W / 1240, A.H / 1500) * v.size * 0.98, gap = 7.4 * v.gap * RAD, th = 26 * v.thick;
  const shots = Array.from({ length: C }, (_, s) => { const q = V[s % V.length], W = mul(Ry((q.turn + v.turn) * RAD), Rx((q.tilt + v.tilt) * RAD), Rz((q.lean + v.lean) * RAD)), r0 = H * q.r * v.curve, d = q.mid * RAD, m = mulv(W, sin(d) * (r0 + H * 0.52) * S, -cos(d) * (r0 + H * 0.52) * S, 0), z = 760; const c = at(q.x * A.W + v.x * A.W * 0.5, q.y * A.H + v.y * A.H * 0.5, z); return { q, W, r0, O: [c[0] - m[0], c[1] - m[1], c[2] - m[2]] }; });
  // where the deck is along its curve, in cards: a long strip rushes in, then it moves on two cards for every flyer that steps out
  const k1 = clamp(v.snap), INN = bez(lerp(0.30, 0.12, k1), lerp(0.55, 0.66, k1), lerp(0.55, 0.20, k1), 1), from = 34, hero0 = i => inn + 0.02 + i * one;
  const run = m => { let p = -from * (1 - INN(seg(m, 0, inn * 1.3))) + 0.16 * v.drift * (m - inn) + 24 * E.IN(seg(m, inn + hold, P)); for (let i = 1; i < per; i++) p += 2 * E.GO(seg(m, hero0(i) - 0.30 * sp, hero0(i) + 0.36 * sp)); return p; };
  const heroes = s => Array.from({ length: per }, (_, i) => mod(s * per + i, N)), upAt = (m, i) => spr((m - hero0(i)) / sp, 7.6 * E.hz, E.damp(0.74)) * (1 - E.GO(seg(m, hero0(i) + one - 0.36 * sp, hero0(i) + one + 0.12 * sp)));
  // which flyer sits at each place of the deck: never the same one twice in a row
  const deck = Array.from({ length: C }, (_, s) => { const H1 = heroes(s), rest = Array.from({ length: N }, (_, i) => i).filter(i => !H1.includes(i)), pool = rest.length > 1 ? rest : Array.from({ length: N }, (_, i) => i), L = {}; let n = s; for (let k = -21; k <= from + 1; k++) { const h = k <= 0 && k > -2 * per && k % 2 === 0 ? -k / 2 : -1, ahead = k + 1 <= 0 && k + 1 > -2 * per && (k + 1) % 2 === 0 ? H1[-(k + 1) / 2] : -1; if (h >= 0) { L[k] = H1[h]; continue; } for (let q = 0; q < pool.length; q++) { const i = pool[mod(n++, pool.length)]; L[k] = i; if (i !== L[k - 1] && i !== ahead) break; } } return L; });
  const fw = min(A.W * 0.64 / 900, A.H * 0.66 / H) * v.size * v.fSize;
  function cards(t) {
    t = mod(t, D); const s = floor(t / P), m = t - s * P, Z = shots[s], q = Z.q, w = q.way, pos = run(m), ops = [], dark = rgb(v.b1), rimC = rgb(v.rim), acc = rgb(v.glowC), H1 = heroes(s), far_ = [];
    if (ownBack(v)) ops.push({ k: 'bg', c: dark, c2: rgb(v.b2), c3: acc, c4: acc, g1: [0.25 - 0.1 * w, -0.32, 0.55, 0.20 * v.glow], g2: [-0.5 * w, 0.45, 0.5, 0.08 * v.glow], vig: 0.35 });
    const ups = H1.map((_, i) => (v.out === 'off' ? 0 : upAt(m, i))), dim = clamp(max(...ups)) * (v.out === 'full' ? 0.62 : 0.40);
    for (let k = -20; k <= from; k++) {
      const a = k + pos; if (abs(a) > 13.5) continue; const h = k <= 0 && k > -2 * per && k % 2 === 0 ? -k / 2 : -1, u = h < 0 ? 0 : ups[h], f = q.mid * RAD + w * a * gap, M = mul(Z.W, Rz(f), Ry(q.twist * RAD * v.twist)), i = deck[s][k], far = clamp(abs(a) / 9);
      const c = { k: 'slab', i, p: Z.O, M, s: S, hw, H, h0: Z.r0, r: 300 * v.round, th, c: acc, c2: rimC, back: 'same', lit: lerp(1.10, 0.40, far * far) * (1 - dim), gl: v.gloss, lod: 2.2 * far * far, fog: [...dark, 0.55 * far * far], rim: [24 * v.glass, 1], shine: 0.35 * sin(t * 1.1 + a * 0.16) };
      if (u > 0.001) { // it slides straight out between its neighbours first, and only then turns to you
        const full = v.out === 'full', sl = full ? E.SOFT(clamp(u / 0.50)) * 1.04 + max(0, u - 1) : u * 0.40, p1 = add(Z.O, mulv(M, 0, -sl * H * S, 0)); c.p = p1; c.lit = lerp(c.lit, 1.12, clamp(u * 1.6)); c.fog = [...dark, 0.55 * far * far * (1 - clamp(u))]; c.lod *= 1 - clamp(u);
        if (full) { const b = E.SOFT(clamp((u - 0.50) / 0.50)) + (u > 1 ? (u - 1) * 0.7 : 0), M2 = mul(Ry((-13 * w + 4 * sin(t * 1.1)) * RAD), Rx((6 + 3 * sin(t * 0.9)) * RAD), Rz(-3.5 * w * RAD)), ctr = at(v.x * A.W * 0.5, v.y * A.H * 0.5 - 4 * sin(t * 1.4), -150), k2 = clamp(b), Mb = slerpM(M, M2, k2), s2 = lerp(S, fw * (LENS - 150) / LENS, b), mid0 = add(p1, mulv(M, 0, -(Z.r0 + H / 2) * S, 0)), mid = mixv(mid0, ctr, b); mid[2] -= 260 * sin(PI * k2) * S; c.M = Mb; c.s = s2; c.p = mid; delete c.h0; c.solid = 1; }
      }
      (u > 0.001 ? far_ : ops).push(c);
    }
    ops.push(...far_, ...cornerLogo(v, A)); return frameOf(ops, pos * gap * (shots[0].r0 + H * 0.5) * S + 700 * max(...ups) + s * 1e5);
  }
  const windows = []; for (let s = 0; s < C; s++) heroes(s).forEach((i, n) => { if (s * per + n < N) windows.push({ i, a: s * P + inn + n * one, b: s * P + inn + (n + 1) * one, open: s * P + inn + 0.02 + n * one }); });
  if (windows.length) { windows[0].a = 0; for (let n = 1; n < windows.length; n++) windows[n - 1].b = windows[n].a; windows[windows.length - 1].b = D; }
  return { N: o.n, D, per: D / N, start: 0, cards, windows, clicks: [], subs: (t, fps, n = 5) => { const m = mod(t, P), fast = m < inn * 0.7 || m > inn + hold + out * 0.4; if (n > 3 && fast) n = n * 3 - 2; const a = mod(t, P), b = P - a, w = min(0.5 / fps, b * 0.98); return Array.from({ length: n }, (_, j) => t + j / n * w); } };
}
const controls = [
  { h: 'Colours' }, looks([['Night', '#050507', '#121117', '#dfe9ff', '#8f7bff'], ['Blue', '#020713', '#07183d', '#cfe0ff', '#2f7bff'], ['Green', '#020a06', '#06251a', '#d2ffe8', '#17d67a'], ['Gold', '#0a0703', '#241704', '#ffe9bf', '#ffb02e'], ['Red', '#0a0204', '#2a060c', '#ffd9d9', '#ff3347'], ['Pink', '#0b0309', '#2a0a22', '#ffd9f2', '#ff4fb4'], ['White', '#eef1f6', '#d3d9e4', '#ffffff', '#b9c8ff']], ['b1', 'b2', 'rim', 'glowC']),
  C_('b1', 'Background', '#050507'), C_('b2', 'Background, lower', '#121117'), C_('rim', 'Glass colour', '#dfe9ff'), C_('glowC', 'Glow', '#8f7bff'), R_('glow', 'Glow strength', 1, 0, 3, 0.05, pct),
  { h: 'Cards' }, R_('thick', 'Thickness', 1, 0.2, 2.5, 0.05, pct), R_('glass', 'Glass edge', 1, 0, 2, 0.05, pct), R_('round', 'Round corners', 0.2, 0, 0.5, 0.02, pct), R_('gloss', 'Shine', 1, 0, 2, 0.05, pct), R_('gap', 'Space between', 1, 0.6, 1.8, 0.02, pct), R_('curve', 'Curve', 1, 0.6, 2, 0.02, pct), R_('twist', 'Show more of each', 1, 0.5, 1.6, 0.02, pct),
  ...moves(0.8, 0.5), R_('drift', 'Slow drift', 1, 0, 3, 0.1, pct),
  { h: 'Your flyers' }, P_('out', 'One comes out', 'full', [['full', 'To the front'], ['peek', 'A little'], ['off', 'Off']]), R_('fSize', 'Flyer size', 1, 0.5, 1.4, 0.02, pct),
  { h: 'Camera angle' }, P_('view', 'Angle', 'mix', [['mix', 'Changes'], ['0', 'One'], ['1', 'Two'], ['2', 'Three']]), R_('turn', 'Turn', 0, -40, 40, 1, deg), R_('tilt', 'Tilt', 0, -40, 40, 1, deg), R_('lean', 'Lean', 0, -60, 60, 1, deg),
  ...place, ...logoSet('off'), ...backSet('Only the cards'),
];
return { controls, make, stage };
