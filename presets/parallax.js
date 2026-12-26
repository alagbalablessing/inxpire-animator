// Parallax camera: the layers of one design stand at different depths and a camera travels through them.
const ID = 'parallax', HOT = /^(woman|man|person|product)$/, WORD = /^(headline|text)$/;
const R_ = (k, label, d, min, max, step, f) => ({ t: 'range', k, label, d, min, max, step, f }), P_ = (k, label, d, opts) => ({ t: 'pick', k, label, d, opts }), S_ = (k, label, d = true) => ({ t: 'switch', k, label, d }), C_ = (k, label, d) => ({ t: 'color', k, label, d });
const controls = [
  { h: 'Main picture' }, P_('star', 'Which one?', 'auto', [['auto', 'Pick for me']]),
  { h: 'Shots' }, R_('pace', 'Speed', 1, 0.5, 2, 0.05, 'pct'), S_('open', 'Start on the headline alone'), S_('fly', 'A small piece flies past the camera'), S_('close', 'Close-up of the main picture'), S_('drop', 'Main picture drops and rises'), S_('front', 'Front piece comes up close'),
  { h: 'Between shots' }, P_('cut', 'First change', 'flash', [['flash', 'Light flash'], ['blur', 'Blur push'], ['whip', 'Lens whip']]), P_('last', 'Before the finished design', 'whip', [['whip', 'Lens whip'], ['flash', 'Light flash'], ['none', 'Nothing']]), C_('light', 'Colour of the light', '#ffffff'),
  { h: 'Camera' }, R_('depth', 'Depth', 1, 0, 1.6, 0.05, 'pct'), R_('push', 'How close it gets', 1, 0.3, 1.6, 0.05, 'pct'), R_('mb', 'Motion blur', 1, 0, 2, 0.05, 'pct'), R_('dof', 'Focus blur', 1, 0, 2, 0.05, 'pct'),
  { h: 'Confetti' }, S_('conf', 'Confetti on the headline'), R_('many', 'How much', 1, 0.2, 2.5, 0.05, 'pct'), P_('confc', 'Colours', 'own', [['own', 'From design'], ['gold', 'Gold'], ['one', 'One colour']]), C_('conf1', 'That one colour', '#7ad63a'),
];
const style = () => ({ bpm: 108, w: 12, z: 0.8, head: 'blurup', body: 'blurup', gap: 0.2, hero: 'float', prod: 'float', amp: 0.6, blur: 0 });

