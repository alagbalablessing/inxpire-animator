// Decides what every PSD layer is, which layers must move together, and how the whole flyer is choreographed.
const Smart = (() => {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const KEY = [[/\b(bg|back ?ground|backdrop|base colou?r)\b/, 'bg'], [/\blogo\b|brand ?mark|wordmark/, 'logo'], [/\b(btn|button|cta)\b|shop now|order now|buy now|call now/, 'button'], [/\bhead(line|ing|er text)?\b|\btitle\b/, 'headline'], [/\b(text|body ?copy|copy text|caption|price|date|sub ?title|subcaption|paragraph)\b/, 'text'], [/sticker|\bicons?\b|emoji|badge/, 'sticker'], [/\b(shape|blob|frame|glow|gradient|pattern|texture|overlay|line)\b/, 'shape'], [/\b(woman|girl|lady|female)\b/, 'woman'], [/\b(man|boy|guy|male)\b/, 'man'], [/\b(subject|model|person|people|human|portrait|player)\b/, 'person'], [/\b(i?phone|product|shoes?|sneakers?|bottle|watch|laptop|bag|perfume|cream|gadget|device|food|car)\b/, 'product']];
  const AUTO = /^(layer|group|shape|rectangle|rounded rectangle|ellipse|polygon|triangle|path|image|img|picture|screenshot|whatsapp|hf_|photo-|\d)/;
  // "Layer 1 copy 2" says nothing about the layer, so the trailing "copy" is dropped
  const clean = n => String(n || '').toLowerCase().replace(/\s+copy(\s+\d+)?$/g, '').replace(/[_·|]+/g, ' ').trim();
  const hint = n => { for (const [re, r] of KEY) if (re.test(n)) return r; return null; };
  const cls = r => r === 'woman' || r === 'man' ? 'person' : r === 'headline' ? 'text' : r;

  // things flyers are usually selling count for more than things they rarely show
  const COMMON = /phone|iPhone|laptop|watch|headphones|earbuds|speaker|camera|TV|sneakers|shoes|heels|bag|perfume|skin cream|lotion|wig|food|rice|burger|pizza|chicken|shawarma|cake|drink|car|SUV|house|building|sofa|gift|game controller|power bank|makeup|lipstick|dress|shirt|hoodie|jewellery|necklace/i;
  const likely = top => { const w = top.map(([n, v]) => [n, v * (COMMON.test(n) && n !== 'suitcase' ? 2.5 : 0.5)]), s = w.reduce((a, b) => a + b[1], 0) + Math.max(0, 1 - top.reduce((a, b) => a + b[1], 0)) * 0.8; return w.map(([n, v]) => [n, v / s]).sort((a, b) => b[1] - a[1])[0]; };

  /* items: [{l, img, g:{w,h,cx,cy,ar,z}, look, pre}] ordered bottom to top. Adds role and why. */
  function assign(items) {
    const live = items.filter(q => q.l.psd.text != null), sizes = [];
    const cover = g => Math.max(0, Math.min(1, g.cx + g.w / 2) - Math.max(0, g.cx - g.w / 2)) * Math.max(0, Math.min(1, g.cy + g.h / 2) - Math.max(0, g.cy - g.h / 2));
    items.forEach((q, i) => {
      const g = q.g, nm = clean(q.l.psd.name), auto = AUTO.test(nm), grp = clean((q.l.psd.group || '').split(' / ').pop()), pre = q.pre || (q.look && q.look.pre), cov = cover(g);
      if (q.l.psd.text != null) { q.role = 'text'; q.why = 'text layer'; const n = q.l.psd.text.split(/[\r\n\u0003]+/).filter(v => v.trim()).length || 1; sizes.push([q, g.h * 1350 / Math.max(n, Motion.words(q.img, hintOf(q)).lines)]); return; }
      const L = {}; const P = q.look ? q.look.p : null;
      for (const c of ['bg', 'person', 'product', 'text', 'logo', 'button', 'sticker', 'shape']) L[c] = P ? Math.log(P[c] + 1e-4) : -2;
      const add = (c, v) => { L[c] += v; };
      // names are strong hints when a designer typed them, weak when Photoshop did
      const clipped = (q.l.psd.clips || 0) > 0, h1 = clipped ? null : auto ? (/^(rectangle|rounded|ellipse|polygon|triangle|shape|path)/.test(nm) ? 'vec' : null) : hint(nm), h2 = hint(grp);
      if (h1 === 'vec') { add('shape', 2); add('button', 1.5); } else if (h1) add(cls(h1), 3.2);
      if (h2 && !h1) add(cls(h2), 1.4);
      if (q.l.psd.vector) { add('shape', 1.5); add('button', 1); add('person', -3); add('product', -2); }
      // where it sits and how big it is
      const solid = pre ? pre.solid : 1, soft = pre ? pre.soft : 0, flat = pre && pre.cols <= 2 && solid > 0.96;
      if (cov < 0.5) add('bg', -5);
      if (cov > 0.88 && solid > 0.9) add('bg', i < items.length / 2 ? 3 : 1.5);
      if (cov > 0.75 && soft > 0.35) add('bg', 2.5);
      if (cov > 0.5 && solid < 0.72 && soft < 0.3) add('bg', -3.5);
      if (i === 0 && cov > 0.6) add('bg', 2);
      if (cov > 0.13) { add('sticker', -2.5); add('logo', -2); add('button', -2.5); }
      if (cov > 0.3) { add('text', -1); add('logo', -2); }
      if (flat && cov < 0.09 && g.ar > 1.7 && g.ar < 8) add('button', 1.4);
      if (flat) { add('person', -4); add('product', -3); add('logo', -1.5); }
      if (g.ar > 12 || g.ar < 1 / 12) add('shape', 2);
      const e = Object.entries(L).sort((a, b) => b[1] - a[1]), top = e[0][0], den = e.reduce((s, x) => s + Math.exp(x[1] - e[0][1]), 0), sure = Math.round(100 / den), pct = `${Math.min(99, sure)}% sure`;
      q.role = top; q.sure = sure / 100; q.why = P ? `AI: ${pct}` : 'by its size and shape';
      if (h1 && h1 !== 'vec' && cls(h1) === top) q.why = `named “${q.l.psd.name.slice(0, 22)}”`;
      if (top === 'person') { const w = q.look ? q.look.woman : 0.5; q.role = h1 === 'woman' || h1 === 'man' ? h1 : w > 0.72 ? 'woman' : w < 0.28 ? 'man' : 'person'; if (P) q.why = `AI: ${q.role}, ${pct}`; }
      if (top === 'product' && P) { const [n, v] = likely(q.look.top); q.why = v > 0.5 ? `AI: ${n}, ${pct}` : `AI: object, ${pct}`; }
      if (top === 'text') { if (h1 === 'headline') q.role = 'headline'; const S = Motion.words(q.img); sizes.push([q, g.h * 1350 / Math.max(1, S.lines)]); }
    });
    // the biggest lettering is the headline
    const mx = Math.max(1, ...sizes.map(s => s[1])); sizes.forEach(([q, s]) => { if (q.role === 'text' && s >= mx * 0.62) q.role = 'headline'; });
    rows(items).forEach(r => r.forEach(q => { q.role = 'sticker'; q.row = r; q.why = 'part of an icon row'; }));
    const marks = items.filter(q => q.role === 'logo'); if (marks.length > 1) { const best = marks.slice().sort((a, b) => (/named/.test(b.why) - /named/.test(a.why)) || b.sure - a.sure)[0]; marks.forEach(q => { if (q !== best && !/named/.test(q.why) && q.sure < 0.85) { q.role = 'sticker'; q.why = 'AI: small graphic'; } }); }
    // a plain bar with words on it is a button; without a label near the middle of the page it is a shape
    items.forEach((q, i) => { if (q.role !== 'shape' && q.role !== 'button') return; const cov = cover(q.g); if (cov > 0.1 || cov < 0.002 || q.g.ar < 1.5) return; const lab = items.slice(i + 1).find(o => /text|headline/.test(o.role) && inside(o.g, q.g)); if (lab && lab.role === 'text' && q.g.h < 0.13) { q.role = 'button'; q.why = 'a bar with words on it'; } });
    return items;
  }
  const hintOf = q => { const L = q.l.psd.text ? q.l.psd.text.split(/[\r\n\u0003]+/).map(v => v.trim()).filter(Boolean) : []; return L.length ? { lines: L.length, words: L.map(v => v.split(/\s+/).length) } : { lines: 0 }; };
  const inside = (a, b, m = 0.012) => a.cx - a.w / 2 > b.cx - b.w / 2 - m && a.cx + a.w / 2 < b.cx + b.w / 2 + m && a.cy - a.h / 2 > b.cy - b.h / 2 - m && a.cy + a.h / 2 < b.cy + b.h / 2 + m;

  const edge = (a, b) => ({ gx: Math.abs(a.cx - b.cx) - (a.w + b.w) / 2, gy: Math.abs(a.cy - b.cy) - (a.h + b.h) / 2 }); // gaps, as fractions of the canvas
  const small = q => q.g.h < 0.085 && q.g.w < 0.13 && q.g.w * q.g.h < 0.0085 && !/text|headline|bg|person|man/.test(q.role);
  // three or more marks of one size on one line, side by side or stacked
  function rows(items) {
    const M = items.filter(q => small(q) && q.l.psd.text == null && !items.some(o => o !== q && small(o) && inside(q.g, o.g))), out = [], used = new Set(), A = 1.25; // A: canvas height / width
    for (const way of ['x', 'y']) for (const q of M) {
      if (used.has(q)) continue; const S = [q]; let grew = true;
      while (grew) { grew = false; for (const o of M) if (!used.has(o) && !S.includes(o)) for (const p of S) { const e = edge(o.g, p.g), hs = Math.min(o.g.h, p.g.h), hb = Math.max(o.g.h, p.g.h), line = way === 'x' ? Math.abs(o.g.cy - p.g.cy) < hb * 0.3 && e.gx < hb * A * 2.6 : Math.abs(o.g.cx - p.g.cx) < hb * A * 0.3 && e.gy < hb * 2.2; if (hs / hb > 0.45 && line) { S.push(o); grew = true; break; } } }
      if (S.length >= 3) { S.sort((a, b) => way === 'x' ? a.g.cx - b.g.cx : a.g.cy - b.g.cy); S.forEach(o => used.add(o)); out.push(S); }
    }
    return out;
  }
  /* ---------- the same photo placed twice (a cut-out over its own background): these must stay locked together ---------- */
  function thumb(q) {
    const W = 72, H = 90, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(q.img, (q.g.cx - q.g.w / 2) * W, (q.g.cy - q.g.h / 2) * H, q.g.w * W, q.g.h * H);
    const d = x.getImageData(0, 0, W, H).data, n = W * H, L = new Float32Array(n), A = new Uint8Array(n); let k = 0; for (let i = 0; i < n; i++) { if (d[i * 4 + 3] > 200) { A[i] = 1; k++; } L[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11; } return { L, A, k };
  }
  function same(a, b) {
    let n = 0, sa = 0, sb = 0, aa = 0, bb = 0, ab = 0; for (let i = 0; i < a.L.length; i++) if (a.A[i] && b.A[i]) { const p = a.L[i], q = b.L[i]; n++; sa += p; sb += q; aa += p * p; bb += q * q; ab += p * q; }
    if (n < 90 || n < Math.min(a.k, b.k) * 0.45) return 0; const va = aa / n - (sa / n) ** 2, vb = bb / n - (sb / n) ** 2; if (va < 150 || vb < 150) return 0; return (ab / n - sa * sb / n / n) / Math.sqrt(va * vb);
  }
  /* units: layers that share one movement when a style is planned. twins, a button with its label, and tight PSD folders. On the page every layer still stands on its own */
  function units(items, locks) { // locks: only the same picture placed twice, which would show double if it came apart
    const up = items.map((_, i) => i), find = i => up[i] === i ? i : (up[i] = find(up[i])), join = (a, b) => { up[find(b)] = find(a); }, ghost = new Set();
    const pic = items.map((q, i) => i).filter(i => /person|man|product|bg/.test(items[i].role) && items[i].g.w * items[i].g.h > 0.04 && items[i].l.psd.text == null), T = {}; pic.forEach(i => { T[i] = thumb(items[i]); });
    for (let a = 0; a < pic.length; a++) for (let b = a + 1; b < pic.length; b++) { const i = pic[a], j = pic[b]; const A = items[i].g, C = items[j].g, at = Math.abs(A.cx - C.cx) + Math.abs(A.cy - C.cy) + Math.abs(A.w - C.w) + Math.abs(A.h - C.h) < 0.03, kin = clean(items[i].l.psd.name) === clean(items[j].l.psd.name); if (same(T[i], T[j]) > (locks ? (at ? (kin ? 0.3 : 0.75) : 0.88) : at ? (kin ? -1 : 0.4) : 0.8)) { if (items[i].role === 'bg' && items[j].role !== 'bg') ghost.add(j); else if (items[j].role === 'bg' && items[i].role !== 'bg') ghost.add(i); else { join(i, j); if (!locks) items[j].twin = true; } } }
    if (locks) { const G = {}; items.forEach((q, i) => { const r = find(i); (G[r] = G[r] || []).push(q); }); return Object.values(G).filter(g => g.length > 1); }
    [...ghost].forEach(i => { items.forEach((q, j) => { if (find(j) === find(i)) ghost.add(j); }); });
    items.forEach((q, i) => { if (q.role !== 'button' && !(q.role === 'shape' && q.g.w * q.g.h < 0.12 && q.g.w * q.g.h > 0.002)) return; for (let j = i + 1; j < items.length; j++) { const o = items[j]; if (/text|sticker|logo/.test(o.role) && inside(o.g, q.g)) { join(i, j); o.label = true; } } });
    // icon rows, and an icon with the words beside or under it, hold together
    rows(items).forEach(r => r.slice(1).forEach(q => join(items.indexOf(r[0]), items.indexOf(q))));
    items.forEach((q, i) => { if (!small(q)) return; let best = -1, bd = 9; items.forEach((o, j) => { if (o.role !== 'text' || find(i) === find(j)) return; const e = edge(q.g, o.g), L = Math.max(1, Motion.words(o.img, hintOf(o)).lines), lh = o.g.h / L; if (L > 3 || q.g.h / lh > 4.5 || q.g.h / lh < 0.4) return; const beside = Math.abs(q.g.cy - o.g.cy) < Math.max(q.g.h, o.g.h) * 0.5 && e.gx > -0.01 && e.gx < Math.max(q.g.h, lh) * 1.25 * 2, under = Math.min(Math.abs(q.g.cx - o.g.cx), Math.abs((q.g.cx - q.g.w / 2) - (o.g.cx - o.g.w / 2))) < 0.02 && o.g.cy > q.g.cy && e.gy < q.g.h * 1.1 && o.g.w < q.g.w * 5; const d = beside ? e.gx : under ? e.gy + 0.01 : 9; if (d < bd) { bd = d; best = j; } }); if (best >= 0) { join(best, i); q.mark = true; } });
    const F = {}; items.forEach((q, i) => { const p = q.l.psd.group; if (p) (F[p] = F[p] || []).push(i); });
    for (const m of Object.values(F)) { const v = m.filter(i => items[i].role !== 'bg'); if (v.length < 2) continue; let x0 = 9, y0 = 9, x1 = -9, y1 = -9, big = 0; v.forEach(i => { const g = items[i].g; x0 = Math.min(x0, g.cx - g.w / 2); x1 = Math.max(x1, g.cx + g.w / 2); y0 = Math.min(y0, g.cy - g.h / 2); y1 = Math.max(y1, g.cy + g.h / 2); big = Math.max(big, g.w * g.h); }); const U = (x1 - x0) * (y1 - y0); if (U < 0.42 && big / U > 0.55 && !v.some(i => items[i].role === 'headline')) v.slice(1).forEach(i => join(v[0], i)); }
    const rank = { woman: 9, man: 9, person: 9, product: 8, headline: 7, button: 6, logo: 5, text: 4, shape: 3, sticker: 2, bg: 0, skip: -1 }, out = {};
    items.forEach((q, i) => { const r = find(i); (out[r] = out[r] || { m: [], ghost: false }).m.push(q); if (ghost.has(i)) out[r].ghost = true; });
    return Object.values(out).map(u => { let x0 = 9, y0 = 9, x1 = -9, y1 = -9; u.m.forEach(q => { const g = q.g; x0 = Math.min(x0, g.cx - g.w / 2); x1 = Math.max(x1, g.cx + g.w / 2); y0 = Math.min(y0, g.cy - g.h / 2); y1 = Math.max(y1, g.cy + g.h / 2); }); const lead = u.m.slice().sort((a, b) => (rank[b.role] - (b.label ? 6 : 0)) - (rank[a.role] - (a.label ? 6 : 0)) || b.g.w * b.g.h - a.g.w * a.g.h)[0]; return { ...u, role: lead.role, lead, x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 }; });
  }

  /* ---------- choreography ---------- */
  const STYLE = {
    launch: { group: 'Energetic', label: 'Bold launch', desc: 'Big words stomp in, products are tossed on. Made for sales and drops.', bpm: 128, w: 15, z: 0.5, head: 'stomp', body: 'blurup', gap: 0.5, hero: 'slam', prod: 'toss', amp: 1.25, blur: 14 },
    punch: { group: 'Energetic', label: 'Zoom punch', desc: 'Everything flies in from far away, then rushes past the camera at the end.', bpm: 132, w: 16, z: 0.74, head: 'dolly', body: 'dolly', gap: 0.25, hero: 'dolly', prod: 'dolly', amp: 1.15, blur: 18, exit: { outS: 1.65 } },
    echo: { group: 'Energetic', label: 'Echo trails', desc: 'Fast slides that leave fading copies behind them.', bpm: 124, w: 11, z: 0.68, head: 'echo', body: 'slide', gap: 0.35, hero: 'edge', prod: 'edge', amp: 1, blur: 4, echo: 5 },
    bounce: { group: 'Energetic', label: 'Drop and bounce', desc: 'Pieces fall from above, hit the floor and bounce to rest.', bpm: 118, w: 14, z: 0.5, head: 'drop', body: 'drop', gap: 0.25, hero: 'drop', prod: 'drop', amp: 1.1, blur: 0 },
    elastic: { group: 'Energetic', label: 'Elastic pop', desc: 'Rubbery pops with a big playful wobble.', bpm: 122, w: 17, z: 0.3, head: 'elastic', body: 'pop', gap: 0.3, hero: 'pop', prod: 'pop', amp: 1.2, blur: 0, tail: 0.75 },
    film: { group: 'Smooth', label: 'Soft film', desc: 'Words breathe in out of a blur while the photo opens softly.', bpm: 100, w: 8.5, z: 0.82, head: 'blurup', body: 'blurup', gap: 0.25, hero: 'reveal', prod: 'float', amp: 0.8, blur: 22 },
    luxe: { group: 'Smooth', label: 'Slow luxury', desc: 'Very slow, wide lettering that closes in. For perfume, fashion and jewellery.', bpm: 74, w: 5.5, z: 0.95, calm: 1, head: 'track', body: 'track', gap: 0.14, slow: 1.7, hero: 'ease', prod: 'ease', amp: 0.4, blur: 26 },
    clean: { group: 'Smooth', label: 'Clean slide', desc: 'Each line slides up from behind an edge. No bounce, very tidy.', bpm: 108, w: 10, z: 0.95, calm: 1, head: 'mask', body: 'mask', line: 1, gap: 0.3, slow: 1.35, hero: 'rise', prod: 'rise', shape: 'rise', amp: 0.45, blur: 0 },
    glide: { group: 'Smooth', label: 'Parallax glide', desc: 'Layers glide in from the side at different speeds, like a slow camera track.', bpm: 98, w: 7.5, z: 0.94, calm: 1, head: 'glide', body: 'glide', gap: 0.12, slow: 1.7, hero: 'glide', prod: 'glide', amp: 0.6, blur: 6, exit: { outX: -0.2, outS: 1 } },
    type: { group: 'Type-led', label: 'Kinetic type', desc: 'Words roll and slide in on the beat, the lettering leads.', bpm: 138, w: 15, z: 0.58, head: 'roll', body: 'slide', gap: 0.25, hero: 'edge', prod: 'edge', amp: 1, blur: 10 },
    typewriter: { group: 'Type-led', label: 'Typewriter', desc: 'Letters are typed one by one behind a blinking caret.', bpm: 112, w: 12, z: 0.75, head: 'type', body: 'type', gap: 0.25, hero: 'reveal', prod: 'float', amp: 0.7, blur: 12 },
    block: { group: 'Type-led', label: 'Block reveal', desc: 'A solid bar of colour sweeps each line and leaves the words behind.', bpm: 116, w: 12, z: 0.8, calm: 1, head: 'block', body: 'block', line: 1, gap: 0.5, slow: 1.45, hero: 'bar', prod: 'bar', amp: 0.7, blur: 8 },
    morph: { group: 'Special', label: 'Card morph', desc: 'Photos open up from small rounded cards.', bpm: 116, w: 12, z: 0.62, head: 'blurup', body: 'blurup', gap: 0.25, hero: 'card', prod: 'card', amp: 1, blur: 12 },
    flip: { group: 'Special', label: '3D flip', desc: 'Pictures and words turn round in real perspective.', bpm: 112, w: 10.5, z: 0.55, head: 'flipw', body: 'flipw', gap: 0.3, slow: 1.3, hero: 'flip', prod: 'flip', amp: 0.9, blur: 0 },
    iris: { group: 'Special', label: 'Spotlight circles', desc: 'Everything opens inside a growing circle and closes the same way.', bpm: 106, w: 9, z: 0.8, calm: 1, head: 'blurup', body: 'blurup', gap: 0.25, hero: 'iris', prod: 'iris', shape: 'iris', amp: 0.75, blur: 10 },
    blinds: { group: 'Special', label: 'Shutter strips', desc: 'Pictures slide open in vertical strips, one after the other.', bpm: 112, w: 11, z: 0.85, calm: 1, head: 'mask', body: 'blurup', gap: 0.25, slow: 1.2, hero: 'blinds', prod: 'blinds', shape: 'blinds', amp: 0.7, blur: 6 },
    glitch: { group: 'Special', label: 'Glitch', desc: 'Digital tearing with red and cyan edges, plus short bursts on the beat.', bpm: 140, w: 18, z: 0.7, head: 'glitch', body: 'glitch', gap: 0.2, hero: 'glitch', prod: 'glitch', shape: 'glitch', amp: 1, blur: 0 },
    word: { group: 'Type-led', label: 'Word by word', desc: 'The headline fills the screen one word per beat, then settles into the design.', bpm: 124, w: 12, z: 0.8, calm: 1, head: 'solo', body: 'mask', gap: 1, slow: 1.1, hero: 'lift', prod: 'lift', amp: 0.6, blur: 14 },
    lights: { group: 'Reveal', label: 'Lights on', desc: 'Starts in the dark, the studio lights flicker, then the whole design is lit.', bpm: 100, w: 9, z: 0.9, calm: 1, head: 'mask', body: 'mask', line: 1, gap: 0.3, slow: 1.3, hero: 'stay', prod: 'stay', shape: 'stay', amp: 0.4, blur: 8 },
    dive: { group: 'Reveal', label: 'Pull back', desc: 'Opens close up on the main picture, then the camera pulls back to show it all.', bpm: 104, w: 11, z: 0.85, calm: 1, head: 'blurup', body: 'mask', gap: 0.25, slow: 1.15, hero: 'stay', prod: 'stay', shape: 'stay', amp: 0.45, blur: 10 },
    snap: { group: 'Reveal', label: 'Snap together', desc: 'The layers hang apart in the air, then lock into place one by one.', bpm: 116, w: 14, z: 0.62, head: 'part', body: 'part', gap: 0.25, hero: 'part', prod: 'part', shape: 'part', amp: 0.8, blur: 0 },
    identity: { group: 'Branding', label: 'Identity slides', desc: 'Colour blocks and photos slide up on a strict grid, one crisp step at a time.', bpm: 112, w: 11, z: 0.92, calm: 1, head: 'mask', body: 'mask', line: 1, gap: 0.35, slow: 1.1, hero: 'blinds', prod: 'rise', shape: 'rise', amp: 0.5, blur: 0 },
    monogram: { group: 'Branding', label: 'Brand film', desc: 'Lettering tightens slowly round the logo while images open like shutters.', bpm: 82, w: 6.5, z: 0.95, calm: 1, head: 'track', body: 'blurup', gap: 0.2, slow: 1.45, hero: 'bar', prod: 'iris', shape: 'blinds', amp: 0.45, blur: 18 },
    lesson: { group: 'Business', label: 'Class notes', desc: 'The title is typed out, then each point drops into the list. For courses and tips.', bpm: 108, w: 13, z: 0.72, head: 'type', body: 'roll', gap: 0.25, hero: 'lift', prod: 'float', amp: 0.7, blur: 8 },
    pitch: { group: 'Business', label: 'Fast pitch', desc: 'Bold bars reveal each line, then the numbers and the button land.', bpm: 120, w: 14, z: 0.74, head: 'block', body: 'slide', line: 1, gap: 0.35, slow: 1.05, hero: 'edge', prod: 'rise', amp: 0.8, blur: 8 },
    unbox: { group: 'Gadgets', label: 'Unboxing', desc: 'The product flips up out of nowhere, specs snap in round it.', bpm: 122, w: 14, z: 0.55, head: 'dolly', body: 'roll', gap: 0.25, hero: 'flip', prod: 'flip', amp: 1, blur: 8 },
    lookbook: { group: 'Fashion', label: 'Lookbook', desc: 'Photos open in tall shutters and the type glides in from the side.', bpm: 92, w: 8, z: 0.94, calm: 1, head: 'glide', body: 'track', gap: 0.15, slow: 1.5, hero: 'blinds', prod: 'glide', shape: 'rise', amp: 0.5, blur: 10 },
    fresh: { group: 'Food', label: 'Fresh drop', desc: 'Ingredients fall in, bounce once and settle. Prices pop last.', bpm: 116, w: 15, z: 0.46, head: 'elastic', body: 'drop', gap: 0.25, hero: 'drop', prod: 'drop', amp: 1.15, blur: 0, tail: 0.5 },
    stop: { group: 'Special', label: 'Stop motion', desc: 'Moves in steps like paper cut-outs shot frame by frame.', bpm: 110, w: 13, z: 0.55, head: 'pop', body: 'pop', gap: 0.25, hero: 'toss', prod: 'toss', amp: 1, blur: 0, step: 10 },
  };
  Object.entries(Scene.STYLE).forEach(([k, v]) => { STYLE[k] = { ...v, scene: true }; });
  // what each kind of flyer wants. Ideas behind these picks and the pacing rules below: Motion Library (MIT), notes on 82 brand films.
  const POOL = { party: ['club', 'lineup', 'rush', 'beatdrop'], church: ['worship', 'revival', 'glory'], wedding: ['petals', 'sparkle', 'luxe', 'film'], birthday: ['surprise', 'rush', 'toybox', 'elastic'], festive: ['sparkle', 'snowfall', 'surprise', 'film'], sport: ['gameday', 'knockout', 'glitch', 'punch'], property: ['walk', 'aerial', 'editorial', 'clean'], travel: ['takeoff', 'aerial', 'walk', 'glide'], gadget: ['orbitp', 'macro', 'unbox', 'launch', 'snap', 'glitch'], fashion: ['runway', 'editorial', 'lookbook', 'luxe', 'glide'], food: ['sizzle', 'tasty', 'fresh', 'bounce', 'dive'], kids: ['toybox', 'tasty', 'elastic', 'stop'], brand: ['signature', 'blueprint', 'identity', 'monogram', 'keynote'], business: ['keynote', 'pitch', 'lesson', 'identity', 'block', 'clean'], sale: ['launch', 'word', 'punch', 'snap', 'elastic', 'bounce', 'echo', 'glitch'], reveal: ['lights', 'dive', 'orbitp', 'snap', 'morph', 'film', 'iris'], luxe: ['luxe', 'editorial', 'lights', 'sparkle', 'film', 'iris'], event: ['word', 'glitch', 'echo', 'punch', 'lights', 'type'], info: ['lesson', 'word', 'clean', 'block', 'type', 'glide'], type: ['word', 'type', 'block', 'typewriter', 'echo', 'flip'], photo: ['morph', 'dive', 'blinds', 'flip', 'iris', 'clean'], calm: ['film', 'dive', 'clean', 'glide', 'luxe', 'iris'] };
  const WHY = { party: 'a party flyer', church: 'a church flyer', wedding: 'a wedding design', birthday: 'a birthday design', festive: 'a festive greeting', sport: 'a sport or gym design', property: 'a property flyer', travel: 'a travel flyer', gadget: 'a gadget flyer', fashion: 'a fashion or beauty design', food: 'a food flyer', kids: 'a kids or school design', brand: 'a branding piece', business: 'a business post', sale: 'a sale flyer', reveal: 'a product reveal', luxe: 'a luxury brand', event: 'an event', info: 'an information post', type: 'a words-first design', photo: 'a photo card', calm: 'a photo-led design' };
  // [kind, words that point to it, how much one hit counts]
  const SAYS = [['church', /church|worship|praise|pastor|\brev\b|bishop|apostle|prophet|reverend|gospel|crusade|revival|thanksgiving service|sunday service|\bprayer|\bjesus|\bchrist\b|\blord\b|\bgod\b|holy|anointing|ministr|vigil|bible|hallelujah|resurrection|carol/gi, 3], ['wedding', /wedding|bride|groom|save the date|nikkah|engagement|happily ever|mr\.? ?(&|and) ?mrs|together with their famil/gi, 4], ['birthday', /birthday|\bhbd\b|turns? \d+|\bage \d+|born today|celebrant/gi, 4], ['party', /party|\bdj\b|\bclub\b|\brave\b|nightlife|night ?out|festival|\bfest\b|carnival|turn ?up|hype ?man|\bmc\b|live on stage|performing|line.?up|headlin(?!e\b)|afrobeat|amapiano|lounge|bottle service|ladies free|gate ?fee|table for|pool ?side|owambe|detty|concert/gi, 3],
    ['festive', /christmas|xmas|merry|new year|happy new month|new month|easter|eid|ramadan|sallah|valentine|independence day|season'?s greetings|happy holidays|diwali|democracy day|mother'?s day|father'?s day/gi, 3], ['sport', /\bvs\.?\b|match ?day|football|soccer|basketball|league|\bgym\b|fitness|workout|boxing|\bufc\b|tournament|champion|kick.?off|training day|marathon|sport/gi, 2.5], ['property', /for sale|to let|for rent|bedroom|\bbed(s)?\b|\bduplex|apartment|real estate|realtor|\bplots?\b|\bland\b|estate|terrace|\bsqm\b|c of o|mortgage|interior|architect/gi, 2.5], ['travel', /travel|visa|flight|\btours?\b|vacation|holiday package|passport|destination|\btrip\b|study abroad|airport/gi, 2.5],
    ['gadget', /iphone|samsung|galaxy|macbook|laptop|\bipad\b|airpods|earbuds|smart ?watch|headphones?|power ?bank|charger|\bgb\b|\bram\b|gadgets?|console|playstation|\bps5\b|speaker|android|pixel|ultra|pro max|camera|chip/gi, 2], ['fashion', /fashion|\bwear\b|outfit|collection|lookbook|style|sneakers?|\bdress|boutique|thrift|makeup|\bhair\b|\bwigs?\b|salon|spa\b|skincare|beauty|\bnails?\b|\bbags?\b|hoodie|\bshirts?\b/gi, 2], ['food', /burger|pizza|chicken|\brice\b|jollof|shawarma|\bfood\b|restaurant|kitchen|\bcakes?\b|\bdrinks?\b|\bmenu\b|delicious|tasty|grill|small ?chops|juice|smoothie|bakery|\bbread\b|snacks?|catering|\bchef\b/gi, 2.2], ['kids', /\bkids?\b|children|toddler|nursery|playground|toys?\b|crèche|summer camp|back to school/gi, 2.5],
    ['brand', /brand(ing)?\b|identity|logo|guidelines?|typeface|typography|colou?r palette|mock ?up|stationery|business card|rebrand|case study|visual system|letterhead/gi, 2.2], ['luxe', /perfume|fragrance|scent|luxur|jewel|couture|elegan|bridal|\bgold\b/gi, 2.2], ['sale', /\d+ ?%|\bsales?\b|\bdeals?\b|promo|discount|\boffers?\b|₦|\bprice|clearance|giveaway|black friday/gi, 1.6], ['reveal', /introducing|just landed|now available|new arrival|unveil|coming soon|is here|\blaunch|pre.?order|\bmeet the\b|all.new/gi, 1.6], ['event', /\blive\b|\bnight\b|esport|\bshow\b|tickets?/gi, 1.5], ['info', /hiring|vacanc|seminar|conference|webinar|workshop|training|\bclass|course|register|\btips?\b|how to|step \d/gi, 1.8], ['business', /finance|invest|insurance|consult|company|business|solution|services?|partners?|account|bank|loan|growth|client|agency|software|payments?|fintech|crypto|startup/gi, 1.4]];
  function kindOf(txt, names) { // every niche collects points from the words on the design; layer and file names count for a little less
    let best = null, top = 0; const pts = {}; for (const [k, re, w] of SAYS) { const uniq = s => new Set((s.match(re) || []).map(v => v.toLowerCase())).size, v = w * Math.min(4, uniq(txt)) + w * 0.7 * Math.min(3, uniq(names)); pts[k] = v; if (v > top) { top = v; best = k; } } kindOf.pts = pts; return top >= 1.4 ? best : null;
  }
  const saw = q => q.role === 'product' && q.look && q.look.top && q.look.top[0] && q.look.top[0][1] > 0.35 ? q.look.top[0][0] : ''; // an iPhone in the picture says as much as the word would
  function choose(items, seed = 0, favs = []) { // a style that suits the flyer when the person leaves it on Auto; Shuffle walks through the ones that suit, favourites first
    const txt = items.filter(q => q.l.psd.text).map(q => q.l.psd.text).join(' '), head = items.filter(q => q.role === 'headline'), hero = items.filter(q => /man|person|product/.test(q.role)), n = head.reduce((s, q) => s + Motion.words(q.img).list.length, 0);
    let k = choose.kind || kindOf(txt, items.map(q => (AUTO.test(clean(q.l.psd.name)) ? '' : q.l.psd.name) + ' ' + (q.l.psd.group || '') + ' ' + saw(q)).join(' ') + ' ' + (choose.file || '').replace(/[_-]+/g, ' '));
    if (!k) k = !hero.length || (n >= 1 && n <= 4 && !hero.some(q => q.g.w * q.g.h > 0.25)) ? 'type' : hero.some(q => q.look && q.look.pre.solid > 0.94 && q.g.w * q.g.h > 0.12) ? 'photo' : 'calm';
    let L = POOL[k]; if (!n || n > 9) L = L.filter(v => v !== 'word'); if (!hero.length) L = L.filter(v => v !== 'dive' && v !== 'lights'); // no words to show, or nothing to look at
    const f = favs.filter(v => STYLE[v]), P = [...L.filter(v => f.includes(v)), ...f.filter(v => !L.includes(v)), ...L.filter(v => !f.includes(v))]; choose.why = WHY[k]; return P[seed % P.length];
  }
  const SPARE = 0.8; // every line of words stays up at least this long after it lands
  function plan(items, o) { // the pace tightens until every line can be read
    const U = units(items); let R = null; for (const k of [1, 0.86, 0.74, 0.64]) { U.forEach(u => { delete u.on; }); R = make(items, U, o, k); if (R.read.hold >= R.read.want) break; } return R;
  }
  // returns {id: {keys, mo}} for each layer
  function readOf(items, out, D, land) { // can every line be read? counted from when it lands to when it leaves
    let read = { hold: 9, want: SPARE, slack: 9, name: '' }; for (const q of items) { const r = out[q.l.id]; if (!r || !/headline|text/.test(q.role)) continue; const I = r.mo.in, w = Motion.words(q.img, hintOf(q)), n = w.list.length, L = !I ? 0 : land ? land(r) : I.type === 'solo' ? I.t0 + I.n * I.gap : I.type === 'type' ? I.t0 + w.list.reduce((s, v) => s + v.ch.length, 0) * I.gap : I.t0 + ((I.unit === 'line' ? w.lines : n) - 1) * (I.gap || 0) + I.dur * 0.7, h = (r.mo.out ? r.mo.out.t0 : D) - L, want = clamp(0.3 + n * 0.2, SPARE, 2.4); if (h - want < read.slack) read = { hold: h, want, slack: h - want, name: q.l.name || q.l.psd.name }; }
    return read;
  }
  function make(items, U, o, pace) {
    const { D, F } = o, name = o.style && STYLE[o.style] ? o.style : choose(items, o.seed || 0, o.favs || []), S = STYLE[name].now ? { ...STYLE[name], ...STYLE[name].now() } : STYLE[name]; if (S.scene) { const R = Scene.plan(items, U, o, name, pace, hintOf); return { out: R.out, style: name, label: S.label, bpm: R.bpm, units: U.length, read: readOf(items, R.out, R.tEnd), why: o.style && STYLE[o.style] ? '' : choose.why, scene: true }; }
    const seed = o.seed || 0, rnd = i => { const s = Math.sin((i + 1) * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s); };
    const picked = !(o.style && STYLE[o.style]); const out = {}, tOut = o.out ? D - Math.min(1.12, D * 0.18) : D + 9;
    let B = 60 / S.bpm; const beats = 7.5; B = Math.min(B, Math.max(0.16, (Math.min(D, tOut) * 0.64) / beats)) * pace; const sp = [S.w * clamp(0.5 / B, 1, 1.6), S.z];
    const by = r => U.filter(u => !(u.on) && (u.role === r || (r === 'hero' && /^(woman|man|person)$/.test(u.role)))).sort((a, b) => a.cy - b.cy || a.cx - b.cx);
    const heroes = by('hero').sort((a, b) => b.w * b.h - a.w * a.h), prods = by('product').sort((a, b) => b.w * b.h - a.w * a.h), heads = by('headline'), texts = by('text'), logos = by('logo'), btns = by('button'), shapes = by('shape'), stick = by('sticker'), bgs = by('bg'), main = heroes[0] || prods[0];
    const headFirst = seed % 2 === 0; // Shuffle swaps who leads
    const X = q => q * F.W, Y = q => q * F.H, cp = { x: F.W / 2, y: F.H / 2 };
    const key = (tf, t, sp_, e) => { const k = { t: +clamp(t, 0, D).toFixed(4), x: tf.x, y: tf.y, s: tf.s, r: tf.r, o: tf.o, e: e || [0.16, 1, 0.3, 1] }; if (sp_) k.sp = sp_; return k; };
    const EIN = [0.55, 0, 0.9, 0.35], 
      // the push shared by every layer goes no further than the words and pictures nearest the edge allow
      near = items.filter(q => !/^(bg|skip|shape)$/.test(q.role)).flatMap(q => [[q.g.cx, q.g.w], [q.g.cy, q.g.h]].flatMap(([c, w]) => [c - w / 2, 1 - c - w / 2])).filter(v => v > 0.008).reduce((a, b) => Math.min(a, b), 0.5), easy = clamp(((0.5 - near * 0.5) / Math.max(0.05, 0.5 - near) - 1) / (0.03 + 0.022 * S.amp), 0.25, 1), CAM = 0.03 * easy;
    const over = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)), zOf = u => Math.max(...u.m.map(q => q.g.z));
    const main_ = U.filter(u => /^(woman|man|person|product)$/.test(u.role) && !u.ghost);
    // a price tag or badge sitting on a product rides with it; a card with things on it stays square
    U.forEach(u => { if (/^(bg|headline)$/.test(u.role) || main_.includes(u)) return; const A = u.w * u.h, h = main_.filter(p => zOf(u) > zOf(p) && A < p.w * p.h * 0.5 && over(u, p) > A * 0.18).sort((a, b) => over(u, b) - over(u, a))[0]; if (h && A < 0.06) u.on = h; });
    U.forEach(u => { u.holds = U.some(v => v !== u && v.role !== 'bg' && !v.on && over(u, v) > Math.min(u.w * u.h, v.w * v.h) * 0.12); u.near = U.some(v => v !== u && v.role !== 'bg' && Math.max(u.x0, v.x0) - Math.min(u.x1, v.x1) < 0.05 && Math.max(u.y0, v.y0) - Math.min(u.y1, v.y1) < 0.035); });
    const slow = S.slow || 1, pz = S.calm ? S.z : Math.min(0.55, S.z), zs = S.calm ? 0.82 : 0.3, XO = S.exit || {}, stepPiv = cp;
    const accent = (() => { const q = (btns[0] || {}).lead || ((heads[0] || {}).m || []).find(v => /headline|text/.test(v.role)); return q ? Motion.tone(q.img) : '#ffffff'; })();
    // enter: how the unit differs at the start; leave: how it goes
    const WIN = new Set(['iris', 'blinds', 'rise', 'bar', 'flip']);
    let fl = 0; const floats = u => /man|person|product/.test(u.role) || fl++ < 2; // keep most things still: only the hero and a couple of extras drift
    function put(u, t0, dur, from, opt = {}) {
      if (opt.life && !floats(u)) opt = { ...opt, life: null };
      const piv = opt.piv || { x: X(u.cx), y: Y(u.cy) };
      // a slide starts inside the page, as far out as there is room, so the picture is never cut on its way in; what runs off an edge comes in over that edge
      const room = (v, lo, hi, s, full) => { if (!v) return v; const z = (hi - lo) * (1 - Math.min(1, s === undefined ? 1 : s)) / 2, r = v < 0 ? (lo < 0.008 ? 9 : lo + z) : hi > 0.992 ? 9 : 1 - hi + z; return Math.sign(v) * Math.min(Math.abs(v), Math.max(0.03, r - 0.01) * full); };
      if (!opt.fall && (from.x || from.y) && u.role !== 'bg') from = { ...from, x: room(from.x, u.x0, u.x1, from.s, F.W), y: room(from.y, u.y0, u.y1, from.s, F.H) };
      u.m.forEach((q, j) => {
        const l = q.l, b = { x: l.x, y: l.y, s: l.xf.s, r: l.xf.r, o: l.xf.o }, mo = { loop: true, cp, push: o.loop ? CAM : 0, punch: punch(0.022 * S.amp) }; { const k = l.w * l.xf.s || 1, box = v => [X(v.x0) - l.x, Y(v.y0) - l.y, X(v.x1) - l.x, Y(v.y1) - l.y].map(n => +(n / k).toFixed(4)); mo.fr = box(u); if (u.on) mo.fh = box(u.on); } // the box of the whole object, so a zoom never cuts it
        if (S.echo && !opt.keep) mo.echo = S.echo; if (S.step) { mo.step = S.step; mo.mb = 0; if (!opt.keep) { mo.wob = /man|person|product/.test(u.role) || u.on ? 1 : 0.25; mo.wobp = u.on ? { x: X(u.on.cx), y: Y(u.on.cy) } : mo.wob < 1 ? stepPiv : piv; } }
        if (name === 'glitch' && o.loop) { mo.gl = { t0: B * 11, t1: tOut, per: B * 8, dur: 0.2, a: 0.42 }; }
        const a = Motion.turn(b, piv, from.x || 0, from.y || 0, from.s === undefined ? 1 : from.s, from.r || 0); a.o = from.o === undefined ? 0 : from.o * b.o;
        const K = []; if (t0 > 0.02) K.push(key(a, 0)); K.push(key(a, t0, opt.sp === undefined ? sp : opt.sp)); K.push(key(b, t0 + dur)); mo.fl = K.length - 1;
        // opacity arrives fast so the move itself is seen
        if (opt.mark !== false && !opt.hold) { const m = K.length - 2, f = Math.min(dur * 0.42, 0.26), mid = { ...K[m] }; mo.fadeKey = 0; mo.in = Object.assign({ type: 'none', t0, dur, blur: opt.blur || 0, fade: 1.8 }, opt.in ? opt.in(q, j) : null); if (WIN.has(mo.in.type)) { const k = b.s || 1, a = -b.r * Math.PI / 180, dx = X(u.cx) - b.x, dy = Y(u.cy) - b.y; mo.in.box = { x: (dx * Math.cos(a) - dy * Math.sin(a)) / k, y: (dx * Math.sin(a) + dy * Math.cos(a)) / k, w: X(u.w) * 1.01 / k, h: Y(u.h) * 1.01 / k }; mo.in.lead = q === u.m.slice().sort((p, r) => r.g.z - p.g.z)[0]; mo.in.col = accent; } K[m].o = b.o; if (m) K[0].o = b.o; }
        const te = tOut + (opt.outAt || 0);
        if (o.out) {
          const dO = opt.keep ? D - te : Math.min(D - 0.06 - te, opt.outDur || 0.5), g = Motion.turn(b, piv, opt.outX || 0, opt.outY || 0, opt.outS === undefined || (XO.outS !== undefined && !opt.keep && opt.outS !== 1) ? (XO.outS === undefined ? 0.94 : XO.outS) : opt.outS, opt.outR || 0); if (XO.outX && !opt.keep) g.x += room(X(XO.outX), u.x0, u.x1, 1, F.W); g.o = b.o;
          if (te > K[K.length - 1].t + 0.05) K.push(key(b, te, null, EIN)); K.push(key(g, te + dO)); if (opt.outE) K[K.length - 2].e = opt.outE; mo.out = { t0: te, dur: dO, blur: opt.outBlur === undefined ? S.blur * 0.6 : typeof opt.outBlur === 'function' ? opt.outBlur(q) : opt.outBlur, gap: 0.05, keep: !!opt.keep }; if (mo.in && /^(iris|blinds|rise)$/.test(mo.in.type)) mo.out.rev = true;
        }
        const life = opt.life && o.loop ? { ...opt.life, t0: t0 + dur * 0.75, t1: o.out ? te : D, piv: opt.lifePiv || piv } : null; if (life && life.per) { mo.life = life; }
        if (opt.beat && o.loop) mo.beat = { t0: t0 + dur + B, t1: Math.min(te, D), per: B * 4, a: opt.beat, piv };
        if (opt.shine) mo.shine = { t0: t0 + dur + (opt.shine.at || B), dur: opt.shine.dur || 0.95, a: opt.shine.a || 0.45 };
        if (opt.wave) mo.wave = opt.wave;
        if (opt.push2 && o.loop) { mo.push2 = opt.push2; mo.cp2 = opt.lifePiv || piv; }
        if (q.l.psd.text || /text|headline/.test(q.role)) { mo.hint = hintOf(q); }
        delete mo.fadeKey; out[l.id] = { keys: K, mo };
      });
    }
    const rank_ = (u, q) => { const m = u.m.filter(v => !/text|headline/.test(v.role)); return q.row ? q.row.indexOf(q) * 1.5 : m.indexOf(q); };
    const dark = u => { const p = u.lead.look && u.lead.look.pre; return p && p.lum < 95; };
    const charGap = (q, dur) => { const n = Motion.words(q.img, hintOf(q)).list.reduce((s, v) => s + v.ch.length, 0); return Math.min(0.075, Math.max(0.012, Math.max(dur * 2.2, B * 3.2) / Math.max(1, n))); };
    const lettering = (u, t0, mode, gap, dur, unit, extra = {}) => put(u, t0, dur, { o: 1 }, Object.assign({ sp: null, in: q => (/text|headline/.test(q.role) ? { type: mode, t0, dur, gap: mode === 'type' ? charGap(q, dur) : gap, unit, w: sp[0], z: u.role === 'text' && !/^(elastic|bounce)$/.test(name) ? Math.max(0.78, S.z) : S.z, dir: mode === 'glide' ? 1 : u.cx < 0.45 ? -1 : 1, fade: 0, tail: S.tail || 0 } : { type: 'zoom', s0: zs, t0: Math.max(0.02, t0 - 0.16 + 0.05 * rank_(u, q)), dur: 0.6, w: sp[0], z: Math.max(0.5, S.z), fade: 4 }), outS: 1, outBlur: 0, outDur: 0.62 }, extra));

    const tMid = Math.round((Math.min(D, tOut) * 0.6) / B) * B, ripple = (gap, a) => (o.loop ? { t0: tMid, gap, a } : null), punch = a => (o.loop ? { t0: tMid, hold: B * 3, a: a * easy } : null);
    // 1. background: opens softly and keeps pushing in, like a camera
    const stay = { sp: null, piv: cp, keep: true, push: 0.04, outAt: 0.3, outDur: D, outS: 1.1, outBlur: /^(iris|blinds)$/.test(name) ? q => 26 / (q.l.xf.s || 1) : S.blur * 1.1, in: q => { const g = { type: 'none', t0: -0.001, fade: 0, blur: S.blur * 1.1 }; if (!/^(iris|blinds|glitch)$/.test(name)) return g; const l = q.l, k = l.xf.s || 1, a = -l.xf.r * Math.PI / 180, dx = cp.x - l.x, dy = cp.y - l.y; return { ...g, t0: name === 'glitch' ? 0 : 0.12, dur: name === 'glitch' ? 0.7 : Math.max(1, B * 2.4), blur: 0, open: name, soft: 26 / k, box: { x: (dx * Math.cos(a) - dy * Math.sin(a)) / k, y: (dx * Math.sin(a) + dy * Math.cos(a)) / k, w: F.W * 1.1 / k, h: F.H * 1.1 / k } }; } };
    // openings that hold the whole scene back until a moment of their own
    const textsOf = u => u.m.filter(q => /headline|text/.test(q.role)), still = /^(lights|dive|snap)$/.test(name); let lead = 0, solo = null, stayDur = Math.max(0.9, B * 2.4), stayFrom = { s: 1.1, o: 1 };
    if (still) { stayFrom = { o: 1 }; Object.assign(stay, { outS: 1, outBlur: 0, in: () => ({ type: 'none', t0: -0.001, fade: 0, blur: 0 }) }); }
    if (name === 'word' && heads.length) { // every word of the headline, in reading order, across however many layers it is built from
      const Q = heads.flatMap(textsOf).sort((a, b) => (Math.abs(a.g.cy - b.g.cy) < Math.min(a.g.h, b.g.h) * 0.5 ? a.g.cx - b.g.cx : a.g.cy - b.g.cy)), at = new Map(); let n = 0; for (const q of Q) { at.set(q, n); n += Motion.words(q.img, hintOf(q)).list.length; }
      if (n && n <= 9) { const x0 = Math.min(...Q.map(q => q.g.cx - q.g.w / 2)), x1 = Math.max(...Q.map(q => q.g.cx + q.g.w / 2)), y0 = Math.min(...Q.map(q => q.g.cy - q.g.h / 2)), y1 = Math.max(...Q.map(q => q.g.cy + q.g.h / 2)), gap = clamp(B, 0.3, 0.44), hold = Math.max(0.5, B * 1.3); solo = { at, n, gap, hold, t0: 0.03, zf: clamp(Math.min(0.88 / (x1 - x0), 0.5 / (y1 - y0)), 1, 1.9), u: { x: X((x0 + x1) / 2), y: Y((y0 + y1) / 2) } }; lead = solo.t0 + n * gap + hold + 0.15; stayDur = lead + 0.9; Object.assign(stay, { outBlur: S.blur, in: () => ({ type: 'none', t0: -0.001, dur: lead + 0.9, fade: 0, blur: S.blur, lag: 0.62 }) }); }
    }
    const soft = solo ? lead * 0.6 : 0; // while it is soft it stays a little larger, so no edge shows
    bgs.forEach(u => put(u, soft, stayDur - soft, stayFrom, { ...stay, punch: punch(0.02) }));
    const hold = (u, life) => put(u, 0, 0.5, { o: 1 }, { ...stay, push: 0.04, life, lifePiv: { x: X(u.cx), y: Y(Math.min(1, u.y1)) } }), hang = u => /^(woman|man|person|product)$/.test(u.role), clear = (...A) => A.forEach(a => { a.length = 0; });
    const heroes0 = heroes.length ? heroes.slice() : prods.slice(); let shown = [];
    if (name === 'lights' || name === 'dive') { // picture and shapes are there from the first frame; the words wait
      const wide = u => u.m.every(q => q.role === 'shape') && (u.x0 < 0.008 || u.x1 > 0.992 || u.y0 < 0.008 || u.y1 > 0.992), first = name === 'lights' ? [...shapes, ...heroes, ...prods] : [...heroes0, ...shapes.filter(wide)]; // pulling back, only what the camera can show whole is there at the start
      shown = [...first, ...U.filter(u => u.on && first.includes(u.on) && (hang(u.on) || u.on.role === 'shape'))]; shown.forEach((u, i) => hold(u, hang(u) && !u.ghost ? { y: 5, per: 5 + i % 3 * 0.5 } : null)); U.forEach(u => { if (out[u.lead.l.id]) delete u.on; });
      lead = name === 'lights' ? 1.25 : 1.35; [shapes, heroes, prods].forEach(A => { const left = A.filter(u => !out[u.lead.l.id]); A.length = 0; A.push(...left); });
    }
    if (name === 'snap') { // an exploded view: each piece hangs outwards from the middle, then locks home, the button last
      const P = U.filter(u => u.role !== 'bg' && u.role !== 'skip' && !u.ghost), rk = u => (hang(u) ? 0 : { shape: 0.5, headline: 1, logo: 2, text: 3, sticker: 4, button: 6 }[u.role] || 3) + (u.on ? 3 : 0) + u.cy * 0.5; U.filter(u => u.ghost).forEach(u => hold(u, null)); P.sort((a, b) => rk(a) - rk(b));
      const step = Math.min(B * 0.55, (Math.min(D, tOut) * 0.5 - B) / Math.max(1, P.length)); P.forEach((u, i) => { delete u.on; const dx = u.cx - 0.5, dy = (u.cy - 0.5) * F.H / F.W, d = Math.hypot(dx, dy), an = d > 0.06 ? Math.atan2(dy, dx) : i * 2.4, big = u.w * u.h > 0.3, am = X(big ? 0.1 : 0.13 + 0.12 * rnd(i)), s0 = u.x0 < 0.008 || u.x1 > 0.992 || u.y0 < 0.008 || u.y1 > 0.992 ? 1 : Math.min(1.08 + 0.14 * rnd(i + 40), Math.max(0.86, 0.95 / Math.max(u.w, u.h))), ro = (rnd(i + 20) - 0.5) * (big ? 6 : u.w > 0.4 ? 8 : 18), sn = Math.abs(Math.sin(ro * Math.PI / 180)), hw = (u.w + u.h * sn * F.H / F.W) * s0 / 2 + 0.035, hh = (u.h + u.w * sn * F.W / F.H) * s0 / 2 + 0.035, inside = (c, h, a, b) => (a < 0.008 || b > 0.992 ? (a + b) / 2 : h > 0.5 ? 0.5 : clamp(c, h, 1 - h)), f = { x: X(inside(u.cx + Math.cos(an) * am / F.W, hw, u.x0, u.x1) - u.cx), y: Y(inside(u.cy + Math.sin(an) * am / F.H, hh, u.y0, u.y1) - u.cy), r: ro, s: s0, o: 1 }, t0 = B * 1.3 + i * step;
        put(u, t0, Math.max(0.6, B * 1.5), f, { keep: true, sp: [sp[0], u.role === 'button' || i === P.length - 1 ? 0.5 : Math.max(0.66, S.z)], outAt: Math.min(0.3, i * 0.03), outX: f.x, outY: f.y, outS: f.s, outR: f.r, outE: [0.7, 0, 0.25, 1], outBlur: 0, beat: u.role === 'button' ? 0.075 : 0, shine: i === 0 && dark(u) ? { at: B * 3, a: 0.4 } : null, in: () => ({ type: 'none', t0: -0.001, fade: 0, blur: 0 }) }); u.m.forEach(q => { out[q.l.id].mo.hang = { t1: t0, y: 7 + 6 * rnd(i + 60), r: 1.4 }; }); });
      clear(shapes, heroes, prods, logos, heads, texts, stick, btns);
    }
    // 2. shapes open up behind everything, from the edge they sit on
    shapes.forEach((u, i) => {
      const t0 = lead + B * (0.25 + 0.25 * (i % 6)), dur = Math.max(0.7, B * 2), L = u.x0 < 0.02, R = u.x1 > 0.98, bot = u.y1 > 0.98, top = u.y0 < 0.02, pre = u.lead.look && u.lead.look.pre, glow = pre && pre.soft > 0.3, bar = u.w / u.h > 2.4 || (pre && pre.solid > 0.95 && u.w * F.W > u.h * F.H * 1.8);
      const piv = { x: X(L && !R ? u.x0 : R && !L ? u.x1 : u.cx), y: Y(bot && !top ? u.y1 : top && !bot ? u.y0 : u.cy) };
      if (S.shape && !glow) { put(u, t0, dur, {}, { sp: null, piv, push: 0.02, outAt: 0.35, outS: 1, outBlur: 0, in: () => ({ type: S.shape, fade: 0, dir: S.shape === 'rise' ? (u.h < 0.2 || bot ? 'up' : L ? 'right' : R ? 'left' : 'up') : u.cx < 0.5 ? 'right' : 'left' }) }); return; }
      if (glow) put(u, t0, dur * 1.4, { s: 0.7 }, { sp: null, piv, push: 0.05, life: u.holds ? null : { s: 0.06, per: 5 + rnd(i) * 2 }, outAt: 0.4 });
      else if (bar || (L && R)) put(u, t0, dur, { x: L && R ? 0 : L ? -X(u.w) * 0.35 : R ? X(u.w) * 0.35 : 0, y: L && R ? (bot ? Y(u.h) : top ? -Y(u.h) : 0) : 0 }, { piv, sp: L && R && (bot || top) ? [sp[0], Math.max(0.9, S.z)] : sp, push: L && R ? 0.03 : 0.02, outAt: 0.35, outY: L && R && bot ? Y(u.h) * 0.6 : 0, in: () => (L && R ? { type: 'none', fade: 3 } : { type: 'wipe', dir: u.cx < 0.5 ? 'right' : 'left', fade: 0 }) });
      else if (u.holds) put(u, t0, dur, { s: 0.86, y: 46 }, { piv: { x: X(u.cx), y: Y(u.cy) }, outAt: 0.3, outS: 0.97, blur: S.blur * 0.4 }); // a card: rises in level, then stays put under its contents
      else put(u, t0, dur, { s: 0.2, r: (u.cx < 0.5 ? -1 : 1) * 18 * S.amp }, { piv, life: u.near ? null : { y: 5, r: 1.6, per: 5 + rnd(i) * 1.6 }, outAt: 0.3, outS: 0.7, blur: 4 });
    });
    // 3. brand first, quietly
    logos.forEach((u, i) => put(u, lead + B * (0.4 + i * 0.25), Math.max(0.6, B * 1.6), { s: 0.82, y: 14 }, { blur: S.blur * 0.7, shine: i ? null : { at: B * 3, a: 0.5 }, outAt: 0.3 }));
    // 4. headline: one word per half or quarter beat, landing on the beat
    const HARD = new Set(['mask', 'glide', 'track', 'type', 'block', 'glitch', 'dolly']); let th = lead ? lead : B * (headFirst ? 0.8 : 2.1), endHead = th;
    if (solo) heads.forEach(u => { const T = textsOf(u); put(u, solo.t0, solo.n * solo.gap + solo.hold + 0.9, { o: 1 }, { sp: null, mark: true, in: q => { if (!T.includes(q)) return { type: 'zoom', s0: zs, t0: lead + 0.35, dur: 0.6, w: sp[0], z: 0.7, fade: 4 }; const l = q.l, k = l.xf.s || 1, a = -l.xf.r * Math.PI / 180, loc = p => { const dx = p.x - l.x, dy = p.y - l.y; return { x: (dx * Math.cos(a) - dy * Math.sin(a)) / k, y: (dx * Math.sin(a) + dy * Math.cos(a)) / k }; }; return { type: 'solo', t0: solo.t0, dur: 0.6, gap: solo.gap, n: solo.n, i0: solo.at.get(q), hold: solo.hold, zf: solo.zf, zm: 2.6, fw: F.W / k, fh: F.H / k, c: loc(cp), u: loc(solo.u), fade: 0 }; }, outS: 1, outBlur: 0, outDur: 0.62, outAt: 0.12, push: 0 }); endHead = lead; });
    else heads.forEach((u, i) => { const W = Math.max(1, ...u.m.filter(q => /headline|text/.test(q.role)).map(q => Motion.words(q.img, hintOf(q)).list.length)), NL = S.line ? Math.max(1, ...u.m.filter(q => /headline|text/.test(q.role)).map(q => Motion.words(q.img, hintOf(q)).lines)) : W, gap = Math.min(B * S.gap, B * 2.6 / NL), dur = (S.head === 'blurup' ? Math.max(0.55, B * 1.3) : S.head === 'drop' ? Math.max(0.75, B * 1.7) : Math.max(0.5, B * 1.1)) * slow, t0 = i ? endHead - dur * 0.3 : th; lettering(u, t0, W > 9 && !HARD.has(S.head) ? 'blurup' : S.head, gap, dur, S.line ? 'line' : 'word', { shine: i || dark(u) ? null : { at: B * 2 + W * gap, a: 0.38, dur: 1.1 }, outAt: 0.12, wave: i ? null : ripple(Math.min(0.09, 0.7 / W), 0.055 * S.amp + 0.02), punch: punch(0.012) }); endHead = t0 + (S.head === 'type' ? Math.max(...u.m.filter(q => /headline|text/.test(q.role)).map(q => charGap(q, dur) * Motion.words(q.img, hintOf(q)).list.reduce((s, v) => s + v.ch.length, 0)), 0.3) : (NL - 1) * gap + dur); });
    // 5. the hero lands on beat three with weight
    const hero = (u, i, isP) => {
      const t0 = lead + B * (lead ? 0.1 : headFirst ? 1.75 : 0.5) + (i + (isP && heroes.length ? 1 : 0)) * B * 0.75, dur = Math.max(0.85, B * 2.4), pre = u.lead.look && u.lead.look.pre, rect = pre && pre.solid > 0.94, bot = u.y1 > 0.965, L = u.x0 < 0.03, R = u.x1 > 0.97, side = u.cx < 0.5 ? -1 : 1, big = u.w * u.h > 0.22;
      const foot = { x: X(u.cx), y: Y(Math.min(u.y1, 1.02)) }, mid = { x: X(u.cx), y: Y(u.cy) };
      if (u.ghost) { put(u, soft, stayDur - soft, stayFrom, { ...stay, push2: 0.03, punch: punch(0.03 * S.amp) }); return; }
      let k = isP ? S.prod : S.hero; if (k === 'card' && !rect) k = isP ? 'toss' : 'reveal'; if (k === 'toss' && (bot || L || R)) k = 'edge'; if (rect && big && /^(slam|toss|float|reveal|card)$/.test(k)) k = 'card'; if (seed % 3 === 2 && k === 'reveal') k = 'edge'; const many = u.m.filter(q => !q.label).length > 1; if (many && (k === 'card' || k === 'reveal')) k = 'lift'; if (k === 'bar' && !rect) k = many ? 'lift' : 'reveal'; if (k === 'drop' && (bot || big)) k = 'slam'; if (k === 'pop' && bot) k = 'grow'; const cutsOff = bot || L || R || u.y0 < 0.02; if (k === 'flip' && cutsOff) k = 'lift';
      const life = bot ? { s: 0.016, per: 4.6 } : isP ? { y: 13 * S.amp, r: 1.8 * S.amp, x: 3, per: 4.2 } : { y: 8, r: 0.5, per: 4.8 }, base = { push2: u.holds ? 0 : 0.012, life, lifePiv: bot ? foot : mid, outAt: 0.22 + (isP ? 0 : 0.06), outY: bot ? 40 : 24, shine: isP && i === 0 ? { at: B * 2, a: 0.4 } : null };
      if (k === 'card') put(u, t0, dur, { o: 1, y: 60 }, { ...base, piv: mid, in: () => ({ type: 'card', w: sp[0], z: Math.max(0.6, S.z), fade: 5, pill: isP }) });
      else if (k === 'slam') put(u, t0, dur, bot ? { y: Y(u.h) * 0.42, s: 1.08, r: side * 2 } : { s: 1.45, r: side * -5 }, { ...base, piv: bot ? foot : mid, blur: S.blur, in: () => ({ type: 'none', fade: 3, blur: S.blur }) });
      else if (k === 'toss') put(u, t0, dur, { x: side * X(0.2), y: Y(0.12), s: 0.5, r: side * 26 * S.amp }, { ...base, blur: S.blur * 0.5, in: () => ({ type: 'none', fade: 3.5, blur: S.blur * 0.5 }) });
      else if (k === 'edge') { const fromSide = (L || R) && !(L && R); put(u, t0, dur, fromSide || !bot ? { x: (L ? -1 : R ? 1 : side) * X(Math.max(0.3, u.w * 0.7)), r: side * 3 } : { y: Y(u.h) * 0.5 }, { ...base, piv: bot ? foot : mid, in: () => ({ type: 'none', fade: 4, blur: 0 }) }); }
      else if (k === 'iris' || k === 'blinds' || k === 'rise' || k === 'bar') put(u, t0, dur * (k === 'bar' ? 0.9 : k === 'rise' ? 1.15 : 1), {}, { ...base, sp: null, piv: mid, outS: 1, outY: 0, outBlur: 0, outDur: 0.6, in: () => ({ type: k, fade: 0, dir: k === 'blinds' ? (side < 0 ? 'right' : 'left') : 'up' }) });
      else if (k === 'glitch') put(u, t0, Math.max(0.55, B * 1.6), {}, { ...base, sp: null, piv: mid, outS: 1, outY: 0, outBlur: 0, in: () => ({ type: 'glitch', fade: 0 }) });
      else if (k === 'dolly') put(u, t0, dur * 0.9, { x: (cp.x - mid.x) * 0.8, y: (cp.y - mid.y) * 0.8, s: 0.12 }, { ...base, sp: [1, 1, 'x'], piv: mid, outY: 0, blur: S.blur, in: () => ({ type: 'none', fade: 3, blur: S.blur }) });
      else if (k === 'drop') put(u, t0, dur * 1.05, { y: -(Y(u.y1) + 60) }, { ...base, fall: true, sp: [1, 1, 'b'], piv: foot, in: () => ({ type: 'none', fade: 40, blur: 0 }) });
      else if (k === 'pop' || k === 'grow') put(u, t0, dur * 1.25, k === 'grow' ? { s: 0.55 } : { s: 0.08, r: side * -16 }, { ...base, sp: [sp[0], big ? Math.max(0.46, S.z) : S.z], piv: bot ? foot : mid, in: () => ({ type: 'none', fade: 5 }) });
      else if (k === 'flip') put(u, t0, dur, {}, { ...base, sp: null, piv: mid, in: () => ({ type: 'flip', w: sp[0] * 0.8, z: S.z, a: 1.95, dir: side, fade: 6 }) });
      else if (k === 'ease') put(u, t0, dur * 1.5, { s: 1.1 }, { ...base, sp: [1, 1, 'x'], piv: bot ? foot : mid, life: bot ? life : { y: 5, per: 5.2 }, in: () => ({ type: 'none', fade: 1, blur: S.blur }) });
      else if (k === 'glide') put(u, t0, dur * 1.5, { x: X(isP ? 0.62 : 0.36) * (L && !R ? -1 : 1) }, { ...base, sp: [1, 1, 'x'], piv: mid, life: bot ? life : { y: 5, per: 5.2 }, in: () => ({ type: 'none', fade: 2.4, blur: S.blur }) });
      else if (k === 'lift') put(u, t0, dur * 1.1, { y: Math.min(150, Y(u.h) * 0.2), s: 1.07 }, { ...base, piv: bot ? foot : mid, in: () => ({ type: 'none', fade: 1.5, blur: S.blur * 0.7 }) });
      else if (k === 'float') put(u, t0, dur * 1.15, { y: 70, s: 0.86, r: side * 7 }, { ...base, in: () => ({ type: 'none', fade: 1.5, blur: S.blur * 0.8 }) });
      else put(u, t0, dur * 1.1, { y: Math.min(120, Y(u.h) * 0.16), s: 1.05 }, { ...base, piv: bot ? foot : mid, in: () => ({ type: 'wipe', dir: 'up', fade: 0, blur: S.blur * 0.35, dur: dur * 0.95 }) });
    };
    heroes.forEach((u, i) => hero(u, i, false)); prods.forEach((u, i) => hero(u, i, true));
    // 6. supporting copy, line by line
    let tt = Math.max(endHead - B * 0.5, lead ? lead + B * 1.4 : B * 4); texts.forEach((u, i) => { const n = Math.max(1, ...u.m.filter(q => q.role === 'text').map(q => Motion.words(q.img, hintOf(q)).list.length)), line = n > 7, gap = line ? B * 0.3 : Math.min(B * 0.2, B * 1.4 / n), dur = (S.body === 'drop' ? Math.max(0.7, B * 1.5) : Math.max(0.5, B * 1.2)) * (slow > 1 ? 1 + (slow - 1) * 0.7 : 1); lettering(u, tt, S.body, gap, dur, line || S.line ? 'line' : 'word', { outAt: 0.06 * (i % 3) }); tt += Math.min(B * 0.75, B * 2.4 / Math.max(1, texts.length)); });
    // 7. stickers pop on the off-beats
    let ts = Math.max(lead + B * (lead ? 1 : 3.5), tt - B * 1.5); stick.forEach((u, i) => {
      if (u.m.length > 1 || u.lead.row) { const n = u.m.length; put(u, ts, 0.7 + n * 0.06, { o: 1 }, { sp: null, in: q => ({ type: 'zoom', s0: zs, t0: ts + (q.row ? q.row.indexOf(q) : u.m.indexOf(q)) * Math.min(B * 0.25, 0.09), dur: 0.6, w: sp[0], z: Math.max(0.5, S.z), fade: 4 }), outAt: 0.05, outS: 1 }); ts += B * 0.5; return; } // a row of icons: each pops exactly where it belongs
      const free = !u.near && !u.holds; put(u, ts, Math.max(0.6, B * 1.7), free ? { s: S.calm ? 0.8 : 0.2, r: S.calm ? 0 : (rnd(i) < 0.5 ? -1 : 1) * 40 * S.amp } : { s: S.calm ? 0.8 : 0.4 }, { sp: [sp[0] * 1.05, pz], life: free ? { y: 8 * S.amp, r: 4 * S.amp, per: 3.4 + rnd(i + 9) * 1.4 } : null, outAt: (i % 5) * 0.05, outS: 0.6, in: () => ({ type: 'none', fade: 4 }) }); ts += B * 0.5;
    });
    // badges land after what they sit on, then share its movement
    U.filter(u => u.on).forEach((u, i) => {
      const host = out[u.on.lead.l.id], hk = host ? host.mo.in.t0 + host.mo.in.dur : B * 3, t0 = Math.min(hk - 0.15 + i * B * 0.5, tOut - 1.2); put(u, t0, Math.max(0.6, B * 1.6), S.calm ? { s: 0.8 } : { s: 0.25, r: -24 * S.amp }, { sp: [sp[0] * 1.05, pz], outAt: 0.04, outS: 0.7, in: q => (/text|headline/.test(q.role) && q !== u.lead ? { type: 'none', fade: 3 } : { type: 'none', fade: 4 }) });
      if (host) u.m.forEach(q => { const m = out[q.l.id].mo; m.life = host.mo.life ? { ...host.mo.life } : undefined; m.push2 = host.mo.push2; m.cp2 = host.mo.cp2; if (!m.life) delete m.life; });
    });
    // 8. the button opens last and keeps nudging on the beat
    btns.forEach((u, i) => { const t0 = Math.min(Math.max(tt + B * 0.9, B * 5.5) + i * B * 0.5, Math.min(D, tOut) * 0.74), dur = Math.max(0.7, B * 1.8); put(u, t0, dur, { o: 1, y: 18 }, { beat: 0.075, outAt: 0.02, outS: 0.86, shine: { at: B * 1.5, a: 0.55 }, in: q => (q === u.lead ? { type: 'grow', from: u.cx < 0.35 ? 'left' : u.cx > 0.65 ? 'right' : 'mid', w: sp[0], z: 0.62, fade: 5 } : /text|headline/.test(q.role) ? { type: 'blurup', t0: t0 + dur * 0.35, dur: 0.5, gap: 0.07, fade: 0 } : { type: 'none', t0: t0 + dur * 0.35, fade: 2 }) }); });
    if (name === 'dive') { const S_ = shown.filter(u => !u.ghost && !u.m.every(q => q.role === 'shape')), all = S_.flatMap(u => [u, ...u.m.filter(q => q.role !== 'shape').map(({ g }) => ({ x0: g.cx - g.w / 2, x1: g.cx + g.w / 2, y0: g.cy - g.h / 2, y1: g.cy + g.h / 2 }))]), box = S_.length ? { x0: Math.min(...S_.map(u => u.x0)), x1: Math.max(...S_.map(u => u.x1)), y0: Math.min(...S_.map(u => u.y0)), y1: Math.max(...S_.map(u => u.y1)) } : null, G = 0.028, ax = (a, b) => (a < 0.008 && b > 0.992 ? 1.14 : 1 / (a < 0.008 ? b + G : b > 0.992 ? 1 - a + G : b - a + G * 2)), room = box ? Math.min(...[box, ...all].map(q => Math.min(ax(q.x0, q.x1), ax(q.y0, q.y1)))) : 1.2, z = room >= 1.14 ? Math.min(room, 2.7) : 0.78, spot = (a, b) => { if (z <= 1) return 0.5; const h = 0.5 / z, l = Math.max(h, Math.min(1, b) + (b > 0.992 ? 0 : G * 0.9) - h), r = Math.min(1 - h, Math.max(0, a) - (a < 0.008 ? 0 : G * 0.9) + h); return l > r ? clamp((l + r) / 2, h, 1 - h) : clamp((a + b) / 2, l, r); }, at = box ? { x: X(spot(box.x0, box.x1)), y: Y(spot(box.y0, box.y1)) } : { x: X(0.5), y: Y(0.5) }; for (const v of Object.values(out)) v.mo.cam = { t0: 0.45, dur: 1.45, t1: tOut + (o.out ? 0.5 : 0), z, at }; }
    if (name === 'lights') { const u = main || U[0], top = items.filter(q => out[q.l.id]).sort((a, b) => b.g.z - a.g.z)[0]; out[top.l.id].mo.lights = { t0: 0.32, dur: 1, t1: o.out ? tOut + 0.2 : 1e9, x: X(u.cx), y: Y(clamp(u.cy, 0.25, 0.75)) }; }
    const own = S.after ? S.after({ out, items, U, o, D, F, B, tOut, rnd }) : null; // a preset that was added has the last word
    const read = readOf(items, out, D, name === 'snap' || own === 'keys' ? r => r.keys[r.mo.fl === undefined ? 2 : r.mo.fl].t : null);
    return { out, style: name, label: S.label, bpm: Math.round(60 / B), units: U.length, read, why: picked ? choose.why : '' };
  }
  const plainName = n => { const v = clean(n); return !v || AUTO.test(v) || /^(vector smart object|object|element|asset|untitled|frame|rect|mask|bitmap|raster|part)\b/.test(v); }; // a name nobody typed
  return { assign, units, plan, choose, STYLE, POOL, WHY, kindOf, plainName };
})();
