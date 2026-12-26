// Live design: one design is built on a design screen, as if somebody is making it right now.
const ID = 'livedesign', HOT = /^(woman|man|person|product)$/, WORD = /^(headline|text)$/;
const R_ = (k, label, d, min, max, step, f) => ({ t: 'range', k, label, d, min, max, step, f }), P_ = (k, label, d, opts) => ({ t: 'pick', k, label, d, opts }), S_ = (k, label, d = true) => ({ t: 'switch', k, label, d }), C_ = (k, label, d) => ({ t: 'color', k, label, d });
const controls = [
  { h: 'Working' },
  R_('pace', 'Speed', 1, 0.5, 2, 0.05, 'pct'), P_('hands', 'Mice at work', '1', [['1', 'One'], ['2', 'Two'], ['3', 'Three']]), P_('order', 'What comes first', 'real', [['real', 'Pictures'], ['words', 'Words'], ['top', 'Top down']]),
  { h: 'Removing the background' },
  S_('lasso', 'Remove a picture\u2019s background'), P_('cut', 'Which pictures?', 'auto', [['auto', 'Pick for me']]), P_('how', 'Cut with', 'lasso', [['lasso', 'Lasso'], ['click', 'One click']]), P_('away', 'How the background goes', 'fall', [['fall', 'Falls off'], ['slide', 'Slides away'], ['wipe', 'Wiped off'], ['fade', 'Fades']]), C_('photo', 'Photo background', '#cfd4dc'),
  { h: 'Tools' },
  S_('grow', 'Pull the headline bigger by its corner'), S_('pour', 'Pour colour into the shapes'), S_('lines', 'Lining-up guides'),
  { h: 'Screen' },
  C_('screen', 'Screen colour', '#1d1e22'), R_('room', 'Space around the design', 0.2, 0, 0.35, 0.01, 'pct'), R_('follow', 'Camera follows the work', 0.55, 0, 1, 0.05, 'pct'), S_('bar', 'Tool bar'), S_('list', 'Layer pictures'), P_('page', 'Empty page', 'white', [['white', 'White'], ['check', 'Checks'], ['dark', 'Dark']]),
  { h: 'Mouse and lines' },
  P_('mouse', 'Mouse', 'black', [['black', 'Black'], ['white', 'White'], ['accent', 'Coloured']]), R_('msize', 'Mouse size', 1, 0.6, 2, 0.05, 'pct'), P_('tag', 'Beside the mouse', 'tool', [['tool', 'Tool'], ['key', 'Key'], ['off', 'Nothing']]), C_('accent', 'Line colour', '#2f7bff'),
];
const style = () => ({ bpm: 110, w: 13, z: 0.8, head: 'blurup', body: 'blurup', gap: 0.2, hero: 'float', prod: 'float', amp: 0.6, blur: 0 });

/* ---------- small helpers ---------- */
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, ss = u => { u = cl(u); return u * u * (3 - 2 * u); };
const bz = e => u => Anim.bez(e, cl(u)), DRAG = bz([0.45, 0, 0.08, 1]), PULL = bz([0.4, 0, 0.12, 1]), GO = bz([0.5, 0, 0.15, 1]), CAM = bz([0.6, 0, 0.12, 1]), FILL = bz([0.72, 0, 0.12, 1]), FLOW = bz([0.3, 0, 0.3, 1]);
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const lum = c => { const m = /^#?([0-9a-f]{6})$/i.exec(c) ? parseInt(c.replace('#', ''), 16) : -1; let r, g, b; if (m >= 0) { r = m >> 16; g = (m >> 8) & 255; b = m & 255; } else { const n = (String(c).match(/[\d.]+/g) || [128, 128, 128]).map(Number); [r, g, b] = n; } return (r * 0.299 + g * 0.587 + b * 0.114) / 255; };

/* ---------- the edge of a cut-out, as the few points a lasso would click ---------- */
const edges = new WeakMap();
function edgeOf(img) {
  if (edges.has(img)) return edges.get(img);
  const q = Math.min(1, 440 / Math.max(img.width, img.height)), iw = Math.max(2, Math.round(img.width * q)), ih = Math.max(2, Math.round(img.height * q)), P = 10, W = iw + P * 2, H = ih + P * 2, N = W * H, c = mk(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, P, P, iw, ih);
  const d = x.getImageData(0, 0, W, H).data, on = new Uint8Array(N); let soft = 0, hard = 0; for (let i = 3; i < d.length; i += 4) { if (d[i] > 90) soft++; if (d[i] > 215) hard++; } const cut = hard > soft * 0.5 ? 200 : 90; // a soft shadow is not part of the thing being cut
  let x0 = W, y0 = H, x1 = -1, y1 = -1, n = 0; for (let y = P; y < H - P; y++) for (let i = P; i < W - P; i++) if (d[(y * W + i) * 4 + 3] > cut) { on[y * W + i] = 1; n++; }
  // the pieces of a mask, biggest first
  const pieces = (M, want) => { const id = new Int32Array(N), L = [], Q = new Int32Array(N); let at = 0; for (let s = 0; s < N; s++) if (M[s] === want && !id[s]) { at++; let h = 0, e = 0, rim = 0; Q[e++] = s; id[s] = at; while (h < e) { const p = Q[h++], X = p % W, Y = (p / W) | 0; if (X < 1 || Y < 1 || X > W - 2 || Y > H - 2) { rim = 1; continue; } for (const o of [1, -1, W, -W]) if (M[p + o] === want && !id[p + o]) { id[p + o] = at; Q[e++] = p + o; } } L.push({ id: at, n: e, s, rim }); } L.sort((a, b) => b.n - a.n); return { id, L }; };
  let R = null; const A = pieces(on, 1), big = A.L.length ? A.L[0].n : 0;
  if (big > 60) {
    const keep = new Set(A.L.filter(p => p.n > big * 0.012 && p.n > 30).map(p => p.id)); n = 0; for (let p = 0; p < N; p++) if (on[p]) { if (!keep.has(A.id[p])) on[p] = 0; else { n++; const X = p % W, Y = (p / W) | 0; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } } // stray specks are left out
    let tint = ''; { const ring = [], all = [], D = 6; for (let y = D; y < H - D; y += 2) for (let i = D; i < W - D; i += 2) { const p = y * W + i; if (!on[p]) continue; const o = p * 4, c = [d[o], d[o + 1], d[o + 2]]; all.push(c); if (!on[p - D] || !on[p + D] || !on[p - D * W] || !on[p + D * W]) ring.push(c); } // some cut-outs still carry a rim of their old background: then the photo gets that colour
      if (ring.length > 30) { const V = ring.filter(c => Math.max(...c) - Math.min(...c) > 70), near = (A, m) => A.filter(c => Math.hypot(c[0] - m[0], c[1] - m[1], c[2] - m[2]) < 75).length / A.length; if (V.length > ring.length * 0.3) { const m = [0, 1, 2].map(j => V.map(c => c[j]).sort((a, b) => a - b)[V.length >> 1]); if (near(ring, m) > 0.3 && near(all, m) < 0.3) tint = `rgb(${m.join(',')})`; } } }
    const fat = new Uint8Array(N); for (let y = 2; y < H - 2; y++) for (let i = 2; i < W - 2; i++) if (on[y * W + i]) for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) if (a * a + b * b < 6) fat[(y + a) * W + i + b] = 1; // a hair's width outside the edge
    const B = pieces(fat, 1), C = pieces(fat, 0), out = B.L.filter(p => p.n > B.L[0].n * 0.02).slice(0, 6), gaps = C.L.filter(p => !p.rim && p.n > Math.max(70, n * 0.004)).slice(0, 5), DIR = [[-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1]];
    const walk = (id, p) => { const is = (a, b) => a >= 0 && b >= 0 && a < W && b < H && id[b * W + a] === p.id, L = []; let px = p.s % W, py = (p.s / W) | 0, dir = 0; const sx = px, sy = py; for (let k = 0; k < N; k++) { L.push([px, py]); let hit = 0; for (let j = 0; j < 8; j++) { const v = (dir + j) % 8, a = px + DIR[v][0], b = py + DIR[v][1]; if (is(a, b)) { px = a; py = b; dir = (v + 6) % 8; hit = 1; break; } } if (!hit || (px === sx && py === sy && k > 2)) break; } return L; };
    const thin = (A, e) => { const K = new Uint8Array(A.length), S = [[0, A.length - 1]]; K[0] = K[A.length - 1] = 1; while (S.length) { const [i, j] = S.pop(), a = A[i], b = A[j], h = Math.hypot(b[0] - a[0], b[1] - a[1]); let m = 0, k = 0; for (let t = i + 1; t < j; t++) { const v = h < 0.01 ? Math.hypot(A[t][0] - a[0], A[t][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - A[t][1]) - (a[0] - A[t][0]) * (b[1] - a[1])) / h; if (v > m) { m = v; k = t; } } if (m > e) { K[k] = 1; S.push([i, k], [k, j]); } } return A.filter((_, i) => K[i]); };
    const raw = [...out.sort((a, b) => a.s % W - b.s % W).map(p => walk(B.id, p)), ...gaps.map(p => walk(C.id, p))].filter(L => L.length > 14), ring = (L, e) => { let far = 0, fd = 0; L.forEach((p, i) => { const v = Math.hypot(p[0] - L[0][0], p[1] - L[0][1]); if (v > fd) { fd = v; far = i; } }); return [...thin(L.slice(0, far + 1), e).slice(0, -1), ...thin([...L.slice(far), L[0]], e).slice(0, -1)]; };
    let S = []; for (let e = 0.75; e < 9; e *= 1.2) { S = raw.map(L => ring(L, e)); if (S.reduce((q, L) => q + L.length, 0) <= 170) break; } S = S.filter(L => L.length > 3);
    if (S.length) R = { tint, one: big / Math.max(1, A.L.reduce((q, p) => q + p.n, 0)), loops: S.map(L => L.map(p => [+((p[0] + 0.5 - P) / iw).toFixed(4), +((p[1] + 0.5 - P) / ih).toFixed(4)])), box: [(x0 - P) / iw, (y0 - P) / ih, (x1 + 1 - P) / iw, (y1 + 1 - P) / ih], full: n / ((x1 - x0 + 1) * (y1 - y0 + 1)) };
  }
  edges.set(img, R); return R;
}
const loopsOf = q => q.loops || (q.pts ? [q.pts] : []), rides = new WeakMap(); // how far along the edge each point is, so the mouse keeps one steady speed
const rideOf = (q, w, h) => { let r = rides.get(q); if (r) return r; const L = loopsOf(q), T = []; let at = 0; L.forEach((P, l) => { if (l) { const a = L[l - 1][0], b = P[0], g = Math.hypot((b[0] - a[0]) * w, (b[1] - a[1]) * h) * 0.3; T.push({ l, i: -1, at, n: g }); at += g; } P.forEach((a, i) => { const b = P[(i + 1) % P.length], n = Math.hypot((b[0] - a[0]) * w, (b[1] - a[1]) * h) + 1e-6; T.push({ l, i, at, n }); at += n; }); }); r = { T, all: at }; rides.set(q, r); return r; };
const greys = new WeakMap(); // a shape before its colour goes in
const greyOf = img => { let c = greys.get(img); if (c) return c; const q = Math.min(1, 1400 / Math.max(img.width, img.height)); c = mk(img.width * q, img.height * q); const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#c3c8d1'; x.fillRect(0, 0, c.width, c.height); greys.set(img, c); return c; };
const raws = new WeakMap(); // the picture as it was in its photo: a soft shadow in the design's colour turns into an ordinary one
const rawOf = img => { let c = raws.get(img); if (c) return c; const q = Math.min(1, 1300 / Math.max(img.width, img.height)); c = mk(img.width * q, img.height * q); const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); const I = x.getImageData(0, 0, c.width, c.height), d = I.data; for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; if (a <= 0 || a > 0.97) continue; const k = 1 - ss((a - 0.8) / 0.17); d[i] = mix(d[i], 40, k); d[i + 1] = mix(d[i + 1], 44, k); d[i + 2] = mix(d[i + 2], 54, k); d[i + 3] = 255 * a * mix(1, 0.42, k); } x.putImageData(I, 0, 0); raws.set(img, c); return c; };
const tiles = new WeakMap(); // the little picture in the layer list
const tileOf = (img, light) => { let c = tiles.get(img); if (c && c.light === light) return c; c = mk(128, 128); c.light = light; const x = c.getContext('2d'), L = lum(K.Motion.tone(img)); x.fillStyle = light ? (L > 0.72 ? '#7d828d' : '#dfe2e8') : (L < 0.3 ? '#c9cdd5' : '#40434b'); x.fillRect(0, 0, 128, 128); const s = Math.min(100 / img.width, 100 / img.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, 64 - img.width * s / 2, 64 - img.height * s / 2, img.width * s, img.height * s); tiles.set(img, c); return c; };