/* ---------- small helpers ---------- */
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, ss = u => { u = cl(u); return u * u * (3 - 2 * u); }, bz = e => u => Anim.bez(e, cl(u));
const IO = bz([0.65, 0, 0.12, 1]), EO = bz([0.12, 0.9, 0.2, 1]), SOFT = bz([0.45, 0, 0.2, 1]), WHIP = bz([0.7, 0, 0.16, 1]), rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const lum = c => { const m = /^#?([0-9a-f]{6})$/i.exec(c) ? parseInt(c.replace('#', ''), 16) : -1; let n; if (m >= 0) n = [m >> 16, (m >> 8) & 255, m & 255]; else n = (String(c).match(/[\d.]+/g) || [128, 128, 128]).map(Number); return (n[0] * 0.299 + n[1] * 0.587 + n[2] * 0.114) / 255; };
const canBlur = (() => { try { const c = mk(1, 1).getContext('2d'); c.filter = 'blur(2px)'; return c.filter === 'blur(2px)'; } catch (e) { return false; } })();
// soft copies for whatever is out of focus, made once
const softs = new WeakMap(), LEV = [3, 8, 18];
function softOf(img, wide, n, whole) { // wide: how many page units it is wide
  let S = softs.get(img); if (!S) softs.set(img, S = {}); const key = n + (whole ? 'w' : '') + Math.round(wide / 40); if (S[key]) return S[key];
  const r = LEV[n], q = [1, 0.5, 0.26][n], w = wide * q, h = w * img.height / img.width, p = whole ? 0 : Math.ceil(r * 3 * q), c = mk(w + p * 2, h + p * 2), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; if (whole) { x.drawImage(img, -w * 0.06, -h * 0.06, w * 1.12, h * 1.12); } x.filter = `blur(${(r * q).toFixed(2)}px)`; x.drawImage(img, p, p, w, h); x.filter = 'none';
  return S[key] = { c, k: (w + p * 2) / w };
}

/* ---------- the plan ---------- */
const DEEP = { bg: 2.6, head: 1.45, head2: 0.86, hero: 1, back: 1.24, fly: 0.78, rest: 0.84, foot: 0.96 };
function after({ out, items, U, o, D, F, tOut, v }) {
  const st = Packs.app.st(), word = q => WORD.test(q.role) || (q.l.psd && q.l.psd.text != null), big = q => q.g.w * q.g.h, L = [];
  for (const u of U) { const m = u.m.filter(q => out[q.l.id] && q.role !== 'skip'); if (!m.length) continue; const z = Math.min(...m.map(q => q.g.z)); L.push({ u, m, z, role: u.role, x0: u.x0, y0: u.y0, x1: u.x1, y1: u.y1, a: u.w * u.h, words: m.every(word), k: '' }); }
  if (!L.length) return null; const inside = (a, b) => (a.x0 + a.x1) / 2 > b.x0 && (a.x0 + a.x1) / 2 < b.x1 && (a.y0 + a.y1) / 2 > b.y0 && (a.y0 + a.y1) / 2 < b.y1, over = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  for (const g of L) { if (g.role === 'bg' || g.u.ghost && g.a > 0.5 || (g.role === 'shape' && g.a > 0.7)) g.k = 'bg'; }
  // the star: his own choice, or the best person or product
  const mine = v.star && v.star !== 'auto' ? L.find(g => g.m.some(q => q.l.id === v.star)) : null, bad = /logo|text|button|icon|footer|header|selection|social|menu|badge/i, worth = g => { const q = g.m.slice().sort((a, b) => big(b) - big(a))[0]; return Math.sqrt(Math.min(g.a, 0.8)) * (/woman|man|person/.test(g.role) ? 1.6 : 1.2) * (bad.test(q.l.name || q.l.psd.name || '') ? 0.1 : 1) * (g.x1 - g.x0 > 0.94 && g.y1 - g.y0 < 0.3 ? 0.1 : 1); };
  const hot = L.filter(g => !g.k && HOT.test(g.role)).sort((a, b) => worth(b) - worth(a)), star = mine || (hot[0] && worth(hot[0]) > 0.12 ? hot[0] : null); if (star) star.k = 'hero';
  const hs = L.filter(g => !g.k && g.role === 'headline').sort((a, b) => b.a - a.a), heads = hs.slice(0, 1); for (let go = 1; go;) { go = 0; for (const g of hs) if (!heads.includes(g) && heads.some(q => Math.max(g.y0 - q.y1, q.y0 - g.y1) < 0.05 && Math.min(g.x1, q.x1) - Math.max(g.x0, q.x0) > -0.05)) { heads.push(g); go = 1; } } heads.forEach(g => { g.k = 'head'; }); // the headline is the biggest one and the lines right beside it
  for (const g of L) if (!g.k && g.x1 - g.x0 > 0.92 && (g.y1 > 0.985 || g.y0 < 0.015)) g.k = 'foot';
  for (const g of hot) if (!g.k) g.k = g.a > 0.04 ? 'hero' : '';
  if (star) for (const g of L) if (!g.k && g.role === 'shape' && g.z < star.z && over(g, star) > star.a * 0.35) g.k = 'back';
  // words and small things that sit on a card move with the card
  const up = L.map((_, i) => i), find = i => (up[i] === i ? i : (up[i] = find(up[i]))); L.forEach((s, i) => { if (s.k === 'bg' || s.k === 'back' || s.k === 'hero' || s.words || s.a > 0.6) return; L.forEach((g, j) => { if (i !== j && g.z > s.z && g.a < s.a * 0.95 && inside(g, s) && !/bg|hero|back/.test(g.k)) up[find(j)] = find(i); }); });
  L.forEach((s, i) => { if (s.k || s.words || s.a > 0.12 || HOT.test(s.role)) return; L.forEach((g, j) => { if (i !== j && g.words && (!g.k || g.k === 'head') && over(g, s) > s.a * 0.7) up[find(i)] = find(j); }); }); // a highlight stays behind its own words
  const C = {}; L.forEach((g, i) => { const r = find(i); (C[r] = C[r] || []).push(g); }); const groups = Object.values(C).map(m => { const ks = m.map(g => g.k), k = ['head', 'foot', 'bg', 'hero', 'back'].find(q => ks.includes(q)) || ''; const b = { m, k, x0: Math.min(...m.map(g => g.x0)), y0: Math.min(...m.map(g => g.y0)), x1: Math.max(...m.map(g => g.x1)), y1: Math.max(...m.map(g => g.y1)), z: Math.min(...m.map(g => g.z)) }; b.a = (b.x1 - b.x0) * (b.y1 - b.y0); return b; });
  const HB = groups.filter(g => g.k === 'head'), box = A => (A.length ? { x0: Math.min(...A.map(g => g.x0)) * F.W, y0: Math.min(...A.map(g => g.y0)) * F.H, x1: Math.max(...A.map(g => g.x1)) * F.W, y1: Math.max(...A.map(g => g.y1)) * F.H } : null), free = () => groups.filter(g => !g.k);
  if (HB.length) { const h = box(HB), n = free().filter(g => g.a < 0.2 && (g.y0 + g.y1) / 2 * F.H > (h.y0 + h.y1) / 2 && Math.min(g.x1 * F.W, h.x1) - Math.max(g.x0 * F.W, h.x0) > (g.x1 - g.x0) * F.W * 0.55 && g.x1 - g.x0 < 0.8).map(g => ({ g, d: Math.max(0, g.y0 * F.H - h.y1, h.y0 - g.y1 * F.H) + Math.max(0, g.x0 * F.W - h.x1, h.x0 - g.x1 * F.W) })).sort((a, b) => a.d - b.d)[0]; if (n && n.d < F.H * 0.07) n.g.k = 'head2'; }
  if (v.fly) { const f = free().filter(g => g.a < 0.09 && !g.m.every(q => q.words)).map(g => ({ g, s: (g.m.some(q => q.role === 'sticker') ? 3 : g.m.some(q => HOT.test(q.role)) ? 2.4 : g.m.some(q => q.role === 'logo') ? 1.2 : g.m.some(q => q.role === 'button') ? 0.6 : 0.8) * Math.sqrt(g.a) })).sort((a, b) => b.s - a.s)[0]; if (f) f.g.k = 'fly'; }
  free().forEach(g => { g.k = 'rest'; }); const front = v.front ? groups.filter(g => g.k === 'rest' && g.a > 0.014 && g.a < 0.5 && g.y1 > 0.3 && g.y1 - g.y0 > 0.035).sort((a, b) => b.a * (b.m.some(q => q.role === 'button') ? 1.5 : 1) - a.a * (a.m.some(q => q.role === 'button') ? 1.5 : 1))[0] : null;
  // the shots
  const hb = box(HB), sb = star && box([star]), S = [], add = (n, w, cut) => S.push({ n, w, cut: S.length ? cut || '' : 'in' });
  if (hb && v.open && (star || groups.some(g => /rest|fly|foot|head2/.test(g.k)))) add('open', 2); if (sb && v.close) add('close', 1.75, S.length ? v.cut : ''); if (sb && hb && v.drop) add('drop', 1.95, S.length && !v.close ? v.cut : ''); if (front) add('front', 1.25, S.length && !(sb && (v.close || v.drop)) ? v.cut : ''); add('build', 1.35, S.length === 1 ? v.cut : ''); if (v.last !== 'none') add('turn', v.last === 'whip' ? 1 : 0.7);
  const leave = o.out ? 0.3 : 0, need = S.reduce((s, q) => s + q.w, 0) / v.pace, hold = 2.2, f = need + hold + leave > D ? Math.max(0.35, (D - leave - Math.min(hold, D * 0.2)) / need) : Math.min(1.3, Math.max(1, (D - leave - 3.4) / need)); let at = 0; for (const s of S) { s.a = +at.toFixed(4); at += s.w / v.pace * f; s.b = +at.toFixed(4); } S.push({ n: 'end', a: +at.toFixed(4), b: D, cut: '' });
  if (f < 0.86 && (!v._len || Math.abs(v._len - D) < 0.05)) { const want = Math.min(20, Math.ceil((need + hold + leave) * 2) / 2); st.pre = { ...(st.pre || {}), [ID]: { ...((st.pre || {})[ID] || {}), _len: Math.max(1, want) } }; if (want > D + 0.4) setTimeout(() => { const a = document.getElementById('smLen'), b = document.getElementById('smFeel'); if (!a || !b || b.value !== 'pk-' + ID || +a.value >= want) return; a.value = want; a.dispatchEvent(new Event('input', { bubbles: true })); b.dispatchEvent(new Event('change', { bubbles: true })); }, 30); }
  const shot = n => S.find(q => q.n === n), build = shot('build'), plan = { S, hb: hb && (h2 => h2 ? { ...hb, x0: Math.min(hb.x0, h2.x0), y0: Math.min(hb.y0, h2.y0), x1: Math.max(hb.x1, h2.x1), y1: Math.max(hb.y1, h2.y1) } : hb)(box(groups.filter(g => g.k === 'head2'))), h1: hb, sb, fb: front && box([front]), fo: groups.some(g => g.k === 'fly' && (g.x1 - g.x0) * F.W < (g.y1 - g.y0) * F.H * 2.6) ? 1 : 0, out: o.out ? 1 : 0, sway: o.loop ? 1 : 0, face: star && /woman|man|person/.test(star.role) ? 1 : 0, tone: [...new Set([...(star ? star.m : []), ...HB.flatMap(g => g.m.flatMap(q => q.m)), ...groups.filter(g => /rest|head2|fly/.test(g.k)).flatMap(g => g.m.flatMap(q => q.m))].map(q => K.Motion.tone(q.img)))].slice(0, 5) };
  const rest = groups.filter(g => /rest|foot|head2/.test(g.k) && g !== front).sort((a, b) => b.y0 - a.y0), first = { bg: 0, head: hb && v.open ? 0 : 0, hero: (shot('close') || shot('drop') || shot('front') || build).a };
  for (const g of groups) {
    const i = g === front ? 0 : Math.max(0, rest.indexOf(g)), B0 = { x0: g.x0 * F.W, y0: g.y0 * F.H, x1: g.x1 * F.W, y1: g.y1 * F.H }, t0 = g.k === 'bg' || g.k === 'head' ? 0.02 : /hero|back/.test(g.k) ? first.hero + 0.02 : g === front ? shot('front').a + 0.05 : ((g.k === 'fly' && plan.fo) || g.k === 'head2') && shot('open') ? (g.k === 'fly' ? 0.25 : 0.05) : build.a + 0.05 + i * 0.07;
    for (const s of g.m) for (const q of s.m) {
      const r = out[q.l.id], l = q.l, b = { x: l.x, y: l.y, s: l.xf.s, r: l.xf.r, o: l.xf.o }, key = (p, t) => ({ t: +cl(t, 0, D).toFixed(4), x: p.x, y: p.y, s: p.s, r: p.r, o: p.o, e: [0.16, 1, 0.3, 1] }), KS = [key({ ...b, y: b.y + (g.k === 'bg' ? 0 : F.H * 0.06), o: g.k === 'bg' ? b.o : 0 }, t0), key(b, Math.min(D - 0.1, t0 + 0.7))], old = r.mo || {}, own = s.k && s.k !== g.k && /hero|back/.test(s.k) ? s.k : g.k;
      const m = { tour: { k: own, D: DEEP[own] + (own === 'rest' ? (g === front ? -0.12 : (i % 3) * 0.05) : own === 'hero' && s !== star ? 0.08 : own === 'bg' && star && s.z > star.z ? -1.35 : 0), i, f: g === front ? 1 : 0, b: [B0.x0, B0.y0, B0.x1, B0.y1].map(n => Math.round(n)) }, in: { type: 'none', t0: KS[0].t, dur: 0.7, fade: 0, blur: 0 }, fl: 1 }; if (old.hint) m.hint = old.hint;
      if (o.out) { const te = Math.max(D - 0.3, KS[1].t + 0.02); KS.push(key(b, te), key(b, D)); m.out = { t0: te, dur: 0.01, blur: 0, gap: 0.05, keep: true }; }
      r.keys = KS; r.mo = m;
    }
  }
  { let n = 0; for (const g of groups.slice().sort((a, b) => 'bghero head'.includes(b.k) - 'bghero head'.includes(a.k))) for (const s of g.m) for (const q of s.m) if (n < 4) { out[q.l.id].mo.tour.P = plan; n++; } }
  setTimeout(panel, 0); return 'keys';
}

/* ---------- where the camera is ---------- */
const planOf = st => { if (st) for (const l of st.layers || []) if (l.mo && l.mo.tour && l.mo.tour.P) return l.mo.tour.P; return null; };
const shotAt = (P, t) => { let s = P.S[0]; for (const q of P.S) if (t >= q.a) s = q; return s; };
const aim = (F, D, x, y, z, ox = 0, oy = 0) => ({ x: (x - F.W / 2 - ox / z) * D, y: (y - F.H / 2 - oy / z) * D, z: D * (1 - 1 / z) }), REST = { x: 0, y: 0, z: 0 }, between = (a, b, u) => ({ x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), z: mix(a.z, b.z, u) });
function spots(P, F, v) { // the places it goes to
  const deep = k => 1 + (DEEP[k] - 1) * v.depth, c = b => [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, b.x1 - b.x0, b.y1 - b.y0], near = (z, q = 1) => 1 + (z - 1) * v.push * q, R = {};
  if (P.hb) { const [x, y, w, h] = c(P.hb), z = cl(Math.min(0.8 * F.W / w, 0.6 * F.H / h), 0.72, near(1.42)); R.head = (q, oy = 0) => aim(F, deep('head'), x, y, z * q, 0, oy); }
  if (P.sb) { const [x, , w] = c(P.sb), h = Math.min(P.sb.y1, F.H) - P.sb.y0, y = P.sb.y0 + h * (P.face ? 0.3 : 0.5), z = near(cl(1.12 * F.W / w, 1.32, 1.7)); R.wide = aim(F, 1, mix(F.W / 2, x, 0.5), mix(F.H / 2, y, 0.35), near(1.1)); R.tight = (q = 1) => aim(F, 1, mix(F.W / 2, x, 0.92), y, z * q, 0, -F.H * (P.face ? 0.06 : 0)); }
  if (P.fb) { const [x, y, w, h] = c(P.fb), z = cl(Math.min(0.86 * F.W / w, 0.6 * F.H / h), 1.05, near(1.5)); R.front = q => aim(F, 1 + (DEEP.rest - 0.12 - 1) * v.depth, mix(F.W / 2, x, 0.85), y, z * q, 0, F.H * 0.05); }
  return R;
}
function camera(P, F, v, s, t) {
  const R = G.spots || (G.spots = spots(P, F, v)), len = s.b - s.a, dt = t - s.a, u = cl(dt / len), prev = P.S[P.S.indexOf(s) - 1], from = () => (prev && !s.cut ? camera(P, F, v, prev, prev.b) : null);
  if (s.n === 'open') { const e = EO(dt / 1.1) * 0.75 + u * 0.25; return R.head(mix(0.84, 1.03, e)); }
  if (s.n === 'close') { const a = from() || R.wide, e = IO(u / 0.86); return between(a, R.tight(1 + 0.03 * u), e); }
  if (s.n === 'drop') { const a = from() || R.wide, h = R.head(0.97 + 0.04 * u, F.H * -0.02), e = IO(u / 0.46), g = IO((u - 0.5) / 0.5); return between(between(a, h, e), R.wide, g); }
  if (s.n === 'front') { const a = from() || R.wide || REST; return between(a, R.front(1 + 0.02 * u), SOFT(u / 0.92)); }
  if (s.n === 'build') { const a = from() || (R.head ? R.head(1.02) : { x: 0, y: 0, z: 0.16 }); return between(a, REST, IO(u / 0.8)); }
  if (s.n === 'end' && P.sway) { const g = ss(dt / 1.6), w = F.W * 0.012; return { x: Math.sin(dt * 0.9) * w * g, y: Math.sin(dt * 0.7 + 0.6) * w * 0.5 * g, z: 0.02 * g * (1 - Math.cos(dt * 0.6)) }; }
  return REST;
}
// where one layer stands on the picture, seen by that camera
function pose(P, F, v, me, B, s, t) {
  const T = me.T, k = T.k, cam = camera(P, F, v, s, t), len = s.b - s.a, dt = t - s.a, u = cl(dt / len), n = s.n, late = n === 'build' || n === 'turn' || n === 'end', build = G.build; let D = Math.max(0.4, 1 + (T.D - 1) * v.depth), ox = 0, oy = 0, zs = 1, r = 0, o = B.o, ax = 0, ay = 0, soft = 0;
  const [x0, y0, x1, y1] = T.b, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, px = cx > F.W / 2 ? 1 : -1;
  if (n === 'open') { if (k === 'head') { const e = EO(dt / 0.9); zs = mix(0.9, 1, e); } else if (k === 'head2') { D = 1 + (DEEP.head - 0.14 - 1) * v.depth; const e = EO((dt - 0.16) / 0.85); oy = F.H * 0.1 * (1 - e); o *= ss((dt - 0.14) / 0.18); } else if (k === 'fly') { if (!P.fo) return null; D = 1 + (DEEP.head - 0.25 - 1) * v.depth; const a = D / Math.max(D * 0.24, D - cam.z), X = (cx - F.W / 2 - cam.x / D) * a, Y = (cy - F.H / 2 - cam.y / D) * a, w = (x1 - x0) * a / 2, h = (y1 - y0) * a / 2, tx = cl(X, w * 0.7 - F.W * 0.46, F.W * 0.46 - w * 0.7), ty = cl(Y, h * 0.7 - F.H * 0.42, F.H * 0.42 - h * 0.7); let gx = tx, gy = ty; if (P.hb) { const da = 1 + (DEEP.head - 1) * v.depth, z = da / Math.max(da * 0.24, da - cam.z), m = F.W * 0.055, fx = q => (q - F.W / 2 - cam.x / da) * z, fy = q => (q - F.H / 2 - cam.y / da) * z, l = fx(P.hb.x0) - m, rr = fx(P.hb.x1) + m, tp = fy(P.hb.y0) - m, bt = fy(P.hb.y1) + m; if (gx + w > l && gx - w < rr && gy + h > tp && gy - h < bt) { const C = [[rr + w - gx, 0], [l - w - gx, 0], [0, bt + h - gy], [0, tp - h - gy]].filter(([a, b]) => Math.abs(gx + a) < F.W * 0.5 - w * 0.1 && Math.abs(gy + b) < F.H * 0.5 - h * 0.25).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0]; if (C) { gx += C[0]; gy += C[1]; } } } ax = (gx - X) / a; ay = (gy - Y) / a; } else if (k !== 'bg') return null; }
  else if (n === 'close') { if (k === 'head2') { const e = SOFT(u / 0.62); if (e >= 1) return null; ox = px * F.W * 1.15 * e; oy = F.H * 0.12 * e; zs = 1 + 0.7 * e; } else if (!/bg|head|hero|back/.test(k)) return null; if (/hero/.test(k) && s.cut) zs = mix(1.05, 1, EO(dt / 0.8)); }
  else if (n === 'drop') { if (!/bg|head|hero|back/.test(k) || k === 'head2') return null; if (/hero|back/.test(k)) { const lag = (T.i % 3) * 0.03 + (k === 'back' ? 0.05 : 0), q = IO((u - lag) / 0.46) * (1 - IO((u - 0.5 - lag * 0.6) / 0.48)); const a = D / Math.max(D * 0.24, D - cam.z), top = Math.max(-F.H * 0.1, P.sb.y0); oy = ((k === 'back' ? 0.62 : 0.415) * F.H / a + cam.y / D + F.H / 2 - (k === 'back' ? y0 : top)) * q; } }
  else if (n === 'front') { if (/rest|foot|fly|head2/.test(k) && !T.f) return null; if (T.f) { const e = EO((dt - 0.05) / 0.95); oy = F.H * 0.75 * (1 - e); zs = mix(1.7, 1, e); } }
  if (late || (n === 'open' && k === 'fly')) {
    const b0 = n === 'open' ? 0.25 : build.a + 0.05, q = t - b0 - (k === 'fly' ? 0.1 : T.i * 0.07); if (k === 'fly') { if (q <= 0) return null; const e = EO(q / 1.05), g = 1 - e; ox = ax - px * F.W * 0.55 * g; oy = ay - F.H * 0.42 * g; zs = 1 + Math.min(4.6, Math.max(1.2, F.W * 0.95 / Math.max(20, x1 - x0) - 1)) * g; r = px * 95 * g; }
    else if (/rest|foot|head2/.test(k) && !(T.f && G.has.front)) { if (q <= 0) return null; const e = EO(q / 0.95), h = P.h1, above = h ? y1 < h.y0 + F.H * 0.02 : cy < F.H * 0.3, close = h && !above && y0 - h.y1 < F.H * 0.16; if (close && k !== 'foot') { oy = F.H * 0.07 * (1 - e); zs = mix(1.12, 1, e); o *= ss(q / 0.3); soft = 9 * (1 - ss(q / 0.42)); } else { oy = (above ? -1 : 1) * F.H * (k === 'foot' ? 0.4 : above ? 0.34 : 0.62) * (1 - e); zs = k === 'foot' ? 1 : mix(above ? 1.25 : 1.55, 1, e); } }
    else if (/hero|back/.test(k) && !G.has.hero && n === 'build') { const e = EO((dt - 0.03) / 1); oy = F.H * 0.8 * (1 - e); }
  }
  const a = D / Math.max(D * 0.24, D - cam.z), qx = B.x + ox - F.W / 2, qy = B.y + oy - F.H / 2; let sc = a * zs, X = (qx - cam.x / D) * a, Y = (qy - cam.y / D) * a; if (zs !== 1) { const gx = (cx + ox - F.W / 2 - cam.x / D) * a, gy = (cy + oy - F.H / 2 - cam.y / D) * a; X = gx + (X - gx) * zs; Y = gy + (Y - gy) * zs; }
  // out of focus?
  const foc = n === 'open' ? DEEP.head : n === 'close' ? 1 : n === 'drop' ? mix(1, DEEP.head, ss(u / 0.35) * (1 - ss((u - 0.6) / 0.3))) : n === 'front' ? mix(1, DEEP.rest - 0.12, ss(u / 0.5)) : n === 'build' && G.has.front ? mix(DEEP.rest - 0.12, 1, ss(u / 0.6)) : 1, on = n === 'build' ? 1 - ss(u / 0.7) : late ? 0 : 1; let blur = canBlur ? v.dof * 17 * Math.abs(1 / (1 + (T.D - 1) * 1) - 1 / foc) * on * cl(v.depth, 0, 1) : 0; if (n === 'open' && k !== 'bg') blur = 0; if (k === 'fly' && zs > 1.4) blur += v.dof * 3 * (zs - 1.4); if (canBlur) blur += soft * v.dof;
  // what touches the edge of the page in the design never shows where it was cut off
  const w = me.w * B.s * sc / 2, h = me.h * B.s * sc / 2, pad = blur * 2 + 1; let xx = X + F.W / 2, yy = Y + F.H / 2;
  const fills = k === 'bg' && B.x - me.w * B.s / 2 < 2 && B.x + me.w * B.s / 2 > F.W - 2 && B.y - me.h * B.s / 2 < 2 && B.y + me.h * B.s / 2 > F.H - 2; if (fills) { const gw = Math.max(w * 2, 1), gh = Math.max(h * 2, 1), bx = B.x - me.w * B.s / 2 < 2, ex = B.x + me.w * B.s / 2 > F.W - 2, by = B.y - me.h * B.s / 2 < 2, ey = B.y + me.h * B.s / 2 > F.H - 2; if (bx && ex && by && ey) { const m = Math.max(1, Math.max(xx + pad, F.W - xx + pad) * 2 / gw, Math.max(yy + pad, F.H - yy + pad) * 2 / gh); if (m > 1 && (Math.abs(cam.x) + Math.abs(cam.y) + Math.abs(cam.z) > 1e-4 || blur > 0.1)) sc *= m; } }
  else { const top = B.y - me.h * B.s / 2 <= 2, bot = B.y + me.h * B.s / 2 >= F.H - 2, lef = B.x - me.w * B.s / 2 <= 2, rig = B.x + me.w * B.s / 2 >= F.W - 2; if (lef && rig && (xx - w > 0 || xx + w < F.W)) { const m = Math.max(xx, F.W - xx) * 2 / (w * 2); if (m > 1) { sc *= m; } } if (bot && oy >= 0 && yy + h < F.H + pad - 1) yy = F.H + pad - 1 - h; if (top && oy <= 0 && yy - h > 1 - pad) yy = 1 - pad + h; if (lef && !rig && ox <= 0 && xx - w > 1 - pad) xx = 1 - pad + w; if (rig && !lef && ox >= 0 && xx + w < F.W + pad - 1) xx = F.W + pad - 1 - w; }
  if (n === 'turn' || (n === 'end' && !P.sway)) if (!ox && !oy && zs === 1) return { x: B.x, y: B.y, s: B.s, r: B.r, o, blur: 0 };
  return { x: xx, y: yy, s: B.s * sc, r: B.r + r, o, blur };
}

