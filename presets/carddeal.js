// Card deal: an animation style for one design. All layers start in one pile and are dealt out to their places.
const { clamp } = K, HOT = /^(woman|man|person|product)$/;
const controls = [
  { h: 'Pile' },
  { t: 'pick', k: 'at', label: 'Starts from', d: 'mid', opts: [['mid', 'Middle'], ['down', 'Bottom'], ['up', 'Top']] },
  { t: 'range', k: 'size', label: 'Pile size', d: 1, min: 0.5, max: 1.8, step: 0.05, f: 'pct' }, { t: 'range', k: 'mess', label: 'How messy', d: 1, min: 0, max: 2.5, step: 0.05, f: 'pct' },
  { h: 'Dealing' },
  { t: 'range', k: 'pace', label: 'Speed', d: 1, min: 0.5, max: 2, step: 0.05, f: 'pct' }, { t: 'range', k: 'spring', label: 'Bounce', d: 0.5, min: 0, max: 1, step: 0.05, f: 'pct' }, { t: 'range', k: 'spin', label: 'Turn on the way', d: 0.4, min: 0, max: 1.5, step: 0.05, f: 'pct' },
  { t: 'pick', k: 'first', label: 'Comes first', d: 'pic', opts: [['pic', 'Picture'], ['words', 'Words'], ['top', 'Top layer']] },
];
const style = v => ({ bpm: 112, w: 13, z: 0.7, head: 'blurup', body: 'blurup', gap: 0.25, hero: 'float', prod: 'float', amp: 0.7, blur: 0, slow: 1 });
function after({ out, items, U, o, D, F, tOut, rnd, v }) {
  const wide = u => u.w * u.h > 0.62 || (u.role === 'shape' && u.w > 0.96), go = U.filter(u => u.role !== 'bg' && u.role !== 'skip' && !u.ghost && !(u.role === 'shape' && wide(u)) && u.m.some(q => out[q.l.id])), zOf = u => Math.max(...u.m.map(q => q.g.z));
  const words = u => /headline|text/.test(u.role), rank = u => (u.role === 'button' ? 9 : v.first === 'top' ? 4 - zOf(u) * 4 : v.first === 'words' ? (u.role === 'headline' ? 0 : words(u) ? 1 : HOT.test(u.role) ? 2 : 3) : HOT.test(u.role) ? 0 : u.role === 'headline' ? 1 : u.role === 'logo' ? 2 : words(u) ? 3 : 4) + u.cy * 0.5;
  go.sort((a, b) => rank(a) - rank(b)); if (!go.length) return null;
  const n = go.length, end = o.out ? tOut : D, step = Math.min(0.17, Math.max(0.045, end * 0.34 / n)) / v.pace, dur = 0.95 / Math.sqrt(v.pace), z = 0.95 - 0.45 * v.spring, lead = 0.42 / v.pace, px = 0.5 * F.W, py = (v.at === 'down' ? 0.8 : v.at === 'up' ? 0.22 : 0.5) * F.H, back = o.out ? D - tOut : 0;
  const pics = go.some(u => HOT.test(u.role)), quiet = u => pics && !HOT.test(u.role) && u.role !== 'shape'; // words wait unseen under the pictures, so nothing clashes in the pile
  go.forEach((u, i) => {
    const w = u.w * F.W, h = u.h * F.H, s = Math.min(1, 0.36 * v.size * F.W / Math.max(w, h * 0.8)), r = (rnd(i + 5) - 0.5) * 26 * v.mess, jx = (rnd(i + 30) - 0.5) * 0.07 * F.W * v.mess, jy = (rnd(i + 60) - 0.5) * 0.06 * F.H * v.mess, dx = px + jx - u.cx * F.W, dy = py + jy - u.cy * F.H, piv = { x: u.cx * F.W, y: u.cy * F.H }, t0 = lead + i * step;
    for (const q of u.m) {
      const R = out[q.l.id]; if (!R) continue; const l = q.l, b = { x: l.x, y: l.y, s: l.xf.s, r: l.xf.r, o: l.xf.o }, a = K.Motion.turn(b, piv, dx, dy, s, r); a.o = quiet(u) ? 0 : b.o; const E = [0.16, 1, 0.3, 1], k = (p, t, e, sp) => { const x = { t: +Math.max(0, Math.min(D, t)).toFixed(4), x: p.x, y: p.y, s: p.s, r: p.r, o: p.o, e: e || E }; if (sp) x.sp = sp; return x; };
      const spun = { ...a, r: a.r - 120 * v.spin * (rnd(i + 80) < 0.5 ? -1 : 1) * 0.2 }, KS = [k(a, 0, [0.4, 0, 0.6, 1]), k({ ...spun, o: b.o }, t0, E, [12.5, z]), k(b, t0 + dur)], m = R.mo; m.fl = 2; if (quiet(u)) KS.splice(1, 0, k(spun, Math.max(0.001, t0 - 0.12))), m.fl = 3; const old = m.in ? m.in.t0 : 0;
      if (o.out) { const te = tOut + Math.min(0.3, (n - 1 - i) * 0.025); KS.push(k(b, te, [0.65, 0, 0.2, 1]), k(a, Math.min(D, te + Math.max(0.5, back - 0.32)))); m.out = { t0: te, dur: 0.01, blur: 0, gap: 0.05, keep: true }; } else delete m.out;
      m.in = { type: 'none', t0: -0.001, dur: 0.01, fade: 0, blur: 0 }; m.push = 0; delete m.hang; delete m.punch; delete m.wave; delete m.echo;
      if (m.life) { m.life.t0 = t0 + dur * 0.9; m.life.t1 = o.out ? tOut : D; } if (m.beat) { m.beat.t0 = t0 + dur + 0.6; m.beat.t1 = Math.min(o.out ? tOut : D, D); } if (m.shine) m.shine.t0 = t0 + dur + 0.5;
      R.keys = KS;
    }
  });
  return 'keys';
}
return { controls, style, after };
