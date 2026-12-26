// Opens a PDF design (Illustrator, Figma, Canva, CorelDRAW, InDesign...) as layers, in the same shape a Photoshop file has.
// Named layers in the file are kept. Everything else is told apart by what is drawn: each block of words, each picture and each group of shapes.
const PdfRead = (() => {
  const V = '3.11.174', BASE = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@' + V + '/build/'; let lib = null;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const script = src => getJS(src, 'PDF reader');
  // the reader hands its data over instead of copying it, and after a lot of graphics work Chrome can lose data that way: always copy
  const steady = () => { const own = window.structuredClone; if (!own || own.steady) return; const f = o => own.call(window, o); f.steady = true; window.structuredClone = f; };
  function load() { if (!lib) lib = (async () => { steady(); if (!window.pdfjsLib) await script(BASE + 'pdf.min.js'); if (!window.pdfjsWorker) await script(BASE + 'pdf.worker.min.js'); return window.pdfjsLib; })().catch(e => { lib = null; throw e; }); return lib; }
  const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  const boxOf = (m, P) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { const X = m[0] * x + m[2] * y + m[4], Y = m[1] * x + m[3] * y + m[5]; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; } return [x0, y0, x1, y1]; };
  const cut = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])], join = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])], size = b => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]), hits = (a, b, g = 0) => a[0] - g < b[2] && a[2] + g > b[0] && a[1] - g < b[3] && a[3] + g > b[1];

  /* ---- read the drawing orders of a page and list what each one paints ---- */
  function study(fn, args, page, OPS, base, view, names, shown) {
    const items = [], NAME = {}; for (const k in OPS) NAME[OPS[k]] = k; const all = [-1e7, -1e7, 1e7, 1e7];
    let s = { m: base, clip: all, ca: 1, CA: 1, bm: 'source-over', mask: false, tm: [1, 0, 0, 1, 0, 0], cs: 0, ws: 0, hs: 1, lead: 0, font: null, fs: 0, rise: 0, mode: 0, lw: 1, fill: '', x: 0, y: 0, lx: 0, ly: 0 }; const stack = [], ends = new Map(), open = [], marks = []; let path = null, atom = null, masking = 0, pend = null;
    const push = (i, kind) => { stack.push({ ...s }); open.push([i, kind]); }, pop = i => { if (stack.length) { const t = s; s = stack.pop(); Object.assign(s, { tm: t.tm, x: t.x, y: t.y, lx: t.lx, ly: t.ly }); } const o = open.pop(); if (o) ends.set(o[0], i); };
    const hid = () => marks.some(q => q && q.off), layer = () => { const L = marks.filter(q => q && q.name); return L.length ? L.map(q => q.name) : null; };
    const add = (i, kind, box, more) => { if (masking || hid()) return; const b = cut(box, s.clip); if (!(b[2] - b[0] > 0.05 && b[3] - b[1] > 0.05) || !hits(b, view)) return; const it = { i, j: i, kind, box: b, bm: s.bm, ocg: layer(), fill: s.fill, ca: s.ca, ...more }; if (atom) { if (atom.box) atom.box = join(atom.box, b); else atom.box = b; atom.n++; if (kind === 'text') atom.text += ' ' + (more.text || ''); atom.kinds.add(kind); return; } items.push(it); };
    for (let i = 0; i < fn.length; i++) {
      const a = args[i], n = NAME[fn[i]];
      switch (n) {
        case 'save': push(i, 'q'); break; case 'restore': pop(i); break;
        case 'transform': s.m = mul(s.m, a); break;
        case 'setLineWidth': s.lw = a[0]; break; case 'setFillRGBColor': s.fill = Array.from(a).slice(0, 3).join(); break; case 'setFillColorN': s.fill = 'p' + i; break;
        case 'setGState': for (const [k, v] of a[0]) { if (k === 'ca') s.ca = v; else if (k === 'CA') s.CA = v; else if (k === 'BM') s.bm = v; else if (k === 'SMask') s.mask = !!v; else if (k === 'LW') s.lw = v; else if (k === 'Font') { s.font = v[0]; s.fs = v[1]; } } break;
        case 'constructPath': { const P = [], [o, c] = a; let j = 0, x = 0, y = 0; for (const q of o) { const f = q | 0; if (f === OPS.rectangle) { x = c[j]; y = c[j + 1]; P.push([x, y], [x + c[j + 2], y], [x, y + c[j + 3]], [x + c[j + 2], y + c[j + 3]]); j += 4; } else if (f === OPS.moveTo || f === OPS.lineTo) { x = c[j]; y = c[j + 1]; P.push([x, y]); j += 2; } else if (f === OPS.curveTo) { P.push([c[j], c[j + 1]], [c[j + 2], c[j + 3]], [c[j + 4], c[j + 5]]); x = c[j + 4]; y = c[j + 5]; j += 6; } else if (f === OPS.curveTo2 || f === OPS.curveTo3) { P.push([c[j], c[j + 1]], [c[j + 2], c[j + 3]]); j += 4; } } const b = P.length ? boxOf(s.m, P) : null; path = b && path ? { b: join(path.b, b), n: path.n + 1, rect: false } : b ? { b, n: 1, rect: o.length === 1 && (o[0] | 0) === OPS.rectangle } : path; break; }
        case 'clip': case 'eoClip': pend = path; break;
        case 'endPath': case 'fill': case 'eoFill': case 'stroke': case 'closeStroke': case 'fillStroke': case 'eoFillStroke': case 'closeFillStroke': case 'closeEOFillStroke': {
          if (path && n !== 'endPath') { const st = /troke/.test(n), g = st ? s.lw * Math.sqrt(Math.abs(s.m[0] * s.m[3] - s.m[1] * s.m[2])) / 2 + 0.2 : 0, see = (/ill/.test(n) ? s.ca : 0) + (st ? s.CA : 0); if (see > 0.003) add(i, 'path', [path.b[0] - g, path.b[1] - g, path.b[2] + g, path.b[3] + g], { stroke: !/ill/.test(n), rect: path.rect }); }
          if (pend) { s.clip = cut(s.clip, pend.b); pend = null; } path = null; break; }
        case 'shadingFill': add(i, 'path', s.clip[0] < -1e6 ? view : s.clip, { grad: true }); break;
        case 'beginText': s.tm = [1, 0, 0, 1, 0, 0]; s.x = s.y = s.lx = s.ly = 0; break;
        case 'setCharSpacing': s.cs = a[0]; break; case 'setWordSpacing': s.ws = a[0]; break; case 'setHScale': s.hs = a[0] / 100; break; case 'setLeading': s.lead = -a[0]; break; case 'setTextRise': s.rise = a[0]; break; case 'setTextRenderingMode': s.mode = a[0]; break;
        case 'setFont': s.font = a[0]; s.fs = a[1]; break;
        case 'moveText': s.x = s.lx += a[0]; s.y = s.ly += a[1]; break; case 'setLeadingMoveText': s.lead = a[1]; s.x = s.lx += a[0]; s.y = s.ly += a[1]; break; case 'nextLine': s.x = s.lx; s.y = s.ly += s.lead; break;
        case 'setTextMatrix': s.tm = Array.from(a); s.x = s.y = s.lx = s.ly = 0; break;
        case 'showText': {
          let f = null; try { f = page.commonObjs.has(s.font) ? page.commonObjs.get(s.font) : null; } catch (e) { f = null; } const u = f && f.fontMatrix ? f.fontMatrix[0] : 0.001; let w = 0, t = ''; for (const g of a[0]) { if (typeof g === 'number') { w -= g * s.fs / 1000; if (g < -180) t += ' '; continue; } if (!g) continue; w += (g.width || 0) * u * s.fs + s.cs + (g.isSpace ? s.ws : 0); t += g.unicode || ''; } w *= s.hs;
          const m = mul(s.m, s.tm), H = Math.abs(s.fs), up = (f && f.ascent > 0.4 && f.ascent < 1.5 ? f.ascent : 0.92) * H, dn = (f && f.descent < 0 && f.descent > -0.7 ? f.descent : -0.24) * H, y = s.y + s.rise, x0 = Math.min(s.x, s.x + w) - H * 0.05, x1 = Math.max(s.x, s.x + w) + H * 0.05, px = H * Math.hypot(m[2], m[3]);
          const v = s.mode & 3; if (t.trim() && s.mode !== 3 && s.mode !== 7 && (v === 1 ? s.CA : s.ca) > 0.003) add(i, 'text', boxOf(m, [[x0, y + dn], [x1, y + dn], [x0, y + up], [x1, y + up]]), { text: t, px, turn: Math.round(Math.atan2(m[1], m[0]) * 180 / Math.PI), font: (f && f.name) || '', base: boxOf(m, [[s.x, y]])[1], x0: boxOf(m, [[s.x, y]])[0], x1: boxOf(m, [[s.x + w, y]])[0] }); s.x += w; break; }
        case 'paintImageXObject': case 'paintInlineImageXObject': case 'paintImageMaskXObject': case 'paintSolidColorImageMask': case 'paintInlineImageXObjectGroup': add(i, /Mask/.test(n) ? 'path' : 'image', boxOf(s.m, [[0, 0], [1, 0], [0, 1], [1, 1]]), { pic: true }); break;
        case 'paintImageXObjectRepeat': case 'paintImageMaskXObjectRepeat': { const [, sx, p, q, sy, pos] = n === 'paintImageXObjectRepeat' ? [0, a[1], 0, 0, a[2], a[3]] : a; let b = null; for (let j = 0; j < pos.length; j += 2) { const r = boxOf(mul(s.m, [sx, p, q, sy, pos[j], pos[j + 1]]), [[0, 0], [1, 0], [0, 1], [1, 1]]); b = b ? join(b, r) : r; } if (b) add(i, /Mask/.test(n) ? 'path' : 'image', b, { pic: true }); break; }
        case 'paintImageMaskXObjectGroup': { let b = null; for (const g of a[0]) { const r = boxOf(mul(s.m, g.transform), [[0, 0], [1, 0], [0, 1], [1, 1]]); b = b ? join(b, r) : r; } if (b) add(i, 'path', b, { pic: true }); break; }
        case 'paintFormXObjectBegin': push(i, 'f'); if (a[0]) s.m = mul(s.m, a[0]); if (a[1]) s.clip = cut(s.clip, boxOf(s.m, [[a[1][0], a[1][1]], [a[1][2], a[1][1]], [a[1][0], a[1][3]], [a[1][2], a[1][3]]])); break; case 'paintFormXObjectEnd': pop(i); break;
        case 'beginGroup': { push(i, 'g'); const g = a[0], whole = !g.smask && (s.ca < 0.999 || s.bm !== 'source-over' || s.mask); if (g.smask) masking++; else if (whole && !atom && !masking) { atom = { i, d: open.length, box: null, n: 0, text: '', kinds: new Set(), bm: s.bm, ocg: layer(), ca: s.ca, off: hid() }; } if (g.matrix) s.m = mul(s.m, g.matrix); if (g.bbox) s.clip = cut(s.clip, boxOf(s.m, [[g.bbox[0], g.bbox[1]], [g.bbox[2], g.bbox[1]], [g.bbox[0], g.bbox[3]], [g.bbox[2], g.bbox[3]]])); s.ca = s.CA = 1; s.bm = 'source-over'; s.mask = false; break; }
        case 'endGroup': { const g = a[0]; if (g.smask) masking--; const A = atom && atom.d === open.length ? atom : null; if (A) atom = null; pop(i); if (A && A.box && !A.off) items.push({ i: A.i, j: i, kind: A.kinds.size === 1 ? [...A.kinds][0] : 'group', box: A.box, bm: A.bm, ocg: A.ocg, text: A.kinds.size === 1 && A.kinds.has('text') ? A.text.trim() : null, px: 0, ca: A.ca, atom: true, fill: 'g' + i }); break; }
        case 'beginMarkedContent': marks.push(null); break; case 'beginMarkedContentProps': { const p = a[1], id = p && a[0] === 'OC' ? (p.type === 'OCG' ? p.id : p.ids && p.ids[0]) : null; marks.push(id ? { name: names(id), off: !shown(p) } : null); break; } case 'endMarkedContent': marks.pop(); break;
      }
    }
    return { items, ends };
  }

  /* ---- put what belongs together into one layer ---- */
  function gather(items, W, H) {
    const page = W * H, L = [], near = Math.min(W, H) * 0.012, big = it => size(cut(it.box, [0, 0, W, H])) > page * 0.55;
    const plain = n => !n || /^(layer|calque|ebene|capa|слой)\s*\d*$/i.test(n.trim()) || /^<.*>$/.test(n);
    const G = new Map(); for (const it of items) if (it.ocg) { const k = it.ocg.join('\u0001'); (G.get(k) || G.set(k, []).get(k)).push(it); }
    const named = [...G.keys()].filter(k => !plain(k.split('\u0001').pop())), whole = new Set(named.length >= 3 || (named.length > 1 && named.length === G.size) ? named.filter(k => { const q = G.get(k); return !(q.length > items.length * 0.7 && q.length > 12); }) : []);
    const words = (a, b) => { // two bits of type in one block: same line, or the next line of the same size
      if (a.turn !== b.turn || a.ocgk !== b.ocgk) return false; const h = Math.max(a.px, b.px), l = Math.min(a.px, b.px), A = a.last, B = b.box, dy = Math.abs(b.base - a.base); if (a.turn) return hits(a.box, B, l * 0.5) && h < l * 1.3; if (dy < h * (l < h * 0.8 ? 0.6 : 0.35)) return l > h * 0.3 && B[0] < A[2] + h * 1.1 && B[2] > A[0] - h * 1.1; return h < l * 1.18 && dy < h * 1.75 && B[0] < a.box[2] + h && B[2] > a.box[0] - h && (a.font === b.font || dy < h * 1.45); };
    const shapes = (a, b) => { if (a.ocgk !== b.ocgk) return false; const A = size(a.box), B = size(b.box), up = Math.max(A, B), lo = Math.min(A, B); if (up > page * 0.045 && lo < up * 0.4) return false; // a small thing on a big panel is its own thing
      const s = Math.min(Math.max(a.box[2] - a.box[0], a.box[3] - a.box[1]), Math.max(b.box[2] - b.box[0], b.box[3] - b.box[1])), hh = Math.min(a.box[3] - a.box[1], b.box[3] - b.box[1]); return hits(a.box, b.box, Math.max(near, Math.min(hh * 0.45, near * 4), s * 0.08)); };
    for (const it of items) {
      it.ocgk = it.ocg ? it.ocg.join('\u0001') : ''; it.last = it.box; let to = null;
      if (whole.has(it.ocgk)) { to = L.find(q => q.whole === it.ocgk); if (!to) { L.push({ ...it, whole: it.ocgk, name: it.ocg[it.ocg.length - 1], items: [it], kinds: new Set([it.kind]) }); continue; } }
      else for (let k = L.length - 1; k >= 0; k--) {
        const c = L[k]; if (c.whole) { if (hits(c.box, it.box)) break; continue; } const ok = c.bm === it.bm && (
          it.kind === 'text' && c.kind === 'text' && it.px && c.px ? words(c, it) :
          it.kind === 'path' && c.kind === 'path' ? (big(it) ? big(c) && k === 0 : !big(c) && shapes(c, it)) :
          it.kind === 'image' && c.kind === 'image' ? !it.atom && !c.atom && strip(c.last, it.box) : false);
        if (ok) { to = c; break; }
        // a soft shadow sits right under the thing that throws it
        if ((c.shade || (c.bm === 'multiply' && c.kind !== 'text')) && !big(c) && it.bm === 'source-over' && size(cut(c.box, it.box)) > size(it.box) * 0.6 && size(c.box) < size(it.box) * 4) { c.kind = it.kind === 'text' ? 'group' : it.kind; c.bm = 'source-over'; c.shade = false; to = c; break; }
        if (hits(c.box, it.box)) break;
      }
      if (!to) { L.push({ ...it, items: [it], kinds: new Set([it.kind]), name: '', end: it.x1 }); continue; }
      to.items.push(it); to.kinds.add(it.kind); to.box = join(to.box, it.box); to.last = it.box; if (it.kind === 'text') { const same = Math.abs(it.base - to.base) < Math.max(it.px, to.px) * 0.35; to.text = ((to.text || '') + (same ? (it.x0 - (to.end ?? it.x0) > it.px * 0.14 ? ' ' : '') : '\n') + it.text); to.base = it.base; to.px = Math.max(to.px || 0, it.px || 0); } to.end = it.x1; if (to.bm !== it.bm) to.mixed = true;
    }
    // too many pieces: the smallest shapes join their neighbours
    const free = (a, b) => { const lo = Math.min(a, b), hi = Math.max(a, b); for (let k = lo + 1; k < hi; k++) if (hits(L[k].box, L[hi].box)) return false; return true; };
    const most = window.Device && Device.lite ? 36 : 70; for (let guard = 0; L.length > most && guard < 4000; guard++) { let s = -1, v = Infinity; L.forEach((c, i) => { if (c.whole || c.kind === 'text' && L.length < most + 10 || c.stuck) return; const z = size(c.box); if (z < v) { v = z; s = i; } }); if (s < 0) break; const c = L[s]; let to = -1, d = Infinity; L.forEach((q, i) => { if (i === s || q.whole || q.ocgk !== c.ocgk || (i === 0 && size(q.box) > page * 0.55) || !free(i, s)) return; const e = join(q.box, c.box), z = size(e) - size(q.box) + Math.abs(i - s) * page * 0.0005; if (z < d) { d = z; to = i; } }); if (to < 0) { c.stuck = true; continue; } const t = L[Math.min(to, s)], u = L[Math.max(to, s)]; t.items.push(...u.items); t.box = join(t.box, u.box); u.kinds.forEach(k => t.kinds.add(k)); t.mixed = t.mixed || u.mixed || t.bm !== u.bm; t.text = [t.text, u.text].filter(Boolean).join(' ') || null; if (t.kind !== u.kind) t.kind = 'group'; L.splice(Math.max(to, s), 1); }
    return L;
  }
  const strip = (a, b) => { const e = 1.2; return (Math.abs(a[0] - b[0]) < e && Math.abs(a[2] - b[2]) < e && Math.abs(a[3] - b[1]) < e) || (Math.abs(a[1] - b[1]) < e && Math.abs(a[3] - b[3]) < e && Math.abs(a[2] - b[0]) < e) || (Math.abs(a[0] - b[0]) < e && Math.abs(a[2] - b[2]) < e && Math.abs(a[1] - b[3]) < e); };

  /* ---- the same page with only some of it painted ---- */
  function only(fn, args, ends, keep, OPS, bmOff) {
    const F = [], A = [], put = (f, a) => { F.push(f); A.push(a); }, inside = [], sorted = keep.map(q => [q.i, q.j]).sort((a, b) => a[0] - b[0]), any = (a, b) => { for (const [i, j] of sorted) { if (i > b) return false; if (j >= a) return true; } return false; }; let k = 0;
    const PAINT = new Set(['fill', 'eoFill', 'stroke', 'closeStroke', 'fillStroke', 'eoFillStroke', 'closeFillStroke', 'closeEOFillStroke'].map(q => OPS[q])), PIC = new Set(['paintImageXObject', 'paintInlineImageXObject', 'paintImageMaskXObject', 'paintSolidColorImageMask', 'paintInlineImageXObjectGroup', 'paintImageXObjectRepeat', 'paintImageMaskXObjectRepeat', 'paintImageMaskXObjectGroup', 'shadingFill'].map(q => OPS[q])), MOVE = new Set(['setTextMatrix', 'moveText', 'setLeadingMoveText', 'nextLine', 'endText', 'beginText'].map(q => OPS[q]));
    let mode = 0, ca = 1, CA = 1; const st = [];
    for (let i = 0; i < fn.length; i++) {
      while (k < sorted.length && sorted[k][1] < i) k++; const own = k < sorted.length && sorted[k][0] <= i && i <= sorted[k][1], f = fn[i], a = args[i];
      if (own && sorted[k][1] > sorted[k][0]) { // a finished group: taken whole
        for (; i <= sorted[k][1]; i++) put(fn[i], args[i]); i--; continue; }
      if (ends.has(i)) { const e = ends.get(i), mask = f === OPS.beginGroup && a[0].smask; if (!mask && !any(i, e)) { i = e; continue; } if (mask) { for (; i <= e; i++) put(fn[i], args[i]); i--; continue; } st.push([mode, ca, CA]); put(f, a); continue; }
      if (f === OPS.restore || f === OPS.endGroup || f === OPS.paintFormXObjectEnd) { const q = st.pop(); if (q) [mode, ca, CA] = q; put(f, a); continue; }
      if (f === OPS.setGState) { for (const [n, v] of a[0]) { if (n === 'ca') ca = v; if (n === 'CA') CA = v; } if (bmOff && a[0].some(q => q[0] === 'BM')) { const r = a[0].filter(q => q[0] !== 'BM'); if (r.length) put(f, [r]); continue; } put(f, a); continue; }
      if (f === OPS.setTextRenderingMode) { mode = a[0]; put(f, a); continue; }
      if (own) { put(f, a); continue; }
      if (PAINT.has(f)) { if (F[F.length - 1] === OPS.constructPath) { F.pop(); A.pop(); } put(OPS.endPath, null); continue; }
      if (PIC.has(f)) continue;
      if (f === OPS.showText) { if (mode >= 4) { put(OPS.setTextRenderingMode, [7]); put(f, a); put(OPS.setTextRenderingMode, [mode]); continue; } let j = i + 1, on = false; while (j < fn.length && !MOVE.has(fn[j])) { if (fn[j] === OPS.showText) { on = true; break; } j++; } if (on) { put(OPS.setGState, [[['ca', 0], ['CA', 0]]]); put(f, a); put(OPS.setGState, [[['ca', ca], ['CA', CA]]]); } continue; }
      put(f, a);
    }
    return { fnArray: F, argsArray: A, lastChunk: true };
  }

  const SMALL = () => Math.min(screen.width, screen.height) < 700 || (navigator.deviceMemory || 8) < 4;
  async function open(file) {
    const L = await load(), data = new Uint8Array(await file.arrayBuffer()); let ok = false; for (let i = 0; i < Math.min(1024, data.length - 4); i++) if (data[i] === 37 && data[i + 1] === 80 && data[i + 2] === 68 && data[i + 3] === 70) { ok = true; break; }
    if (!ok) throw new Error(/\.ai$/i.test(file.name) ? 'save it from Illustrator with "Create PDF Compatible File" ticked, or as a PDF' : 'this is not a PDF');
    try { return await L.getDocument({ data, isEvalSupported: false, useSystemFonts: true, verbosity: 0 }).promise; } catch (e) { if (e && e.name === 'PasswordException') throw new Error('it is locked with a password. Save a copy without one'); throw e; }
  }
  const TASK = { annotationMode: 0, background: 'rgba(0,0,0,0)' };
  async function draw(page, scale, box) { // box: the part of the page wanted, in points
    const vp = page.getViewport({ scale, offsetX: -box[0] * scale, offsetY: -box[1] * scale }), c = mk((box[2] - box[0]) * scale, (box[3] - box[1]) * scale), x = c.getContext('2d', { willReadFrequently: true }); await page.render({ canvasContext: x, viewport: vp, ...TASK }).promise; return c;
  }
  // every layer of one page
  async function layers(doc, n) {
    const L = window.pdfjsLib, OPS = L.OPS, page = await doc.getPage(n), v1 = page.getViewport({ scale: 1 }), W = v1.width, H = v1.height, lim = SMALL() ? 1500 : 2160, scale = Math.min(lim / Math.min(W, H), lim * 1.4 / Math.max(W, H), 12), view = [0, 0, W, H];
    const full = await draw(page, scale, view), state = [...page._intentStates.values()].find(q => q.operatorList && q.operatorList.lastChunk); const flat = mk(full.width, full.height); { const x = flat.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, flat.width, flat.height); x.drawImage(full, 0, 0); }
    const one = [{ name: 'Design', left: 0, top: 0, canvas: flat, opacity: 1, blendMode: 'normal' }], out = { W: full.width, H: full.height, flat, children: one, simple: true }; if (!state) return out;
    const src = state.operatorList, fn = src.fnArray.slice(), args = src.argsArray.slice(), oc = await doc.getOptionalContentConfig(), was = page._maybeCleanupAfterRender; page._maybeCleanupAfterRender = false;
    try {
      const { items, ends } = study(fn, args, page, OPS, v1.transform, [-W * 0.5, -H * 0.5, W * 1.5, H * 1.5], id => { const g = oc.getGroup(id); return g ? g.name : null; }, p => oc.isVisible(p)); if (!items.length) return out;
      const C = gather(items.filter(it => hits(it.box, view)), W, H), made = [], put = q => { src.fnArray = q.fnArray; src.argsArray = q.argsArray; }; if (C.length < 2 && !C[0]) return out;
      let nP = 0, nS = 0; const m = Math.max(W, H) * 0.12;
      for (const c of C) {
        const plain = !c.mixed && c.bm !== 'source-over', pad = 2 / scale + Math.max(1, (c.px || 0) * 0.25), box = [Math.max(-W * 0.5, c.box[0] - pad), Math.max(-H * 0.5, c.box[1] - pad), Math.min(W * 1.5, c.box[2] + pad), Math.min(H * 1.5, c.box[3] + pad)].map((v, i) => i < 2 ? Math.floor(v * scale) / scale : Math.ceil(v * scale) / scale); if (box[2] - box[0] < 0.2 || box[3] - box[1] < 0.2) continue;
        put(only(fn, args, ends, c.items, OPS, plain)); const cv = await draw(page, scale, box), area = size(cut(c.box, view)) / (W * H), text = c.kind === 'text' && c.text ? c.text.replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').trim() : null;
        const name = c.name || (text ? text.replace(/\s+/g, ' ').slice(0, 40) : area > 0.85 && !made.length ? 'Background' : c.kinds.has('image') ? 'Picture ' + ++nP : c.kind === 'group' && c.text ? c.text.trim().replace(/\s+/g, ' ').slice(0, 40) : 'Shape ' + ++nS), g = c.ocg && !c.whole ? c.ocg.join(' / ') : '';
        made.push({ name, left: Math.round(box[0] * scale), top: Math.round(box[1] * scale), canvas: cv, opacity: 1, blendMode: plain ? c.bm.replace(/-/g, ' ').replace('lighter', 'linear dodge') : 'normal', folder: g, ...(text ? { text: { text, style: { fontSize: c.px * scale }, transform: [1, 0, 0, 1, 0, 0] } } : {}), ...(c.kinds.has('image') ? { placedLayer: { type: 'raster' } } : c.kind === 'path' ? { vectorFill: { type: 'color' } } : {}) }); await new Promise(r => setTimeout(r, 0));
      }
      put({ fnArray: fn, argsArray: args });
      // the paper itself, when the design does not cover it
      const see = mk(64, 64), sx = see.getContext('2d', { willReadFrequently: true }); sx.drawImage(full, 0, 0, 64, 64); const d = sx.getImageData(0, 0, 64, 64).data; let bare = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) bare++; if (bare > 6) { const p = mk(full.width, full.height), x = p.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, p.width, p.height); made.unshift({ name: 'Paper', left: 0, top: 0, canvas: p, opacity: 1, blendMode: 'normal' }); }
      if (!made.length) return out; out.off = differ(made, flat); if (out.off > 9) return out; // the pieces have to add up to the page
      const root = []; for (const q of made) { const { folder, ...l } = q; const last = root[root.length - 1]; if (folder) { if (last && last.children && last.name === folder) last.children.push(l); else root.push({ name: folder, children: [l] }); } else root.push(l); }
      out.children = root; out.simple = false; return out;
    } finally { src.fnArray = fn; src.argsArray = args; page._maybeCleanupAfterRender = was; }
  }
  const GCO = { normal: 'source-over', 'linear dodge': 'lighter' };
  function differ(made, flat) { const w = 200, h = Math.max(1, Math.round(200 * flat.height / flat.width)), k = w / flat.width, a = mk(w, h), x = a.getContext('2d', { willReadFrequently: true }), b = mk(w, h), y = b.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = y.imageSmoothingQuality = 'high'; for (const l of made) { x.globalCompositeOperation = GCO[l.blendMode] || l.blendMode.replace(/ /g, '-'); x.drawImage(l.canvas, l.left * k, l.top * k, l.canvas.width * k, l.canvas.height * k); } y.drawImage(flat, 0, 0, w, h); const A = x.getImageData(0, 0, w, h).data, B = y.getImageData(0, 0, w, h).data; let s = 0; for (let i = 0; i < A.length; i += 4) s += Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); return s / (w * h); }

  const MAX = 40;
  // the whole file, dressed as a Photoshop document; pages are its artboards and are read when they are opened
  async function read(file) {
    const doc = await open(file), n = doc.numPages, many = Math.min(n, MAX), P = []; let x = 0;
    if (n === 1) { const q = await layers(doc, 1); doc.destroy(); return { pdf: true, width: q.W, height: q.H, children: q.children, canvas: q.flat, simple: q.simple, off: q.off }; }
    for (let i = 1; i <= many; i++) { const p = await doc.getPage(i), v = p.getViewport({ scale: 1 }), lim = SMALL() ? 1500 : 2160, s = Math.min(lim / Math.min(v.width, v.height), lim * 1.4 / Math.max(v.width, v.height), 12), w = Math.round(v.width * s), h = Math.round(v.height * s); P.push({ name: 'Page ' + i, artboard: { rect: { left: x, top: 0, right: x + w, bottom: h } }, children: null, x }); x += w + 100; }
    const psd = { pdf: true, width: x, height: Math.max(...P.map(q => q.artboard.rect.bottom)), children: P, more: n - many };
    psd.fill = async i => { P.forEach((q, j) => { if (j !== i) q.children = null; }); const q = P[i]; if (!q || q.children) return; const r = await layers(doc, i + 1), go = L => L.forEach(l => { if (l.children) go(l.children); else l.left += q.x; }); go(r.children); q.artboard.rect.right = q.x + r.W; q.artboard.rect.bottom = r.H; q.children = r.children; psd.simple = r.simple; };
    psd.thumbs = async (side = 200) => { const o = []; for (let i = 0; i < many; i++) { const p = await doc.getPage(i + 1), v = p.getViewport({ scale: 1 }), s = side / Math.max(v.width, v.height), c = await draw(p, s, [0, 0, v.width, v.height]), w = mk(c.width, c.height), y = w.getContext('2d'); y.fillStyle = '#fff'; y.fillRect(0, 0, w.width, w.height); y.drawImage(c, 0, 0); o.push(w); await new Promise(r => setTimeout(r, 0)); } return o; };
    return psd;
  }
  // every page as one flat picture, for the Showcase
  async function pages(file, max = 12) { const doc = await open(file), o = []; for (let i = 1; i <= Math.min(max, doc.numPages); i++) { const p = await doc.getPage(i), v = p.getViewport({ scale: 1 }), s = 1600 / Math.max(v.width, v.height), c = await draw(p, s, [0, 0, v.width, v.height]), w = mk(c.width, c.height), x = w.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w.width, w.height); x.drawImage(c, 0, 0); o.push(w); } const more = doc.numPages - o.length; doc.destroy(); return { o, more: Math.max(0, more) }; }
  const is = f => /\.(pdf|ai)$/i.test(f.name) || f.type === 'application/pdf';
  return { read, pages, is, load, get base() { return BASE; } };
})();