/* ---------- drawing ---------- */
const calm = new WeakMap(), plain = l => { let m = calm.get(l.mo); if (!m) { m = { kn: -1 }; if (l.mo.tour.k === 'bg') m.mb = 0; if (l.mo.hint) m.hint = l.mo.hint; calm.set(l.mo, m); } return m; }, planned = (l, ks) => l && l.mo && l.mo.tour && ks && ks.length > 1 && l.mo.in && l.mo.in.t0 >= 0;
function layer(was, self, args) {
  const [ctx, l, img, t, D, F, k, at, ks] = args, P = G.P; if (!P || !planned(l, ks)) return was.apply(self, args); const v = G.v, B = ks[(l.mo.ki || 0) + 1] || ks[1], me = { T: l.mo.tour, w: l.w, h: l.w * img.height / img.width }, s = G.shot, end = s.b - 1e-4, H = q => pose(P, F, v, me, B, s, cl(q, s.a, end)), p = H(t), back = { x: B.x, y: B.y, s: B.s, r: B.r, o: B.o }; if (!p || p.o < 0.004) return { ...back, s: 0.001 };
  const go = (im, w, o) => { const f = q => { const z = Math.abs(q - t) < 1e-7 ? p : H(t + (q - t) * v.mb) || p; return { x: z.x, y: z.y, s: z.s, r: z.r, o: z.o * o }; }; was.call(self, ctx, { ...l, w, mo: plain(l) }, im, t, D, F, k, f, ks); };
  const b = p.blur * 1; if (b < 0.7) { go(img, l.w, 1); return { x: p.x, y: p.y, s: p.s, r: p.r }; }
  const whole = l.mo.tour.k === 'bg', wide = l.w * B.s, S = n => softOf(img, wide, n, whole), put = (n, o) => { const c = S(n); go(c.c, l.w * c.k, o); };
  if (b < LEV[0]) { go(img, l.w, 1); put(0, ss((b - 0.7) / (LEV[0] - 0.7))); } else if (b < LEV[1]) { put(0, 1); put(1, ss((b - LEV[0]) / (LEV[1] - LEV[0]))); } else { put(1, 1); if (b > LEV[1] + 0.3) put(2, ss((b - LEV[1]) / (LEV[2] - LEV[1]))); }
  return { x: p.x, y: p.y, s: p.s, r: p.r };
}
// light, whip and push are done to the whole picture at once
let lens = null;
function lensOn() {
  if (lens) return lens; const c = mk(2, 2), g = c.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false, alpha: true }); if (!g) return (lens = { bad: 1 });
  const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.warn(g.getShaderInfoLog(o)); return o; }, p = g.createProgram();
  g.attachShader(p, sh(g.VERTEX_SHADER, '#version 300 es\nout vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}'));
  g.attachShader(p, sh(g.FRAGMENT_SHADER, `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D T; uniform vec2 R; uniform float pan, vel, bend, zoom, rad, hot, soft; uniform vec3 light;
vec4 at(vec2 p){ vec2 q=p+.5; q.x=fract(q.x); q.y=1.-abs(mod(q.y,2.)-1.); return texture(T,q); }
void main(){
  vec2 p=uv-.5; float asp=R.x/R.y; vec2 m=vec2(p.x*asp,p.y); float r2=dot(m,m); p*=1.+bend*r2*2.6-bend*.12; p/=max(zoom,.05);
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5; vec4 c=vec4(0.); const int N=54;
  if(abs(vel)<.0004&&abs(rad)<.0004&&soft<.0004) c=at(p+vec2(pan,0.));
  else { float w=0.; for(int i=0;i<N;i++){ float f=(float(i)+.5+j)/float(N)-.5; float g=1.-f*f*2.2; vec2 q=p*(1.+rad*f)+vec2(pan+vel*f,0.)+vec2(cos(f*37.),sin(f*37.))*soft*(abs(f)+.1); c+=at(q)*g; w+=g; } c/=w; }
  if(hot>0.){ vec3 k=c.a>.001?c.rgb/c.a:vec3(0.); k=min(vec3(1.),k*exp2(hot*5.6)+vec3(.02*hot)); float g=smoothstep(.62,1.,hot); k=mix(k,k*light,smoothstep(.0,.6,hot)*.6); k=mix(k,light,g); c=vec4(k*c.a,c.a); }
  o=c; }`)); g.linkProgram(p); const tx = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tx); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const U = n => g.getUniformLocation(p, n);
  return (lens = { c, g, p, tx, U: Object.fromEntries(['R', 'pan', 'vel', 'bend', 'zoom', 'rad', 'hot', 'soft', 'light'].map(n => [n, U(n)])) });
}
function treat(ctx, q, v) {
  const Z = lensOn(), cv = ctx.canvas, W = cv.width, H = cv.height, li = parseInt(v.light.slice(1), 16), rgb = [(li >> 16) / 255, ((li >> 8) & 255) / 255, (li & 255) / 255];
  if (Z.bad || Z.g.isContextLost()) { if (!Z.bad) lens = null; if (q.hot > 0.01) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = ss(q.hot); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = v.light; ctx.fillRect(0, 0, W, H); ctx.restore(); } return; }
  const g = Z.g; if (Z.c.width !== W || Z.c.height !== H) { Z.c.width = W; Z.c.height = H; } g.viewport(0, 0, W, H); g.useProgram(Z.p); g.bindTexture(g.TEXTURE_2D, Z.tx); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, cv); g.uniform2f(Z.U.R, W, H); for (const n of ['pan', 'vel', 'bend', 'rad', 'hot', 'soft']) g.uniform1f(Z.U[n], q[n] || 0); g.uniform1f(Z.U.zoom, q.zoom || 1); g.uniform3f(Z.U.light, ...rgb); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.globalCompositeOperation = 'copy'; ctx.drawImage(Z.c, 0, 0); ctx.restore();
}
const burn = d => (d < 0 ? Math.max(0, 1 + d / 0.17) ** 1.7 : Math.max(0, 1 - d / 0.6) ** 2.1);
function effects(P, t, D, v) { // what happens to the whole picture at this moment
  const q = { hot: 0, pan: 0, vel: 0, bend: 0, zoom: 1, rad: 0, soft: 0 }, S = P.S; if (t < 0.7) q.hot = Math.max(q.hot, burn(t)); if (P.out && t > D - 0.3) q.hot = Math.max(q.hot, cl((t - D + 0.3) / 0.27) ** 1.7);
  for (const s of S) {
    if (s.cut === 'flash') q.hot = Math.max(q.hot, burn(t - s.a)); else if (s.cut === 'blur') { const d = t - s.a; if (d > -0.24 && d < 0) { const e = cl(1 + d / 0.24) ** 2; q.zoom = 1 + 0.75 * e; q.rad = 0.34 * e * v.mb; q.soft = 0.012 * e; } else if (d >= 0 && d < 0.5) { const e = 1 - EO(d / 0.5); q.zoom = 1 + 0.32 * e; q.rad = 0.32 * e * v.mb; q.soft = 0.012 * e; } }
    else if (s.cut === 'whip') { const d = t - s.a, w = 0.46; if (Math.abs(d) < w) whip(q, cl((d + w) / (2 * w)), 2, 2 * w, v); }
    if (s.n === 'turn') { const u = cl((t - s.a) / (s.b - s.a)); if (v.last === 'whip') { if (u > 0 && u < 1) whip(q, u, 3, s.b - s.a, v); } else if (v.last === 'flash') q.hot = Math.max(q.hot, burn(t - s.a - (s.b - s.a) * 0.3)); }
  }
  return q;
}
function whip(q, u, n, len, v) { const h = 0.008, sp = (WHIP(u + h) - WHIP(u - h)) / (2 * h); q.pan = -WHIP(u) * n; q.vel = sp * n / len / 60 * 1.5 * Math.max(0.15, v.mb); q.vel = Math.min(0.42, q.vel); const b = Math.sin(Math.PI * cl(WHIP(u))) ** 0.8; q.bend = 0.95 * b; q.zoom = 1 - 0.06 * b; }
function confetti(ctx, P, t, F, v, k) {
  const s = P.S.find(q => q.n === 'open'); if (!s || !v.conf || t > s.b) return; const n = Math.round(54 * v.many), own = P.tone.length ? P.tone : ['#ffffff'], C = v.confc === 'gold' ? ['#ffd66b', '#f5b400', '#fff0b8', '#c98a00'] : v.confc === 'one' ? [v.conf1] : own; ctx.save(); ctx.setTransform(k, 0, 0, k, 0, 0); ctx.globalAlpha = 1;
  for (let i = 0; i < n; i++) { const a = t - 0.22 - rnd(i) * 0.9; if (a <= 0) continue; const near = rnd(i + 50), z = mix(0.55, 1.9, near * near), fall = (150 + 330 * rnd(i + 9)) * z, x = F.W * (rnd(i + 20) * 1.1 - 0.05) + Math.sin(a * (1.4 + rnd(i + 3) * 1.6) + i) * 46 * z, y = -40 + fall * a + 90 * a * a * z * 0.35, flip = Math.cos(a * (5 + rnd(i + 70) * 6) + i), w = 17 * z * (F.W / 1080), h = 9 * z * (F.W / 1080); if (y > F.H + 40) continue; ctx.save(); ctx.translate(x, y); ctx.rotate(a * (1.2 + rnd(i + 80) * 2.4) * (i % 2 ? 1 : -1) + i); ctx.scale(1, Math.max(0.12, Math.abs(flip))); ctx.fillStyle = C[i % C.length]; ctx.globalAlpha = cl(a / 0.12) * (z > 1.5 ? 0.85 : 1); if (i % 3) { ctx.fillRect(-w / 2, -h / 2, w, h); } else { ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.quadraticCurveTo(0, -h, w / 2, 0); ctx.quadraticCurveTo(0, h, -w / 2, 0); ctx.fill(); } ctx.fillStyle = flip > 0 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.14)'; ctx.fillRect(-w / 2, -h / 2, i % 3 ? w : 0, h); ctx.restore(); } ctx.restore();
}
function frame(was, self, args) {
  const [ctx, st, as, t, D, opt, T] = args, P = planOf(st), v = G.v = Packs.vals(ID), F = self.FMT[st.fmt]; if (!P || !P.S) return was.apply(self, args);
  G.P = P; G.spots = null; G.shot = shotAt(P, Math.min(t, D - 1e-4)); G.build = P.S.find(q => q.n === 'build'); G.has = { front: P.S.some(q => q.n === 'front'), hero: P.S.some(q => /close|drop|front/.test(q.n)) }; let boxes; try { boxes = was.call(self, ctx, st, as, t, D, opt, T); } finally { G.P = null; }
  confetti(ctx, P, t, F, v, ctx.canvas.width / F.W); const q = effects(P, t, D, v); if (q.hot > 0.002 || q.vel || q.rad || q.bend > 0.001 || Math.abs(q.zoom - 1) > 0.001) treat(ctx, q, v); ctx.setTransform(ctx.canvas.width / F.W, 0, 0, ctx.canvas.width / F.W, 0, 0); return boxes;
}