/* ---------- the plan: who does what, when ---------- */
function after({ out, items, U, o, D, F, tOut, v }) {
  const st = Packs.app.st(), CHAR = q => K.Motion.words(q.img, ((out[q.l.id] || {}).mo || {}).hint).list.reduce((s, w) => s + w.ch.length, 0), boxOf = M => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of M) { const w = q.g.w * F.W / 2, h = q.g.h * F.H / 2, x = q.g.cx * F.W, y = q.g.cy * F.H; x0 = Math.min(x0, x - w); x1 = Math.max(x1, x + w); y0 = Math.min(y0, y - h); y1 = Math.max(y1, y + h); } return { x0, y0, x1, y1 }; };
  const word = q => WORD.test(q.role) || (q.l.psd && q.l.psd.text != null), acts = [], zs = M => Math.min(...M.map(q => q.g.z)), big = q => q.g.w * q.g.h; let page = 0, cuts = 0, soft = 0;
  const push = (k, m, rank, lead) => { if (m.length) acts.push({ k, m, rank, lead, z: zs(m), b: boxOf(m), n: k === 'type' ? m.reduce((s, q) => s + CHAR(q), 0) : 0 }); };
  const heroes = U.filter(u => HOT.test(u.role) && !u.ghost).sort((a, b) => b.w * b.h - a.w * a.h), ids = v.lasso && v.cut && v.cut !== 'auto' ? String(v.cut).split(',').filter(id => items.some(q => q.l.id === id)) : [], mine = ids.length ? new Set(ids) : null, leadOf = u => u.m.filter(q => out[q.l.id] && !word(q)).sort((a, b) => big(b) - big(a))[0], free = u => { const q = leadOf(u), e = q && edgeOf(q.img); return !!e && e.full < 0.94; }, worth = u => { const q = leadOf(u); if (!q || !free(u)) return 0; const e = edgeOf(q.img), a = big(q); return a < 0.02 || a > 1.4 ? 0 : Math.sqrt(a) * (/woman|man|person/.test(u.role) ? 1.7 : u.role === 'product' ? 1.35 : 0.6) * (e.one > 0.8 ? 1 : 0.4) * (e.tint ? 0.6 : 1) * (e.full > 0.86 ? 0.6 : 1) * (/logo|text|button|icon|footer|header|selection|social|menu|badge/i.test(q.l.name || q.l.psd.name || '') ? 0.15 : 1); }, star = heroes.slice().sort((a, b) => worth(b) - worth(a))[0] || heroes[0];
  for (const u of U.slice().sort((a, b) => zs(a.m) - zs(b.m))) {
    const M = u.m.filter(q => out[q.l.id] && q.role !== 'skip').sort((a, b) => a.g.z - b.g.z), pics = M.filter(q => !word(q)), txt = M.filter(word); if (!M.length) continue; const w = Math.min(1, u.w), h = Math.min(1, u.h);
    const chosen = mine && pics.find(q => mine.has(q.l.id) && edgeOf(q.img)); if (chosen) { push('cut', pics, 2 + cuts++ * 0.1, chosen); for (const q of txt) push('type', [q], 4 + u.cy * 0.5); continue; } // the pictures he picked himself
    if (u.ghost) { push('soft', M, 0); continue; }
    if (u.role === 'bg') { if (!page && w * h > 0.5) { page = 1; push('page', pics.slice(0, 1), -1); push('soft', pics.slice(1), -0.9); } else push(w * h > 0.5 ? 'soft' : 'draw', pics, -0.9); }
    else if (u.role === 'shape') { const wide = w * h > 0.7; push(wide ? 'soft' : 'draw', pics, wide ? -0.5 : 1); }
    else if (u.role === 'button') push('draw', pics, 7);
    else if (HOT.test(u.role)) { const lead = pics.slice().sort((a, b) => big(b) - big(a))[0], e = lead && edgeOf(lead.img), solid = !e || e.full > 0.94; if (lead && solid && pics.length === 1) push('page2', pics, 2); else { const cut = v.lasso && !mine && u === star && !cuts && lead && !solid; if (cut) cuts = 1; push(cut ? 'cut' : 'place', pics, u === star ? 2 : 2.5); } }
    else if (u.role === 'sticker') push('turn', pics, 8);
    else push('place', pics, u.role === 'logo' ? 6 : 5);
    for (const q of txt) push('type', [q], u.role === 'button' ? 7.1 : q.role === 'headline' ? 3 : 4 + u.cy * 0.5);
  }
  if (!acts.length) return null;
  const wordy = v.order === 'words', R = a => (a.rank < 1 ? a.rank : v.order === 'top' ? 1 + (a.b.y0 / F.H) * 6 : wordy && a.k === 'type' && a.rank < 5 ? a.rank - 1.8 : a.rank) + a.z * 0.001 + (v.order === 'real' ? cl(a.b.y0 / F.H) * 0.2 : 0);
  let L = acts.sort((a, b) => R(a) - R(b));
  // things that are done alike and sit next to each other in the plan are done in one go when there are too many
  const hands = +v.hands || 1, most = 10 + hands * 2, area = a => (a.k === 'type' ? a.n * 1200 : (a.b.x1 - a.b.x0) * (a.b.y1 - a.b.y0) * 0.02);
  for (let g = 0; g < 200 && L.filter(a => a.k !== 'soft').length > most; g++) { let best = -1, bv = 1e18; for (let i = 0; i < L.length - 1; i++) if (L[i].k === L[i + 1].k && /type|draw|place|turn/.test(L[i].k) && L[i].m.length + L[i + 1].m.length < 9) { const s = area(L[i]) + area(L[i + 1]); if (s < bv) { bv = s; best = i; } } if (best < 0) break; const a = L[best], b = L[best + 1], m = [...a.m, ...b.m]; L.splice(best, 2, { ...a, m, z: Math.min(a.z, b.z), b: boxOf(m), n: Math.max(a.n, b.n), many: 1 }); }
  const head = L.filter(a => a.k === 'type' && a.rank < 3.5 && !a.many).sort((a, b) => big(b.m[0]) - big(a.m[0]))[0];
  const wayOf = a => { const q = a.lead || a.m.slice().sort((p, q) => big(q) - big(p))[0], e = edgeOf(q.img), w = q.g.w, h = q.g.h * F.H / F.W; let n = 0; if (e) for (const P of e.loops) P.forEach((p, i) => { const o = P[(i + 1) % P.length]; n += Math.hypot((o[0] - p[0]) * w, (o[1] - p[1]) * h); }); return n; }; // how long the edge is, in page widths
  for (const a of L) { const s = Math.sqrt(cl((a.b.x1 - a.b.x0) / F.W) * cl((a.b.y1 - a.b.y0) / F.H)); a.grow = a === head && v.grow; a.pour = a.k === 'draw' && v.pour; a.w = a.k === 'page' ? 0.66 : a.k === 'page2' ? 0.62 : a.k === 'soft' ? 0.35 : a.k === 'cut' ? (v.how === 'click' ? 1.3 : cl(1.35 + wayOf(a) * 0.5, 1.9, 3.2) * (L.filter(x => x.k === 'cut').length > 1 ? 0.85 : 1)) : a.k === 'type' ? cl(0.2 + a.n * 0.024, 0.34, 0.85) + (a.grow ? 0.42 : 0) : a.k === 'draw' ? 0.34 + s * 0.3 + (a.pour ? 0.2 : 0) : 0.42 + s * 0.2; }
  // one mouse does one thing at a time; with more mice, whoever is free takes the next
  const TR = 0.17, run = f => { const free = Array(hands).fill(0.42 * f); let end = 0; const done = []; for (const a of L) { if (a.k === 'soft') { a.c = -1; a.t0 = Math.max(0.1, done.length ? done[done.length - 1].t0 + 0.1 * f : 0.1); a.t1 = a.t0 + a.w * f; continue; } let c = 0; for (let i = 1; i < hands; i++) if (free[i] + i * 0.12 * f < free[c] - 0.001) c = i; let t0 = free[c] + (done.length ? TR * f : 0); for (const p of done) { const hit = Math.min(p.b.x1, a.b.x1) > Math.max(p.b.x0, a.b.x0) && Math.min(p.b.y1, a.b.y1) > Math.max(p.b.y0, a.b.y0); if (hit && p.z < a.z && /draw|page/.test(p.k)) t0 = Math.max(t0, p.t0 + (p.t1 - p.t0) * 0.8); else if (hit || p.c === c) t0 = Math.max(t0, p.t0 + 0.1); } a.c = c; a.t0 = t0; a.t1 = t0 + a.w * f; free[c] = a.t1; end = Math.max(end, a.t1); done.push(a); } return Math.max(end, ...L.map(a => a.t1)); };
  const stay = o.out ? tOut : D, need = run(1 / v.pace), room = Math.max(1, stay - 0.95 - Math.min(1.5, stay * 0.2)), f = (room < need ? room / need : cl((stay - 4.6) / need, 1, 1.6)) / v.pace; run(f);
  if (room / need < 0.86 && (!v._len || Math.abs(v._len - D) < 0.05)) { // the first time, the video is made long enough for all this work
    const want = Math.min(20, Math.ceil((need + 0.95 + 1.5 + (o.out ? 1.12 : 0)) * 2) / 2); st.pre = { ...(st.pre || {}), [ID]: { ...((st.pre || {})[ID] || {}), _len: Math.max(want, 1) } }; if (want > D + 0.4) setTimeout(() => { const a = document.getElementById('smLen'), b = document.getElementById('smFeel'); if (!a || !b || b.value !== 'pk-' + ID || +a.value >= want) return; a.value = want; a.dispatchEvent(new Event('input', { bubbles: true })); b.dispatchEvent(new Event('change', { bubbles: true })); }, 30);
  }
  L.forEach((a, g) => {
    const lead = a.lead || a.m.slice().sort((p, q) => big(q) - big(p))[0], low = a.m.slice().sort((p, q) => p.g.z - q.g.z)[0], M = [lead, ...a.m.filter(q => q !== lead)], dur = a.t1 - a.t0, gap = a.many ? Math.min(0.05, dur * 0.08) : 0, cx = (a.b.x0 + a.b.x1) / 2, side = cx < F.W * 0.42 ? -1 : cx > F.W * 0.58 ? 1 : g % 2 ? 1 : -1;
    const wide = (a.b.x1 - a.b.x0) > F.W * 0.75, dx = wide ? 0 : side < 0 ? -(a.b.x1 + F.W * 0.03) : F.W * 1.03 - a.b.x0, dy = wide ? F.H * 1.03 - a.b.y0 : (a.b.y1 - a.b.y0) * 0.35 * (g % 3 ? 1 : -1);
    M.forEach((q, j) => {
      const r = out[q.l.id], l = q.l, b = { x: l.x, y: l.y, s: l.xf.s, r: l.xf.r, o: l.xf.o }, t0 = +(a.t0 + j * gap).toFixed(4), t1 = +Math.min(D - 0.05, a.t1 + j * gap).toFixed(4), n = a.k === 'type' ? CHAR(q) : 0, key = (p, t, e) => ({ t: +Math.min(D, t).toFixed(4), x: p.x, y: p.y, s: p.s, r: p.r, o: p.o, e: e || [0.45, 0, 0.08, 1] });
      const lv = { g, k: a.k, j, c: a.c, gap }; if (/place|turn|cut/.test(a.k)) { lv.dx = +dx.toFixed(1); lv.dy = +dy.toFixed(1); } if (a.k === 'turn') lv.dr = side * 24; if (a.k === 'cut') { const e = edgeOf(lead.img); if (q === lead) { lv.loops = e.loops; lv.pb = e.box; if (e.tint) lv.tint = e.tint; } if (q === low) lv.under = 1; if (v.how === 'click') lv.how = 'click'; } if (a.grow) lv.grow = 0.6; if (a.pour) lv.pour = 1; if (a.k === 'soft') lv.gap = 0;
      const KS = [key({ ...b, x: b.x + (lv.dx || 0), y: b.y + (lv.dy || 0), o: 0 }, t0), key(b, t1)], old = r.mo || {}, m = { live: lv, fl: 1 }; if (old.hint) m.hint = old.hint;
      m.in = n ? { type: 'type', t0, dur: +(t1 - t0).toFixed(4), gap: +((t1 - t0) * (a.grow ? 0.5 : 0.84) / Math.max(1, n)).toFixed(5) } : { type: 'none', t0, dur: +(t1 - t0).toFixed(4), fade: 0, blur: 0 };
      if (o.loop && old.life && HOT.test(q.role)) m.life = { ...old.life, t0: +(L.reduce((s, x) => Math.max(s, x.t1), 0) + 0.95).toFixed(3), t1: stay };
      if (o.out) { KS.push(key(b, tOut), key(b, D)); m.out = { t0: tOut, dur: 0.01, blur: 0, gap: 0.05, keep: true }; }
      r.keys = KS; r.mo = m;
    });
  });
  setTimeout(panel, 0); return 'keys';
}

