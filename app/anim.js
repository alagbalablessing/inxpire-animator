// Keyframes for the layers on top of the ring: position, scale, rotation, opacity with cubic-bezier easing.
const Anim = (() => {
  const LAYERS = ['ring', 'head', 'pill', 'logo', 'handle'];
  const LABEL = { ring: 'Flyers 3D', head: 'Headline', pill: 'Engage pill', logo: 'Logo', handle: 'Handle pill' };
  const built = L => LAYERS.includes(L);
  // where a layer keeps its position (x, y) and its static scale / rotation / opacity
  function ref(st, L) {
    if (built(L)) return { pos: st[L], xf: st.xf[L] };
    const l = (st.layers || []).find(q => q.id === L);
    return l ? { pos: l, xf: l.xf } : null;
  }
  const label = (st, L) => built(L) ? LABEL[L] : ((st.layers || []).find(q => q.id === L) || {}).name || 'Layer';
  const ids = st => (st.order || LAYERS).slice().reverse();
  const EASES = {
    linear: [0, 0, 1, 1], easy: [0.33, 0, 0.67, 1], easeOut: [0.16, 1, 0.3, 1], easeIn: [0.6, 0, 0.84, 0],
    smooth: [0.4, 0, 0.2, 1], back: [0.34, 1.56, 0.64, 1], snap: [0.8, 0, 0.1, 1],
  };
  const P = ['x', 'y', 's', 'r', 'o'];

  // y of a cubic-bezier easing curve at progress u (x axis)
  function bez(e, u) {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    const [x1, y1, x2, y2] = e;
    const X = t => 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3;
    let t = u;
    for (let k = 0; k < 8; k++) {
      const dx = 3 * x1 * (1 - t) ** 2 + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t;
      if (Math.abs(dx) < 1e-5) break;
      t = Math.min(1, Math.max(0, t - (X(t) - u) / dx));
    }
    if (Math.abs(X(t) - u) > 1e-3) { let a = 0, b = 1; for (let k = 0; k < 30; k++) { t = (a + b) / 2; X(t) < u ? a = t : b = t; } }
    return 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  }

  // a key can carry a spring [stiffness, damping] in place of its curve; it settles exactly on the next key
  function spring(q, dt, u) { if (q[2] === 'b') return Motion.bnc(u); if (q[2] === 'x') return Motion.exo(u); const v = Motion.spr(dt, q[0], q[1]), k = u > 0.8 ? (u - 0.8) / 0.2 : 0; return v + (1 - v) * k * k * (3 - 2 * k); }
  const base = (st, L) => { const R = ref(st, L); return R ? { x: R.pos.x, y: R.pos.y, s: R.xf.s, r: R.xf.r, o: R.xf.o } : { x: 0, y: 0, s: 1, r: 0, o: 0 }; };
  const keys = (st, L) => st.anim[L] || [];
  const animated = (st, L) => keys(st, L).length > 0;
  const pick = k => ({ x: k.x, y: k.y, s: k.s, r: k.r, o: k.o });

  function at(st, L, t) {
    const ks = keys(st, L), n = ks.length;
    if (!n) return base(st, L);
    if (t <= ks[0].t) return pick(ks[0]);
    if (t >= ks[n - 1].t) return pick(ks[n - 1]);
    let i = 0;
    while (i < n - 2 && t >= ks[i + 1].t) i++;
    const a = ks[i], b = ks[i + 1], u = (t - a.t) / (b.t - a.t), p = a.sp ? spring(a.sp, t - a.t, u) : bez(a.e, u), o = {};
    for (const q of P) o[q] = a[q] + (b[q] - a[q]) * p;
    o.o = Math.min(1, Math.max(0, o.o)); o.s = Math.max(0.01, o.s);
    return o;
  }
  function all(st, t) { const o = {}; for (const L of (st.order || LAYERS)) o[L] = at(st, L, t); return o; }

  function keyAt(st, L, t, tol = 1 / 60) { return keys(st, L).findIndex(k => Math.abs(k.t - t) <= tol); }
  function sort(st, L) { st.anim[L].sort((a, b) => a.t - b.t); }
  function addKey(st, L, t) {
    const i = keyAt(st, L, t);
    if (i >= 0) return i;
    const k = { t, ...at(st, L, t), e: EASES.easy.slice() };
    (st.anim[L] || (st.anim[L] = [])).push(k);
    sort(st, L);
    return st.anim[L].indexOf(k);
  }
  // change values of a layer at time t: updates (or creates) a keyframe when animated, otherwise the static value
  function setValue(st, L, t, vals) {
    if (animated(st, L)) {
      const i = addKey(st, L, t);
      Object.assign(st.anim[L][i], vals);
      return i;
    }
    const R = ref(st, L); if (!R) return -1;
    for (const q of Object.keys(vals)) { if (q === 'x' || q === 'y') R.pos[q] = vals[q]; else R.xf[q] = vals[q]; }
    return -1;
  }
  function remove(st, L, t) {
    const v = at(st, L, t);
    delete st.anim[L];
    setValue(st, L, t, v);
  }
  function deleteKey(st, L, i) {
    const ks = keys(st, L); if (i < 0 || i >= ks.length) return;
    if (ks.length === 1) { remove(st, L, ks[0].t); return; }
    ks.splice(i, 1);
  }

  const PRESETS = {
    fadeIn: { label: 'Fade in', build: (v, t0, d) => [{ t: t0, ...v, o: 0, e: EASES.easeOut }, { t: t0 + d, ...v }] },
    slideUp: { label: 'Slide up', build: (v, t0, d) => [{ t: t0, ...v, y: v.y + 90, o: 0, e: [0.2, 0.8, 0.2, 1] }, { t: t0 + d, ...v }] },
    slideLeft: { label: 'From left', build: (v, t0, d) => [{ t: t0, ...v, x: v.x - 340, o: 0, e: [0.2, 0.9, 0.25, 1] }, { t: t0 + d, ...v }] },
    slideRight: { label: 'From right', build: (v, t0, d) => [{ t: t0, ...v, x: v.x + 340, o: 0, e: [0.2, 0.9, 0.25, 1] }, { t: t0 + d, ...v }] },
    popIn: { label: 'Pop in', build: (v, t0, d) => [{ t: t0, ...v, s: v.s * 0.3, o: 0, e: EASES.back }, { t: t0 + d, ...v }] },
    dropIn: { label: 'Drop in', build: (v, t0, d) => [{ t: t0, ...v, y: v.y - 320, o: 0, e: [0.3, 1.35, 0.6, 1] }, { t: t0 + d, ...v }] },
    spinIn: { label: 'Spin in', build: (v, t0, d) => [{ t: t0, ...v, r: v.r - 120, s: v.s * 0.5, o: 0, e: EASES.back }, { t: t0 + d, ...v }] },
    float: { label: 'Float loop', loop: true, build: (v, t0, d, D) => wave(v, D, 3.2, k => ({ y: v.y - (k % 2 ? 14 : 0) })) },
    pulse: { label: 'Pulse loop', loop: true, build: (v, t0, d, D) => wave(v, D, 1.6, k => ({ s: v.s * (k % 2 ? 1.06 : 1) })) },
    sway: { label: 'Sway loop', loop: true, build: (v, t0, d, D) => wave(v, D, 3.6, k => ({ r: v.r + (k % 4 === 1 ? 3 : k % 4 === 3 ? -3 : 0) })) },
    drift: { label: 'Drift loop', loop: true, build: (v, t0, d, D) => wave(v, D, 2.8, k => ({ x: v.x + [0, 40, 0, -40][k % 4], y: v.y + [0, -26, -10, 22][k % 4] })) },
    spin: { label: 'Spin loop', loop: true, build: (v, t0, d, D) => [0, 1, 2, 3, 4].map(k => ({ t: D * k / 4, ...v, r: v.r + 90 * k, e: EASES.linear.slice() })) },
  };
  // even number of half-cycles across the whole loop so the last key equals the first: no seam
  function wave(v, D, period, f) {
    const m = 2 * Math.max(1, Math.round(D / period));
    const out = [];
    for (let k = 0; k <= m; k++) out.push({ t: D * k / m, ...v, ...f(k % m === 0 && k ? 0 : k), e: EASES.easy.slice() });
    return out;
  }
  function preset(st, L, name, t0, d, D) {
    const P0 = PRESETS[name]; if (!P0) return;
    const v = at(st, L, Math.min(D, t0 + d));
    const s = Math.max(0, Math.min(t0, D - d));
    const ks = P0.build(v, s, d, D).map(k => ({ ...k, e: (k.e || EASES.easy).slice() }));
    st.anim[L] = ks; if (!built(L)) { const l = (st.layers || []).find(q => q.id === L); if (l) delete l.mo; }
  }

  return { LAYERS, LABEL, EASES, PRESETS, built, ref, label, ids, bez, at, all, keys, animated, keyAt, addKey, setValue, remove, deleteKey, sort, preset };
})();