/* ---------- its sound ---------- */
function clicks(L, D) {
  try { const st = Packs.app.st(), P = planOf(st), v = Packs.vals(ID); if (!P || L.tour) return L; const C = [], add = (t, k, g, r) => { if (t >= 0 && t < D) C.push({ t, k, g, r: r || 1, p: 0, id: 'tour' }); }; for (const s of P.S) { if (s.cut === 'flash') { add(s.a - 0.16, 'whoosh', 0.8, 1); add(s.a, 'hit', 0.7, 1); } else if (s.cut === 'blur' || s.cut === 'whip') { add(s.a - 0.2, 'deep', 0.9, 1.05); } if (s.n === 'drop') { add(s.a + 0.08, 'swish', 0.7, 0.92); add(s.a + (s.b - s.a) * 0.52, 'whoosh', 0.7, 1.05); } if (s.n === 'close') add(s.a + 0.25, 'swish', 0.5, 0.9); if (s.n === 'turn') { if (v.last === 'whip') { add(s.a + (s.b - s.a) * 0.12, 'deep', 1, 1.08); add(s.a + (s.b - s.a) * 0.42, 'whoosh', 0.8, 1.12); } else add(s.a + (s.b - s.a) * 0.3, 'hit', 0.8, 1); } }
    const R = [...L, ...C].sort((a, b) => a.t - b.t); R.tour = 1; return R; } catch (e) { return L; }
}