/* ---------- reading the plan back from the timeline, so moved clips take their mouse along ---------- */
const liveOf = (l, ks) => { const m = l && l.mo, q = m && m.live; return q && ks && ks.length > 1 && m.in && m.in.t0 >= 0 && ks[(m.ki || 0) + 1] ? q : null; };
function scan(st, as, D, v) {
  const G = new Map(), by = {}; let out = D + 9;
  for (const id of st.order) { const l = (st.layers || []).find(q => q.id === id); if (!l || l.on === false || l.type !== 'image') continue; const ks = Anim.keys(st, id), q = liveOf(l, ks); if (!q) continue; const i = l.mo.ki || 0, A = ks[i], B = ks[i + 1], img = as.assets && as.assets[l.asset]; if (!img) continue; if (!G.has(q.g)) G.set(q.g, { g: q.g, k: q.k, c: q.c, m: [] }); G.get(q.g).m.push({ l, q, img, B, a: A.t, d: Math.max(0.02, B.t - A.t), w: l.w, h: l.w * img.height / img.width }); if (l.mo.out && ks[l.mo.ko]) out = Math.min(out, ks[l.mo.ko].t); }
  if (!G.size) return null; const L = [];
  for (const g of G.values()) {
    g.m.sort((a, b) => a.q.j - b.q.j); const p = g.lead = g.m[0]; g.t0 = p.a; g.d = p.d; g.t1 = p.a + p.d; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const m of g.m) { const at = p.a + (m.q.j - p.q.j) * (m.q.gap || 0); if (Math.abs(m.a - at) < 0.4) { m.a = at; m.d = p.d; } by[m.l.id] = { ...m, act: g }; const r = m.B.r * Math.PI / 180, C = Math.abs(Math.cos(r)), S = Math.abs(Math.sin(r)), w = (m.w * C + m.h * S) * m.B.s / 2, h = (m.w * S + m.h * C) * m.B.s / 2; x0 = Math.min(x0, m.B.x - w); x1 = Math.max(x1, m.B.x + w); y0 = Math.min(y0, m.B.y - h); y1 = Math.max(y1, m.B.y + h); }
    if (/page/.test(g.k)) { const F = Comp.FMT[st.fmt]; x0 = cl(x0, 0, F.W); y0 = cl(y0, 0, F.H); x1 = cl(x1, 0, F.W); y1 = cl(y1, 0, F.H); } Object.assign(g, { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }); L.push(g);
  }
  L.sort((a, b) => a.t0 - b.t0 || a.g - b.g); const E0 = Math.max(...L.map(a => a.t1)) + 0.12, E1 = E0 + 0.83; return { L, by, E0, E1: Math.min(E1, Math.max(E0 + 0.2, out)), out };
}
const TOOL = { page: 'frame', page2: 'frame', draw: 'shape', place: 'move', turn: 'move', cut: 'lasso', type: 'type' }, NAME = { pick: 'Remove background', move: 'Move', lasso: 'Lasso', frame: 'Picture', shape: 'Shape', type: 'Type', fill: 'Colour', scale: 'Scale', turn: 'Rotate' }, KEYS = { pick: 'W', move: 'V', lasso: 'L', frame: 'K', shape: 'U', type: 'T', fill: 'G', scale: 'S', turn: 'R' };
const CUTS = { lasso: [0.18, 0.25, 0.72, 0.79], click: [0.3, 0.42, 0.46, 0.66] }, cutOf = q => CUTS[q.how] || CUTS.lasso; // photo in, first point, loop closed, background goes
// where the mouse is in one job, which tool it holds, and the box being worked on
function job(a, p) {
  const u = cl(p), q = a.lead.q, o = { tool: TOOL[a.k], box: { x: a.x0, y: a.y0, w: a.w, h: a.h } };
  if (a.k === 'page' || a.k === 'page2') { const e = PULL(u / 0.86); o.box = { x: a.x0, y: a.y0, w: a.w * e, h: a.h * e }; o.x = a.x0 + a.w * e; o.y = a.y0 + a.h * e; o.size = u < 0.98; o.press = u < 0.88; return o; }
  if (a.k === 'draw') { const z = q.pour ? 0.6 : 0.88, e = PULL(u / z); o.box = { x: a.x0, y: a.y0, w: a.w * e, h: a.h * e }; const g = q.pour ? GO((u - z) / 0.14) : 0; o.x = mix(a.x0 + a.w * e, a.x0 + a.w * 0.72, g); o.y = mix(a.y0 + a.h * e, a.y0 + a.h * 0.55, g); o.size = u < z; o.press = u < z || (u > 0.71 && u < 0.8); if (q.pour && u > z + 0.03) { o.tool = 'fill'; o.ink = a.lead.img; } return o; }
  if (a.k === 'place' || a.k === 'turn') { const e = DRAG(u / 0.88), dx = q.dx * (1 - e), dy = q.dy * (1 - e); o.box.x += dx; o.box.y += dy; o.x = a.x0 + a.w * 0.58 + dx; o.y = a.y0 + a.h * 0.56 + dy; o.press = u < 0.9; o.snap = ss((u - 0.42) / 0.12); if (a.k === 'turn' && u > 0.3) o.tool = 'turn'; return o; }
  if (a.k === 'cut') {
    const CUT = cutOf(q), e = DRAG(u / CUT[0]), m = a.lead, B = q.pb, s = m.B.s, X = f => m.B.x + (f - 0.5) * m.w * s, Y = f => m.B.y + (f - 0.5) * m.h * s, dx = q.dx * (1 - e), dy = q.dy * (1 - e), px = (B[2] - B[0]) * 0.07, py = (B[3] - B[1]) * 0.05; o.photo = { x: X(B[0] - px) + dx, y: Y(B[1] - py) + dy, w: (B[2] - B[0] + px * 2) * m.w * s, h: (B[3] - B[1] + py * 2) * m.h * s }; o.loops = loopsOf(q).map(L => L.map(p => [X(p[0]) + dx, Y(p[1]) + dy])); const Z = o.loops, P = Z[0], g = [mix(X(B[0]), X(B[2]), 0.55) + dx, mix(Y(B[1]), Y(B[3]), 0.5) + dy];
    if (u < CUT[0]) { o.tool = 'move'; [o.x, o.y] = g; o.press = 1; o.box = o.photo; o.n = -1; return o; } o.box = null;
    if (q.how === 'click') { o.tool = 'pick'; const k = GO((u - CUT[0]) / (CUT[1] - CUT[0])); o.x = g[0]; o.y = mix(g[1], g[1] - a.h * 0.06, k); o.press = u > CUT[1] - 0.03 && u < CUT[2]; o.closed = u >= CUT[2]; o.n = o.closed ? 1 : -1; if (u > CUT[3]) { const w = GO((u - CUT[3]) / 0.3); o.x += w * a.w * 0.06; o.y += w * a.h * 0.06; } return o; }
    if (u < CUT[1]) { const k = GO((u - CUT[0]) / (CUT[1] - CUT[0])); o.x = mix(g[0], P[0][0], k); o.y = mix(g[1], P[0][1], k); o.n = -1; return o; }
    const V = rideOf(q, m.w, m.h), f0 = cl((u - CUT[1]) / (CUT[2] - CUT[1])), f = mix(f0, ss(f0), 0.4) * V.all; let i = V.T.length - 1; while (i > 0 && V.T[i].at > f) i--; const Q = V.T[i], k = cl((f - Q.at) / Q.n), A = Q.i < 0 ? Z[Q.l - 1][0] : Z[Q.l][Q.i], C = Q.i < 0 ? Z[Q.l][0] : Z[Q.l][(Q.i + 1) % Z[Q.l].length]; o.closed = f0 >= 1; o.n = 1; o.l = Q.l; o.i = Q.i; o.x = mix(A[0], C[0], o.closed ? 1 : k); o.y = mix(A[1], C[1], o.closed ? 1 : k); o.press = Q.i >= 0 && !o.closed; if (o.closed) { const w = GO((u - CUT[3]) / 0.12); o.y += w * a.h * 0.05; o.x += w * a.w * 0.05; } return o;
  }
  if (a.k === 'type') {
    const G = q.grow, t0 = 0.08, t1 = G ? 0.58 : 0.92, z = G ? mix(G, 1, PULL((u - 0.68) / 0.3)) : 1; o.box = { x: a.x0, y: a.y0, w: a.w * z, h: a.h * z }; const lh = Math.min(a.h * z, a.w * 0.2) * 0.5, away = GO((u - t0) / 0.22), sx = a.x0 + a.h * 0.04, sy = a.y0 + lh; o.x = mix(sx, a.x0 + a.w * z * 0.5, away * 0.5); o.y = mix(sy, a.y0 + a.h * z + a.h * 0.25 + 26, away); o.dim = away; o.typing = cl((u - t0) / (t1 - t0)); o.press = u < 0.1;
    if (G && u > t1) { const k = GO((u - t1) / 0.1); o.dim = 1 - k; o.tool = 'scale'; o.x = mix(o.x, a.x0 + a.w * z, k); o.y = mix(o.y, a.y0 + a.h * z, k); o.press = u > 0.68; o.pct = u > 0.66 ? z : 0; } return o;
  }
  return o;
}
function mouseAt(S, c, t, F) { // the mouse travels from the last job to the next one
  const L = S.L.filter(a => a.c === c); if (!L.length) return null; let i = -1; while (i < L.length - 1 && L[i + 1].t0 <= t) i++; const a = L[i], b = L[i + 1];
  if (a && t <= a.t1) return { ...job(a, (t - a.t0) / a.d), a, p: (t - a.t0) / a.d };
  const from = a ? job(a, 1) : { x: F.W * (0.93 - c * 0.3), y: F.H * 1.3, tool: b ? TOOL[b.k] : 'move' }, to = b ? job(b, 0) : { x: F.W * (0.86 - c * 0.2), y: F.H * 1.16, tool: 'move' }, T1 = b ? b.t0 : S.E0 + 0.35, T0 = Math.max(a ? a.t1 : 0, T1 - 0.55), u = T1 > T0 ? (t - T0) / (T1 - T0) : 1, k = GO(u), dx = to.x - from.x, dy = to.y - from.y, bow = Math.sin(Math.PI * cl(k)) * 0.09 * (i % 2 ? 1 : -1);
  return { x: from.x + dx * k - dy * bow, y: from.y + dy * k + dx * bow, tool: u > 0.35 ? to.tool : from.tool, a, p: 1 + (t - (a ? a.t1 : 0)), rest: a ? a.t1 : 0 };
}
function camera(S, t, F, v) { // zoomed out over the screen, leaning towards the work, then full size
  const z0 = 1 - v.room, base = [z0, 0.5, 0.5], T = [[0, base]], f = v.follow;
  for (const a of S.L) if (a.c === 0 || (a.c > 0 && a.k === 'cut')) { const w = cl(a.w / F.W, 0.05), h = cl(a.h / F.H, 0.05), fit = cl((a.k === 'cut' ? 0.77 : 0.62) / Math.max(w, h), 1, a.k === 'cut' ? 1.6 : 1.32), z = z0 * (1 + (fit - 1) * f), cx = cl((a.x0 + a.x1) / 2 / F.W), cy = cl((a.y0 + a.y1) / 2 / F.H), k = f * 0.32 * cl((fit - 0.95) * 2.2, 0.12, 1); T.push([Math.max(0.05, a.t0 - 0.24), [z, mix(0.5, cx, k), mix(0.5, cy, k)]]); }
  let cur = base; for (let i = 1; i < T.length; i++) { const a = T[i][0]; if (t < a) break; const len = Math.min(0.85, Math.max(0.35, (T[i + 1] ? T[i + 1][0] : S.E0) - a)), end = T[i + 1] ? Math.min(t, T[i + 1][0]) : t, u = CAM((end - a) / len); cur = cur.map((q, j) => mix(q, T[i][1][j], u)); }
  const e = FILL((t - S.E0) / (S.E1 - S.E0)); return { z: mix(cur[0], 1, e), x: mix(cur[1], 0.5, e) * F.W, y: mix(cur[2], 0.5, e) * F.H, e };
}