/* ---------- choosing the main picture by tapping it ---------- */
const tiles = new WeakMap(), tileOf = (img, light) => { let c = tiles.get(img); if (c && c.light === light) return c; c = mk(128, 128); c.light = light; const x = c.getContext('2d'), L = lum(K.Motion.tone(img)); x.fillStyle = light ? (L > 0.72 ? '#7d828d' : '#dfe2e8') : (L < 0.3 ? '#c9cdd5' : '#40434b'); x.fillRect(0, 0, 128, 128); const s = Math.min(104 / img.width, 104 / img.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, 64 - img.width * s / 2, 64 - img.height * s / 2, img.width * s, img.height * s); tiles.set(img, c); return c; };
function panel() {
  try {
    const box = document.getElementById('packSet2'), auto = box && box.querySelector('button[data-k="star"][data-o="auto"]'); if (!auto || !Packs.app) return; const st = Packs.app.st(), row = auto.closest('.row,.pkw'); if (!row) return; const v = Packs.vals(ID), F = Comp.FMT[st.fmt], L = [];
    for (const l of st.layers || []) { if (l.type !== 'image' || l.on === false || !l.psd || l.psd.text != null || /^(headline|text|bg)$/.test(l.role || '')) continue; const img = Packs.app.pic('pic:' + l.asset); if (!img || !img.width) continue; const a = l.w * l.xf.s / F.W * (l.w * l.xf.s * img.height / img.width) / F.H; if (a < 0.006 || a > 1.5) continue; L.push({ l, img, a }); }
    if (!G.seen) { const d = row.closest('details'); if (d) d.open = true; G.seen = 1; }
    L.sort((a, b) => b.a - a.a); const used = v.star !== 'auto' ? v.star : ((st.layers || []).filter(l => l.mo && l.mo.tour && l.mo.tour.k === 'hero').sort((a, b) => a.mo.tour.D - b.mo.tour.D)[0] || {}).id, sig = used + v.star + L.slice(0, 16).map(q => q.l.id).join(); let g = row.parentNode.querySelector('.pxpick'); if (g && g.dataset.sig === sig) return; if (g) g.remove(); if (!L.length) return;
    const light = lum(getComputedStyle(document.body).backgroundColor) > 0.5; g = document.createElement('div'); g.className = 'pxpick'; g.dataset.sig = sig; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Main picture'); g.style.cssText = 'display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 8px;padding:2px 2px 6px';
    for (const q of L.slice(0, 16)) { const b = document.createElement('button'), yes = v.star === q.l.id, now = !yes && used === q.l.id, n = q.l.name || q.l.psd.name || 'Picture'; b.type = 'button'; b.dataset.px = q.l.id; b.title = n; b.setAttribute('aria-pressed', String(yes)); b.setAttribute('aria-label', n); b.style.cssText = `position:relative;padding:0;border:0;background:none;border-radius:10px;aspect-ratio:1;cursor:pointer;outline:2px ${yes ? 'solid var(--acc)' : now ? 'dashed var(--acc)' : 'solid transparent'};outline-offset:2px`; const c = mk(128, 128); c.getContext('2d').drawImage(tileOf(q.img, light), 0, 0); c.style.cssText = 'width:100%;height:100%;display:block;border-radius:10px'; b.append(c); g.append(b); }
    row.after(g);
  } catch (e) { console.warn(e); }
}
function tap(e) { const b = e.target.closest && e.target.closest('button[data-px]'); if (!b || !Packs.LIST[ID]) return; e.preventDefault(); e.stopPropagation(); const st = Packs.app.st(), v = Packs.vals(ID); st.pre = { ...(st.pre || {}), [ID]: { ...((st.pre || {})[ID] || {}), star: v.star === b.dataset.px ? 'auto' : b.dataset.px } }; document.getElementById('smFeel').dispatchEvent(new Event('change', { bubbles: true })); setTimeout(panel, 0); }

/* ---------- joining the app: once, and only while a design uses this style ---------- */
const G = window.__parallax = window.__parallax || {}; G.api = { frame, layer, clicks, panel, tap }; G.P = null; G.v = null;
const used = st => !!Packs.LIST[ID] && !!planOf(st);
if (!G.in) {
  G.in = 1; const cd = Comp.draw, md = K.Motion.draw;
  Comp.draw = function (...a) { return used(a[1]) ? G.api.frame(cd, Comp, a) : cd.apply(Comp, a); };
  K.Motion.draw = function (...a) { return a[1] && a[1].mo && a[1].mo.tour && Packs.LIST[ID] ? G.api.layer(md, K.Motion, a) : md.apply(K.Motion, a); };
  if (typeof Snd !== 'undefined') for (const n of ['mix', 'ready']) { const f = Snd[n]; if (f) Snd[n] = function (L, ...r) { const st = Packs.app && Packs.app.st(); return f.call(Snd, used(st) ? G.api.clicks(L, r[2]) : L, ...r); }; }
}
if (!document.getElementById('lvcss')) { const e = document.createElement('style'); e.id = 'lvcss'; e.textContent = '.pkb .seg,.pkb .row.sg>.seg{flex-wrap:wrap;min-width:0}.pkb .seg button{min-width:0;max-width:100%;padding:0 9px;overflow:hidden;text-overflow:ellipsis}.pkb .row>*{min-width:0}.pkb .row label,.pkb .row>span,.pkb .pkw>span{overflow-wrap:anywhere}.pkb .stfilter.wrap{flex-wrap:wrap}'; document.head.append(e); }
if (!G.box) { const box = document.getElementById('packSet2'); if (box) { G.box = 1; box.addEventListener('click', e => G.api.tap(e), true); new MutationObserver(() => G.api.panel()).observe(box, { childList: true }); } }
return { controls, style, after };