/* ---------- drawing one layer while it is being made ---------- */
const typed = (W, u, all) => { if (u >= 1) return all; const L = W.list; let sum = 0; L.forEach((x, i) => { sum += x.ch.length + (i < L.length - 1 ? (L[i + 1].li !== x.li ? 2.6 : 1.4) : 0); }); let at = u * sum, n = 0; for (let i = 0; i < L.length; i++) { const c = L[i].ch.length; if (at < c) return n + Math.ceil(at - 0.001); n += c; at -= c + (i < L.length - 1 ? (L[i + 1].li !== L[i].li ? 2.6 : 1.4) : 0); if (at <= 0) return n; } return all; };
const calm = new WeakMap(), plain = l => { let m = calm.get(l.mo); if (!m) { m = { ...l.mo }; delete m.in; delete m.out; delete m.live; delete m.fl; m.kn = -1; calm.set(l.mo, m); } return { ...l, mo: m }; };
function layer(was, self, args) {
  const [ctx, l, img, t, D, F, k, at, ks] = args, q = liveOf(l, ks); if (!q) return was.apply(self, args);
  const i = l.mo.ki || 0, B = ks[i + 1], S = G.now, me = S && S.by[l.id], a0 = me ? me.a : ks[i].t, d = me ? me.d : Math.max(0.02, B.t - ks[i].t), p = (t - a0) / d, w = l.w, h = w * img.height / img.width, back = { x: B.x, y: B.y, s: B.s, r: B.r, o: B.o };
  if (p >= 1) return was.call(self, ctx, plain(l), img, t, D, F, k, at, ks) || back; if (p <= 0) return { ...back, s: 0.001 };
  const v = G.v, draw = (pic, x = -w / 2, y = -h / 2, ww = w, hh = h) => ctx.drawImage(pic, x, y, ww, hh), al = ctx.globalAlpha;
  ctx.save(); ctx.imageSmoothingQuality = 'high'; ctx.globalAlpha = al * B.o; const put = (dx = 0, dy = 0, dr = 0) => { ctx.translate(B.x + dx, B.y + dy); if (B.r || dr) ctx.rotate((B.r + dr) * Math.PI / 180); ctx.scale(B.s, B.s); };
  if (q.k === 'soft') { ctx.globalAlpha *= ss(p); put(); draw(img); }
  else if (q.k === 'page' || q.k === 'page2') { const e = PULL(p / 0.86), A = me && me.act; if (A) { ctx.beginPath(); ctx.rect(A.x0, A.y0, A.w * e, A.h * e); ctx.clip(); put(); } else { put(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w * e, h * e); ctx.clip(); } draw(img); }
  else if (q.k === 'draw') {
    const z = q.pour ? 0.6 : 0.88, e = Math.max(0.004, PULL(p / z)), c = q.pour ? FLOW((p - 0.72) / 0.27) : 1, A = me ? me.act : null, X0 = A ? A.x0 : B.x - w * B.s / 2, Y0 = A ? A.y0 : B.y - h * B.s / 2, AW = A ? A.w : w * B.s, AH = A ? A.h : h * B.s, all = A && A.m.length > 1;
    const one = pic => { ctx.save(); if (all) { ctx.translate(X0, Y0); ctx.scale(e, e); ctx.translate(-X0, -Y0); put(); draw(pic); } else { put(); draw(pic, -w / 2, -h / 2, w * e, h * e); } ctx.restore(); };
    if (c < 1) one(greyOf(img)); if (c > 0) { ctx.save(); if (c < 1) { const amp = Math.min(AH * 0.07, AW * 0.04) * Math.sin(Math.PI * c), y = Y0 + AH * (1 - c), n = 14; ctx.beginPath(); ctx.moveTo(X0 - 60, Y0 + AH + 60); for (let i = 0; i <= n; i++) ctx.lineTo(X0 - 60 + (AW + 120) * i / n, y + Math.sin(i * 1.1 + t * 16) * amp); ctx.lineTo(X0 + AW + 60, Y0 + AH + 60); ctx.closePath(); ctx.clip(); } one(img); ctx.restore(); }
  }
  else if (q.k === 'place' || q.k === 'turn') { const e = DRAG(p / 0.88); put(q.dx * (1 - e), q.dy * (1 - e), (q.dr || 0) * (1 - DRAG((p - 0.25) / 0.7))); draw(img); }
  else if (q.k === 'cut') {
    const A = me && me.act, CUT = cutOf(A ? A.lead.q : q), u = me ? cl((t - A.t0) / A.d) : p, e = DRAG(u / CUT[0]), J = A ? job(A, u) : null;
    if (q.under && J) {
      const R = J.photo, raw = cl((u - CUT[3]) / (0.985 - CUT[3])), go = v.away === 'wipe' ? GO(raw) : v.away === 'fade' ? raw : raw ** 1.8, side = q.dx < 0 ? -1 : 1, path = () => { for (const P of J.loops) { ctx.moveTo(P[0][0], P[0][1]); for (let n = 1; n < P.length; n++) ctx.lineTo(P[n][0], P[n][1]); ctx.closePath(); } }, tone = A.lead.q.tint || v.photo;
      const paper = () => { ctx.fillStyle = tone; ctx.fillRect(R.x, R.y, R.w, R.h); const s = ctx.createRadialGradient(R.x + R.w * 0.42, R.y + R.h * 0.3, 0, R.x + R.w * 0.5, R.y + R.h * 0.5, Math.max(R.w, R.h) * 0.8); s.addColorStop(0, 'rgba(255,255,255,.42)'); s.addColorStop(0.55, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(0,0,0,.2)'); ctx.fillStyle = s; ctx.fillRect(R.x, R.y, R.w, R.h); };
      if (go <= 0) { const lift = 1 - ss((u / CUT[0] - 0.75) / 0.35); if (lift > 0.01) { ctx.save(); ctx.shadowColor = `rgba(0,0,0,${(0.34 * lift).toFixed(3)})`; ctx.shadowBlur = 44 * k * lift; ctx.shadowOffsetY = 20 * k * lift; ctx.fillStyle = tone; ctx.fillRect(R.x, R.y, R.w, R.h); ctx.restore(); } paper(); }
      else if (go < 1) {
        if (v.away === 'wipe') { ctx.save(); ctx.beginPath(); ctx.rect(R.x - 2, R.y + R.h * go, R.w + 4, R.h * (1 - go) + 2); ctx.clip(); paper(); ctx.restore(); }
        else if (v.away === 'fade') { ctx.save(); ctx.globalAlpha *= 1 - ss(go); paper(); ctx.restore(); }
        else { ctx.save(); ctx.globalAlpha *= 1 - ss(go * 1.8); ctx.beginPath(); path(); ctx.clip('evenodd'); paper(); ctx.restore(); ctx.save(); const cx = R.x + R.w / 2, cy = R.y + R.h; if (v.away === 'slide') { ctx.globalAlpha *= 1 - ss((go - 0.7) / 0.3); ctx.translate(side * go * (side > 0 ? F.W * 1.05 - R.x : R.x + R.w + F.W * 0.05), 0); } else { ctx.globalAlpha *= 1 - ss((go - 0.4) / 0.6); ctx.translate(cx, cy + go * R.h * 0.5); ctx.rotate(go * 0.14); ctx.translate(-cx, -cy); } ctx.beginPath(); ctx.rect(R.x - 2, R.y - 2, R.w + 4, R.h + 4); path(); ctx.clip('evenodd'); paper(); ctx.restore(); }
      }
    }
    const x = cl((u - CUT[3] - 0.02) / (0.98 - CUT[3])), pop = 1 + 0.045 * Math.sin(Math.PI * x) * (1 - x) * 1.6, L0 = A ? A.lead.B : B; // free of its background, it springs up a little
    if (pop !== 1) { ctx.translate(L0.x, L0.y); ctx.scale(pop, pop); ctx.translate(-L0.x, -L0.y); }
    put(q.dx * (1 - e), q.dy * (1 - e)); const real = ss((u - CUT[3]) / 0.07), al2 = ctx.globalAlpha; if (real < 1) { ctx.globalAlpha = al2 * (1 - ss((real - 0.75) / 0.25)); draw(rawOf(img)); } if (real > 0) { ctx.globalAlpha = al2 * real; draw(img); }
  } else if (q.k === 'type') {
    const n0 = 0.08, n1 = q.grow ? 0.58 : 0.92, z = q.grow ? mix(q.grow, 1, PULL((p - 0.68) / 0.3)) : 1, W = self.words(img, l.mo.hint), all = W.list.reduce((s, x) => s + x.ch.length, 0); let left = typed(W, cl((p - n0) / (n1 - n0)), all); put(); ctx.translate(-w / 2, -h / 2); ctx.scale(z, z); let end = null;
    if (left >= all) { draw(img, 0, 0, w, h); const x = W.list[W.list.length - 1]; end = [x.r, x]; } else for (const x of W.list) { if (left <= 0) break; const m = Math.min(left, x.ch.length), x1 = x.ch[m - 1]; left -= m; ctx.drawImage(img, x.x * img.width, x.y * img.height, (x1 - x.x) * img.width, x.h * img.height, x.x * w, x.y * h, (x1 - x.x) * w, x.h * h); end = [m === x.ch.length ? x.r : x1, x]; }
    if (p < n1 + 0.08 && (p < n1 || Math.floor(t * 4) % 2 === 0)) { const x = end ? end[1] : W.list[0], X = (end ? end[0] : W.list[0].l) * w, ih = x.ih * h, th = Math.max(F.W * 0.0026, ih * 0.045) / Math.max(0.2, B.s * z); ctx.fillStyle = v.accent; ctx.fillRect(X + ih * 0.06, x.cy * h - ih * 0.62, th, ih * 1.24); }
  }
  ctx.restore(); ctx.globalAlpha = al; return back;
}

/* ---------- the screen around it ---------- */
function icon(c, n, s) { // s: half its size
  c.beginPath(); const L = (...p) => { c.moveTo(p[0] * s, p[1] * s); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i] * s, p[i + 1] * s); };
  if (n === 'move') { L(-0.55, -0.85, 0.75, -0.02, 0.12, 0.14, -0.2, 0.75); c.closePath(); c.fill(); return; }
  if (n === 'lasso') { L(-0.2, 0.62, -0.85, 0.1, -0.5, -0.7, 0.45, -0.8, 0.85, -0.1, 0.3, 0.45, -0.2, 0.62, -0.5, 0.9); } else if (n === 'frame') { c.rect(-0.8 * s, -0.7 * s, 1.6 * s, 1.4 * s); L(-0.8, 0.4, -0.25, -0.1, 0.15, 0.3, 0.42, 0.05, 0.8, 0.42); } else if (n === 'shape') { c.rect(-0.85 * s, -0.8 * s, 1.1 * s, 1.1 * s); c.moveTo(0.87 * s, 0.35 * s); c.arc(0.35 * s, 0.35 * s, 0.52 * s, 0, 7); } else if (n === 'type') { L(-0.7, -0.45, -0.7, -0.75, 0.7, -0.75, 0.7, -0.45); L(0, -0.75, 0, 0.78); L(-0.28, 0.78, 0.28, 0.78); } else if (n === 'fill') { L(-0.1, -0.85, 0.6, -0.12, -0.12, 0.6, -0.82, -0.12, -0.1, -0.85); c.moveTo(0.82 * s, 0.35 * s); c.quadraticCurveTo(0.55 * s, 0.85 * s, 0.82 * s, 0.85 * s); c.quadraticCurveTo(1.08 * s, 0.85 * s, 0.82 * s, 0.35 * s); } else if (n === 'zoom') { c.arc(-0.12 * s, -0.12 * s, 0.6 * s, 0, 7); L(0.34, 0.34, 0.85, 0.85); }
  c.stroke();
}
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }, INK = v => (v.mouse === 'white' ? ['#ffffff', '#15161a'] : v.mouse === 'accent' ? [v.accent, '#ffffff'] : ['#121317', '#ffffff']), MATES = ['', '#ff4f8b', '#12a87a'];
function pointer(c, tool, u, fill, rim) { // u: one unit of the mouse
  c.lineJoin = c.lineCap = 'round'; const two = (w, f) => { c.strokeStyle = rim; c.lineWidth = w + u * 0.16; f(); c.strokeStyle = fill; c.lineWidth = w; f(); };
  if (tool === 'type') { two(u * 0.11, () => { c.beginPath(); c.moveTo(0, -u * 0.62); c.lineTo(0, u * 0.62); c.moveTo(-u * 0.24, -u * 0.74); c.quadraticCurveTo(0, -u * 0.72, 0, -u * 0.52); c.quadraticCurveTo(0, -u * 0.72, u * 0.24, -u * 0.74); c.moveTo(-u * 0.24, u * 0.74); c.quadraticCurveTo(0, u * 0.72, 0, u * 0.52); c.quadraticCurveTo(0, u * 0.72, u * 0.24, u * 0.74); c.stroke(); }); return; }
  if (tool === 'shape' || tool === 'frame') { two(u * 0.1, () => { c.beginPath(); c.moveTo(-u * 0.62, 0); c.lineTo(u * 0.62, 0); c.moveTo(0, -u * 0.62); c.lineTo(0, u * 0.62); c.stroke(); }); return; }
  if (tool === 'scale') { two(u * 0.12, () => { c.beginPath(); c.moveTo(-u * 0.5, -u * 0.5); c.lineTo(u * 0.5, u * 0.5); c.moveTo(-u * 0.5, -u * 0.14); c.lineTo(-u * 0.5, -u * 0.5); c.lineTo(-u * 0.14, -u * 0.5); c.moveTo(u * 0.5, u * 0.14); c.lineTo(u * 0.5, u * 0.5); c.lineTo(u * 0.14, u * 0.5); c.stroke(); }); return; }
  if (tool === 'fill') { c.save(); c.translate(u * 0.98, -u * 0.62); c.lineWidth = u * 0.11; const B = () => { c.beginPath(); c.moveTo(-u * 0.12, -u * 0.6); c.lineTo(u * 0.56, u * 0.08); c.lineTo(0, u * 0.64); c.quadraticCurveTo(-u * 0.1, u * 0.7, -u * 0.18, u * 0.62); c.lineTo(-u * 0.66, u * 0.14); c.quadraticCurveTo(-u * 0.74, u * 0.04, -u * 0.66, -u * 0.06); c.closePath(); }, dark = lum(fill) > 0.8 ? '#15161a' : fill; // a tipped bucket with the colour running out of it
    B(); c.fillStyle = '#ffffff'; c.strokeStyle = '#ffffff'; c.lineWidth = u * 0.3; c.stroke(); c.fill(); c.save(); B(); c.clip(); c.fillStyle = dark; c.fillRect(-u, u * 0.06, u * 2, u); c.restore(); B(); c.strokeStyle = dark; c.lineWidth = u * 0.12; c.stroke(); c.beginPath(); c.moveTo(-u * 0.38, -u * 0.34); c.quadraticCurveTo(-u * 0.36, -u * 0.98, u * 0.02, -u * 0.84); c.quadraticCurveTo(u * 0.2, -u * 0.74, u * 0.1, -u * 0.4); c.stroke();
    c.beginPath(); c.moveTo(-u * 0.72, u * 0.1); c.quadraticCurveTo(-u * 1.16, u * 0.6, -u * 0.98, u * 0.62); c.quadraticCurveTo(-u * 0.78, u * 0.6, -u * 0.72, u * 0.1); c.strokeStyle = '#ffffff'; c.lineWidth = u * 0.2; c.stroke(); c.fillStyle = dark; c.fill(); c.strokeStyle = dark; c.lineWidth = u * 0.08; c.stroke(); c.restore(); return; }
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, u * 1.18); c.lineTo(u * 0.29, u * 0.92); c.lineTo(u * 0.48, u * 1.36); c.lineTo(u * 0.68, u * 1.27); c.lineTo(u * 0.49, u * 0.85); c.lineTo(u * 0.87, u * 0.83); c.closePath(); c.fillStyle = fill; c.strokeStyle = rim; c.lineWidth = u * 0.13; c.stroke(); c.fill();
  if (tool === 'lasso') { c.save(); c.translate(u * 1.12, u * 1.2); two(u * 0.09, () => { c.beginPath(); c.moveTo(-u * 0.05, u * 0.2); c.lineTo(-u * 0.28, 0); c.lineTo(-u * 0.12, -u * 0.26); c.lineTo(u * 0.24, -u * 0.24); c.lineTo(u * 0.3, u * 0.08); c.closePath(); c.stroke(); }); c.restore(); }
}
let tmp = null, dots = {};
function frame(was, self, args) {
  const [ctx, st, as, t0, D, opt, T] = args, v = G.v = Packs.vals(ID), F = self.FMT[st.fmt], S = scan(st, as, D, v); if (!S) return was.apply(self, args); G.now = S;
  let t = t0, undo = 0; if (S.out < D && t0 > S.out) { undo = cl((t0 - S.out) / Math.max(0.05, D - S.out - 0.1)); t = S.E1 * (1 - bz([0.45, 0, 0.55, 1])(undo)); }
  const C = camera(S, t, F, v), base = S.L.find(a => a.k === 'page' && a.w > F.W * 0.9 && a.h > F.H * 0.9), bare = base && t < base.t1; let boxes;
  try { boxes = was.call(self, ctx, st, as, t, D, bare ? { ...opt, bg: false } : opt, T); } finally { G.now = null; }
  if (C.e >= 1) return boxes;
  const cv = ctx.canvas, W = cv.width, H = cv.height, k = W / F.W, u = Math.min(F.W, F.H) / 1080, ui = 1 - cl(C.e * 1.25), dark = lum(v.screen) < 0.5, X = x => (x - C.x) * C.z + F.W / 2, Y = y => (y - C.y) * C.z + F.H / 2;
  if (!tmp || tmp.width !== W || tmp.height !== H) tmp = mk(W, H); const tc = tmp.getContext('2d'); tc.globalCompositeOperation = 'copy'; tc.drawImage(cv, 0, 0); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; ctx.clearRect(0, 0, W, H); ctx.setTransform(k, 0, 0, k, 0, 0);
  if (opt.bg) { ctx.fillStyle = v.screen; ctx.fillRect(0, 0, F.W, F.H); const g = 54 * u * C.z; ctx.fillStyle = dark ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.09)'; const ox = ((X(0) % g) + g) % g, oy = ((Y(0) % g) + g) % g, r = 1.7 * u; for (let y = oy - g; y < F.H + g; y += g) for (let x = ox - g; x < F.W + g; x += g) ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  const px = X(0), py = Y(0), pw = F.W * C.z, ph = F.H * C.z;
  if (opt.bg) { ctx.save(); ctx.shadowColor = dark ? 'rgba(0,0,0,.55)' : 'rgba(20,24,40,.28)'; ctx.shadowBlur = 46 * u * k; ctx.shadowOffsetY = 14 * u * k; ctx.fillStyle = v.page === 'dark' ? '#2b2d33' : '#ffffff'; ctx.fillRect(px, py, pw, ph); ctx.restore(); if (v.page === 'check' && bare) { const n = 24, s = pw / n; ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip(); ctx.fillStyle = '#dcdfe5'; for (let j = 0; j * s < ph; j++) for (let i = j % 2; i < n; i += 2) ctx.fillRect(px + i * s, py + j * s, s, s); ctx.restore(); } }
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(tmp, px, py, pw, ph);
  if (ui > 0.01) { ctx.save(); over(ctx, S, t, D, F, v, { C, X, Y, u, ui, dark, undo, z: C.z }); ctx.restore(); }
  ctx.restore(); if (boxes) for (const n in boxes) { const b = boxes[n]; if (b && b.w !== undefined) boxes[n] = { ...b, x: X(b.x), y: Y(b.y), w: b.w * C.z, h: b.h * C.z }; }
  return boxes;
}
const FONT = (w, s) => `${w} ${s}px "Inter", "Plus Jakarta Sans", system-ui, sans-serif`;
function chip(c, x, y, txt, u, bg, ink, al = 1, s = 21, lim = 0) { c.save(); c.globalAlpha *= al; c.font = FONT(650, s * u); const w = c.measureText(txt).width + s * u * 1.05; if (lim && x + w > lim) x = -w - s * u * 0.5; const h = s * u * 1.75; rr(c, x, y, w, h, s * u * 0.45); c.fillStyle = bg; c.fill(); c.fillStyle = ink; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(txt, x + s * u * 0.52, y + h * 0.54); c.restore(); return w; }
function over(c, S, t, D, F, v, o) {
  const { X, Y, u, ui, dark, undo, z } = o, hot = v.accent, hush = 1 - ss(undo * 12), lw = 2.6 * u, box = (b, col, al, grips) => { if (!b || al <= 0) return; const x = X(b.x), y = Y(b.y), w = b.w * z, h = b.h * z; c.save(); c.globalAlpha *= al; c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(x, y, w, h); if (grips) { const s = 11 * u; c.fillStyle = '#ffffff'; c.lineWidth = lw * 0.85; for (const i of [0, 0.5, 1]) for (const j of [0, 0.5, 1]) { if (i === 0.5 && j === 0.5) continue; if ((i === 0.5 && w < 90 * u) || (j === 0.5 && h < 90 * u)) continue; c.beginPath(); c.rect(x + w * i - s / 2, y + h * j - s / 2, s, s); c.fill(); c.stroke(); } } c.restore(); };
  const n = Math.max(1, ...S.L.map(a => a.c + 1)), M = []; for (let i = 0; i < n; i++) { const m = mouseAt(S, i, t, F); if (m) M.push([i, m]); }
  for (const [i, m] of M) {
    const col = i ? MATES[i] : hot, a = m.a; if (!a) continue; const now = t <= a.t1, J = now ? m : job(a, 1), age = now ? 0 : t - a.t1, keep = ui * (now ? 1 : 1 - ss((age - 0.12) / 0.14));
    if (a.k !== 'cut') box(J.box, col, keep, /place|turn|type|page/.test(a.k) && (a.k !== 'type' || !now || (J.typing || 0) >= 1 || m.pct) && !(now && J.size)); else if (now && J.box) box(J.box, col, keep, 1);
    if (now && J.size && J.box) { const b = J.box, s = `${Math.round(b.w)} × ${Math.round(b.h)}`; c.font = FONT(650, 21 * u); const w = c.measureText(s).width + 22 * u, bx = cl(X(b.x) + b.w * z / 2 - w / 2, 8 * u, F.W - w - 8 * u), by = Math.min(Y(b.y + b.h) + 12 * u, F.H - 44 * u); chip(c, bx, by, s, u, col, '#ffffff', keep * ss((b.w * z - 90 * u) / (60 * u))); }
    if (now && m.pct) chip(c, X(J.box.x + J.box.w) + 26 * u, Y(J.box.y + J.box.h) - 52 * u, Math.round(m.pct * 100) + '%', u, col, '#ffffff', keep * (v.tag === 'off' ? 1 : 0));
    if (v.lines && /place|turn/.test(a.k)) { const g = (now ? m.snap : 1 - ss((age - 0.05) / 0.16)) * ui; if (g > 0.01) { const cx = (a.x0 + a.x1) / 2, mid = Math.abs(cx - F.W / 2) < F.W * 0.03, gx = mid ? F.W / 2 : cx < F.W / 2 ? a.x0 : a.x1, gy = (a.y0 + a.y1) / 2, L = CAM(g); c.save(); c.strokeStyle = '#ff3d8b'; c.lineWidth = lw * 0.8; c.globalAlpha *= g; c.beginPath(); c.moveTo(X(gx), mix(Y(gy), Y(0), L)); c.lineTo(X(gx), mix(Y(gy), Y(F.H), L)); c.moveTo(mix(X(gx), X(0), L), Y(gy)); c.lineTo(mix(X(gx), X(F.W), L), Y(gy)); c.stroke(); c.restore(); } }
    if (a.k === 'cut' && now && m.loops && m.n >= 0) { // the lasso follows the edge, then the running dashes
      const Z = m.loops, p = (t - a.t0) / a.d, CUT = cutOf(a.lead.q), gone = 1 - ss((p - CUT[3]) / 0.04); c.save(); c.globalAlpha *= ui * gone; c.lineJoin = c.lineCap = 'round';
      const path = () => { c.beginPath(); Z.forEach((P, l) => { if (!m.closed && (l > m.l || (l === m.l && m.i < 0))) return; c.moveTo(X(P[0][0]), Y(P[0][1])); const whole = m.closed || l < m.l, e = whole ? P.length - 1 : m.i; for (let j = 1; j <= e; j++) c.lineTo(X(P[j][0]), Y(P[j][1])); if (whole) c.closePath(); else c.lineTo(X(m.x), Y(m.y)); }); };
      if (m.closed) { path(); c.lineCap = 'butt'; c.strokeStyle = '#ffffff'; c.lineWidth = lw * 1.15; c.stroke(); c.setLineDash([9 * u, 9 * u]); c.lineDashOffset = -t * 90 * u; c.strokeStyle = '#111216'; c.stroke(); const R = m.photo; c.strokeStyle = '#ffffff'; c.setLineDash([]); c.strokeRect(X(R.x), Y(R.y), R.w * z, R.h * z); c.setLineDash([9 * u, 9 * u]); c.strokeStyle = '#111216'; c.strokeRect(X(R.x), Y(R.y), R.w * z, R.h * z); }
      else { path(); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = lw * 2; c.stroke(); path(); c.strokeStyle = col; c.lineWidth = lw * 1.05; c.stroke(); Z.forEach((P, l) => { if (l > m.l || (l === m.l && m.i < 0)) return; const e = l < m.l ? P.length - 1 : m.i; let lx = -1e9, ly = 0; for (let j = 0; j <= e; j++) { const px = X(P[j][0]), py = Y(P[j][1]); if (j && Math.hypot(px - lx, py - ly) < 34 * u) continue; lx = px; ly = py; const s = (j ? 6.5 : 10) * u; c.beginPath(); c.rect(px - s / 2, py - s / 2, s, s); c.fillStyle = j ? '#ffffff' : col; c.fill(); c.lineWidth = lw * 0.6; c.stroke(); } }); } c.restore(); }
  }
  { const f = (t - S.E0 + 0.06) / 0.34; if (f > 0 && f < 1) for (const a of S.L) if (a.k !== 'soft') box({ x: a.x0, y: a.y0, w: a.w, h: a.h }, hot, Math.sin(Math.PI * f) * hush, 0); } // everything is selected once, then the design fills the frame
  if (v.lasso) for (const [i, m] of M) { const a = m.a; if (!a || t > a.t1 || a.k !== 'cut') continue; const q = a.lead.q, CUT = cutOf(q), p = (t - a.t0) / a.d, R = m.photo; if (v.away === 'wipe' && R && p > CUT[3]) { const g = GO((p - CUT[3]) / (0.985 - CUT[3])); if (g > 0 && g < 1) { c.save(); c.globalAlpha *= ui * Math.sin(Math.PI * g) ** 0.5; const x = X(R.x), w = R.w * z, y = Y(R.y + R.h * g); c.strokeStyle = i ? MATES[i] : hot; c.lineWidth = lw * 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke(); c.restore(); } } }
  // tool bar and layer pictures sit in the space beside the design
  const gap = F.W * v.room / 2, bw = cl(gap * 0.6, 50 * u, 74 * u), off = (1 - ui) * bw * 2.4, inset = Math.max(12 * u, (gap - bw) / 2), panel = dark ? '#2c2e34' : '#ffffff', ink = dark ? '#d5d8df' : '#3a3d45', main = M.length ? M[0][1] : null, shade = () => { c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = 20 * u * c.getTransform().a; c.shadowOffsetY = 5 * u * c.getTransform().a; };
  if (v.bar) {
    const N = ['move', 'lasso', 'frame', 'shape', 'type', 'fill', 'zoom'], ch = bw * 0.94, x = inset - off, h = ch * N.length + bw * 0.16, y = (F.H - h) / 2, tn = m => (m === 'scale' || m === 'turn' ? 'move' : m === 'pick' ? 'lasso' : m), end = t > S.E0 - 0.02; c.save(); shade(); rr(c, x, y, bw, h, bw * 0.26); c.fillStyle = panel; c.fill(); c.restore();
    const on = end ? 'zoom' : main ? tn(main.tool) : 'move'; N.forEach((q, i) => { const cx = x + bw / 2, cy = y + bw * 0.08 + ch * (i + 0.5), yes = q === on; if (yes) { rr(c, cx - bw * 0.39, cy - bw * 0.39, bw * 0.78, bw * 0.78, bw * 0.18); c.fillStyle = hot; c.fill(); } c.save(); c.translate(cx, cy); c.strokeStyle = c.fillStyle = yes ? '#ffffff' : ink; c.lineWidth = bw * 0.045; c.lineJoin = c.lineCap = 'round'; icon(c, q, bw * 0.215); c.restore(); });
  }
  if (v.list) {
    const s = bw, g = s * 0.16, x = F.W - inset - s + off, most = Math.floor(F.H * 0.66 / (s + g)), top = F.H * 0.5 - (Math.min(most, S.L.length) * (s + g) - g) / 2, seen = S.L.map(a => ({ a, e: CAM((t - a.t0 - a.d * (a.k === 'type' ? 0.05 : 0.12)) / 0.34) })).filter(q => q.e > 0); let down = 0; c.save();
    for (let i = seen.length - 1; i >= 0; i--) { const { a, e } = seen[i], y = top + down * (s + g), al = cl(most - down) * e; down += e; if (al <= 0.01) continue; c.save(); c.globalAlpha *= al; c.translate(x + (1 - e) * s * 1.1, y); c.save(); shade(); rr(c, 0, 0, s, s, s * 0.2); c.fillStyle = panel; c.fill(); c.restore(); c.save(); rr(c, 0, 0, s, s, s * 0.2); c.clip(); c.drawImage(tileOf(a.lead.img, !dark), 0, 0, s, s); c.restore(); const busy = t <= a.t1 && a.c >= 0; if (busy) { rr(c, 0, 0, s, s, s * 0.2); c.strokeStyle = a.c > 0 ? MATES[a.c] : hot; c.lineWidth = lw * 1.3; c.stroke(); } c.restore(); } c.restore();
  }
  if (undo > 0.01) { c.save(); const s = 'Undo'; c.font = FONT(650, 26 * u); const w = c.measureText(s).width + 28 * u; chip(c, F.W / 2 - w / 2, Math.max(16 * u, Y(0) - 62 * u), s, u, panel, ink, ss(undo * 9) * ss((1 - undo) * 9), 26); c.restore(); }
  for (const [i, m] of M.slice().reverse()) { // the mice are always on top
    const s = 34 * u * v.msize, col = i ? MATES[i] : hot, [f, r] = i ? [col, '#ffffff'] : INK(v), al = hush * (1 - ss((t - S.E0 - 0.1) / 0.3)); if (al <= 0.01) continue; const down = m.press && m.a && t <= m.a.t1; c.save(); c.globalAlpha *= al; c.translate(X(m.x), Y(m.y)); if (down) c.scale(0.9, 0.9); c.save(); c.shadowColor = 'rgba(0,0,0,.38)'; c.shadowBlur = 9 * u * c.getTransform().a; c.shadowOffsetY = 4 * u * c.getTransform().a; pointer(c, m.tool, s, f, r); c.restore(); pointer(c, m.tool, s, f, r);
    if (v.tag !== 'off') chip(c, s * (m.tool === 'lasso' ? 1.7 : 1.15), s * (m.tool === 'lasso' ? 1.35 : 1.05), m.pct ? Math.round(m.pct * 100) + '%' : (v.tag === 'key' ? KEYS : NAME)[m.tool] || '', u * Math.sqrt(v.msize), col, '#ffffff', 1, 21, (F.W - X(m.x)) / (down ? 0.92 : 1) - 6 * u);
    if (m.ink && m.tool === 'fill') { const q = 40 * u * Math.sqrt(v.msize), x = -q * 1.35, y = s * 0.9; rr(c, x, y, q, q, q * 0.26); c.fillStyle = K.Motion.tone(m.ink); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = lw * 1.3; c.stroke(); } c.restore(); }
}

/* ---------- mouse clicks in the sound ---------- */
function clicks(L, D) {
  try { const st = Packs.app.st(), as = { assets: {} }; for (const l of st.layers || []) if (l.type === 'image') as.assets[l.asset] = { width: 1, height: 1 }; const S = scan(st, as, D, G.v || Packs.vals(ID)); if (!S || L.live) return L; const C = [], add = (t, g, r) => C.push({ t, k: 'click', g, r: r || 1, p: 0, id: 'live' });
    for (const a of S.L) { if (a.c < 0) continue; if (a.k === 'cut' && a.lead.q.how === 'click') { add(a.t0 + 0.01, 0.34, 1); add(a.t0 + a.d * CUTS.click[1], 0.4, 1.05); } else if (a.k === 'cut') { const CUT = cutOf(a.lead.q), T0 = a.t0 + a.d * CUT[1], T1 = a.t0 + a.d * CUT[2]; add(a.t0 + 0.01, 0.34, 1); for (let q = T0, n = 0; q < T1; q += 0.15, n++) add(q, 0.2 + 0.06 * (n % 2), 1.1 + 0.05 * (n % 3)); add(T1, 0.36, 1); } else if (a.k !== 'type') add(a.t0 + 0.01, 0.34, 1); if (a.lead.q.pour) add(a.t0 + a.d * 0.72, 0.34, 0.92); }
    const R = [...L, ...C.filter(q => q.t < D)].sort((a, b) => a.t - b.t); R.live = 1; return R; } catch (e) { return L; }
}

/* ---------- the pictures to cut out are chosen by tapping them ---------- */
function panel() {
  try {
    const box = document.getElementById('packSet2'), auto = box && box.querySelector('button[data-k="cut"][data-o="auto"]'); if (!auto || !Packs.app) return; const st = Packs.app.st(), row = auto.closest('.row,.pkw'); if (!row) return;
    const v = Packs.vals(ID), on = new Set(v.cut === 'auto' ? [] : String(v.cut || '').split(',')), F = Comp.FMT[st.fmt], L = [];
    for (const l of st.layers || []) { if (l.type !== 'image' || l.on === false || !l.psd || l.psd.text != null || /^(headline|text)$/.test(l.role || '')) continue; const img = Packs.app.pic('pic:' + l.asset); if (!img || !img.width) continue; const e = edgeOf(img), a = l.w * l.xf.s / F.W * (l.w * l.xf.s * img.height / img.width) / F.H; if (!e || e.full > 0.94 || a < 0.006) continue; L.push({ l, img, a }); }
    L.sort((a, b) => on.has(b.l.id) - on.has(a.l.id) || b.a - a.a); L.sort((a, b) => b.a - a.a); const sig = L.slice(0, 18).map(q => q.l.id + (on.has(q.l.id) ? 1 : 0)).join(); let g = row.parentNode.querySelector('.lvpick'); if (g && g.dataset.sig === sig) return; if (g) g.remove(); if (!L.length) return;
    const used = v.cut === 'auto' ? new Set((st.layers || []).filter(l => l.mo && l.mo.live && l.mo.live.k === 'cut' && l.mo.live.pb).map(l => l.id)) : on, light = lum(getComputedStyle(document.body).backgroundColor) > 0.5; g = document.createElement('div'); g.className = 'lvpick'; g.dataset.sig = sig; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Pictures to cut out'); g.style.cssText = 'display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 8px;padding:2px 2px 6px';
    for (const q of L.slice(0, 18)) { const b = document.createElement('button'), yes = on.has(q.l.id), now = used.has(q.l.id), n = q.l.name || (q.l.psd && q.l.psd.name) || 'Picture'; b.type = 'button'; b.dataset.lv = q.l.id; b.title = n; b.setAttribute('aria-pressed', String(yes)); b.setAttribute('aria-label', n); b.style.cssText = `position:relative;padding:0;border:0;background:none;border-radius:10px;aspect-ratio:1;overflow:visible;cursor:pointer;outline:2px ${yes ? 'solid var(--acc)' : now ? 'dashed var(--acc)' : 'solid transparent'};outline-offset:2px`; const c = document.createElement('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(tileOf(q.img, light), 0, 0); c.style.cssText = 'width:100%;height:100%;display:block;border-radius:10px'; b.append(c); if (yes) { const i = document.createElement('i'); i.textContent = '\u2713'; i.style.cssText = 'position:absolute;right:-4px;top:-4px;width:18px;height:18px;border-radius:50%;background:var(--acc);color:var(--on-acc);font:700 11px/18px system-ui;text-align:center;font-style:normal'; b.append(i); } g.append(b); }
    row.after(g); const note = row.parentNode.querySelector('.lvnote') || document.createElement('p'); note.className = 'note lvnote'; note.textContent = on.size ? 'Only the ticked pictures get their background removed.' : 'Tap the pictures you want cut out. The dashed one is what it picked by itself.'; g.after(note);
  } catch (e) { console.warn(e); }
}
function tap(e) {
  const b = e.target.closest && e.target.closest('button[data-lv]'); if (!b || !Packs.LIST[ID]) return; e.preventDefault(); e.stopPropagation(); const st = Packs.app.st(), v = Packs.vals(ID), on = v.cut === 'auto' ? [] : String(v.cut || '').split(',').filter(Boolean), id = b.dataset.lv, L = on.includes(id) ? on.filter(q => q !== id) : [...on, id];
  st.pre = { ...(st.pre || {}), [ID]: { ...((st.pre || {})[ID] || {}), cut: L.length ? L.join() : 'auto', lasso: true } }; const S = document.getElementById('smFeel'); S.dispatchEvent(new Event('change', { bubbles: true })); setTimeout(panel, 0);
}

/* ---------- joining the app: once, and only while a design uses this style ---------- */
const G = window.__liveDesign = window.__liveDesign || {}; G.api = { frame, layer, clicks, panel, tap }; G.v = null; G.now = null;
const used = st => !!Packs.LIST[ID] && !!st && (st.layers || []).some(l => l.mo && l.mo.live);
if (!G.in) {
  G.in = 1; const cd = Comp.draw, md = K.Motion.draw;
  Comp.draw = function (...a) { return used(a[1]) ? G.api.frame(cd, Comp, a) : cd.apply(Comp, a); };
  K.Motion.draw = function (...a) { return a[1] && a[1].mo && a[1].mo.live && Packs.LIST[ID] ? G.api.layer(md, K.Motion, a) : md.apply(K.Motion, a); };
  if (typeof Snd !== 'undefined') for (const n of ['mix', 'ready']) { const f = Snd[n]; if (f) Snd[n] = function (L, ...r) { const st = Packs.app && Packs.app.st(); return f.call(Snd, used(st) ? G.api.clicks(L, r[2]) : L, ...r); }; }
}
if (!document.getElementById('lvcss')) { const e = document.createElement('style'); e.id = 'lvcss'; e.textContent = '.pkb .seg,.pkb .row.sg>.seg{flex-wrap:wrap;min-width:0}.pkb .seg button{min-width:0;max-width:100%;padding:0 9px;overflow:hidden;text-overflow:ellipsis}.pkb .row>*{min-width:0}.pkb .row label,.pkb .row>span,.pkb .pkw>span{overflow-wrap:anywhere}.pkb .stfilter.wrap{flex-wrap:wrap}'; document.head.append(e); }
if (!G.box) { const box = document.getElementById('packSet2'); if (box) { G.box = 1; box.addEventListener('click', e => G.api.tap(e), true); new MutationObserver(() => G.api.panel()).observe(box, { childList: true }); } }
return { controls, style, after };
