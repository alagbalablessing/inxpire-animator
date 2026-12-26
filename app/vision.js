// Layer AI: a small CLIP image encoder (TinyCLIP ViT-8M/16, MIT) plus a head trained on flyer layers.
// It runs on this device with TensorFlow.js. Nothing is uploaded.
const Vision = (() => {
  const TF_URL = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js';
  let ready = null, tf = null, W = null, M = null, big = false, held = null, coming = null, weak = false, kept = null, idle = 0; // weak: no graphics chip, so only the small one // big: the 39M model, for computers only
  const SIZE = 224, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  const script = src => getJS(src, 'layer AI');
  // what was downloaded once stays on this device
  const shelf = async (url, get) => { let C = null; try { C = await caches.open('inxpire-ai'); const h = await C.match(url); if (h) return h; } catch (e) { C = null; } const a = await get(url); if (C && a.ok) { try { await C.put(url, a.clone()); } catch (e) { /* no room: it is simply fetched again next time */ } } return a; };
  async function bytes(base, onP, man, plus) {
    // weights ship as .bin, or as base64 text where a host only serves text files
    const file = plus ? 'layerai-plus' : 'layerai', from64 = u8 => { const b = atob(new TextDecoder().decode(u8).trim()), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
    const read = async (url, onP) => {
      const r = plus ? await shelf(url, fetch) : await fetch(url); if (!r.ok) throw new Error('missing');
      const total = +r.headers.get('content-length') || 0;
      if (!r.body || !total) return new Uint8Array(await r.arrayBuffer());
      const rd = r.body.getReader(), parts = []; let n = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onP && onP(Math.min(1, n / total)); }
      const u = new Uint8Array(n); let o = 0; for (const p of parts) { u.set(p, o); o += p.length; } return u;
    };
    const text = async () => { const n = man.parts || 1; if (n === 1) return from64(await read(`${base}${file}.b64.txt`, onP)); const P = []; for (let i = 0; i < n; i++) P.push(from64(await read(`${base}${file}.${i + 1}.b64.txt`, q => onP && onP((i + q) / n)))); const u = new Uint8Array(P.reduce((a, q) => a + q.length, 0)); let o = 0; for (const q of P) { u.set(q, o); o += q.length; } return u; };
    const first = window.INXPIRE_HOSTED ? () => read(`${base}${file}.bin`, onP) : text, second = window.INXPIRE_HOSTED ? text : () => read(`${base}${file}.bin`, onP);
    try { return await first(); } catch (e) { try { return await second(); } catch (e2) { throw new Error('the AI model file is missing'); } }
  }
  async function gather(base, onP, plus) { const man = await fetch(base + (plus ? 'layerai-plus.json' : 'layerai.json')).then(r => { if (!r.ok) throw new Error('the AI model file is missing'); return r.json(); }); return [man, await bytes(base, onP, man, plus)]; }
  // brings the bigger one quietly while the smaller one already works
  function fetchPlus(onP) { if (big && ready) return Promise.resolve(false); return coming || (coming = gather(new URL('models/', document.baseURI).href, onP, true).then(q => { held = q; return true; }).finally(() => { coming = null; })); }
  function load(onP, plus = big) {
    plus = !!plus; if (ready && plus === big) return ready; const was = { ready, W, M, big }; big = plus;
    ready = (async () => {
      const base = new URL('models/', document.baseURI).href;
      if (!window.tf) await script(TF_URL);
      tf = window.tf;
      try { await tf.setBackend('webgl'); } catch (e) { await tf.setBackend('cpu'); }
      await tf.ready(); weak = tf.getBackend() !== 'webgl'; if (weak && plus) throw new Error('this computer has no graphics chip for it'); try { tf.env().set('WEBGL_DELETE_TEXTURE_THRESHOLD', 2.5e8); } catch (e) { /* older browsers */ }
      const [man, u8] = plus && held ? held : await gather(base, onP, plus); held = null; kept = plus ? [man, u8] : null;
      const old = W; M = man; W = {}; if (old) for (const k in old) if (old[k] && old[k].dispose) old[k].dispose();
      const buf = u8.byteOffset % 4 ? u8.slice().buffer : u8.buffer, off = u8.byteOffset % 4 ? 0 : u8.byteOffset;
      for (const [k, [shape, o, q]] of Object.entries(man.t)) {
        const n = shape.reduce((a, b) => a * b, 1); let f;
        if (q) {
          const rows = shape[0], per = n / rows, sc = new Float32Array(buf, off + o, rows), d = new Int8Array(buf, off + o + rows * 4, n); f = new Float32Array(n);
          for (let r = 0; r < rows; r++) for (let i = r * per, e = i + per, s = sc[r]; i < e; i++) f[i] = d[i] * s;
        } else f = new Float32Array(buf, off + o, n).slice();
        // PyTorch stores a linear layer as [out, in]: turn it round for x·W
        if (k === 'conv1.weight') W[k] = tf.tidy(() => tf.tensor4d(f, shape).transpose([2, 3, 1, 0]));
        else if (shape.length === 2 && /weight$/.test(k)) W[k] = tf.tidy(() => tf.tensor2d(f, shape).transpose());
        else if (/^(head\.|gender)/.test(k) && shape.length <= 1) W[k] = { a: f };
        else W[k] = tf.tensor(f, shape);
        if (/^head\./.test(k) && shape.length === 2) W[k].dispose && (W[k] = tf.keep(W[k]));
      }
      return true;
    })().catch(e => { if (was.ready && W === was.W) { ready = was.ready; big = was.big; } else { ready = null; big = false; } throw e; }); // the smaller one keeps working if the bigger one can't come
    return ready;
  }

  const ln = (x, w, b) => { const { mean, variance } = tf.moments(x, -1, true); return x.sub(mean).div(variance.add(1e-5).sqrt()).mul(w).add(b); };
  const gelu = x => x.mul(tf.erf(x.mul(Math.SQRT1_2)).add(1).mul(0.5));
  const lin = (x, w, b) => { const [B, N, C] = x.shape; return tf.matMul(x.reshape([B * N, C]), w).add(b).reshape([B, N, w.shape[1]]); };
  const MEAN = [0.48145466, 0.4578275, 0.40821073], STD = [0.26862954, 0.26130258, 0.27577711];
  function encode(px, B) { // px: Uint8 RGB, B images
    return tf.tidy(() => {
      let x = tf.tensor4d(new Float32Array(px), [B, SIZE, SIZE, 3]).div(255).sub(tf.tensor1d(MEAN)).div(tf.tensor1d(STD));
      x = tf.conv2d(x, W['conv1.weight'], M.patch, 'valid'); const D = x.shape[3]; x = x.reshape([B, -1, D]);
      x = tf.concat([W['class_embedding'].reshape([1, 1, D]).tile([B, 1, 1]), x], 1).add(W['positional_embedding']);
      x = ln(x, W['ln_pre.weight'], W['ln_pre.bias']);
      for (let i = 0; i < M.blocks; i++) {
        const p = 'b' + i + '.', N = x.shape[1];
        let y = ln(x, W[p + 'ln_1.weight'], W[p + 'ln_1.bias']); y = lin(y, W[p + 'attn.in_proj_weight'], W[p + 'attn.in_proj_bias']);
        const C = y.shape[2] / 3, h = C / 64, [q, k, v] = tf.split(y, 3, 2).map(t => t.reshape([B, N, h, 64]).transpose([0, 2, 1, 3]));
        const a = tf.softmax(tf.matMul(q, k, false, true).div(8)); y = tf.matMul(a, v).transpose([0, 2, 1, 3]).reshape([B, N, C]);
        x = x.add(lin(y, W[p + 'attn.out_proj.weight'], W[p + 'attn.out_proj.bias']));
        y = ln(x, W[p + 'ln_2.weight'], W[p + 'ln_2.bias']);
        x = x.add(lin(gelu(lin(y, W[p + 'mlp.c_fc.weight'], W[p + 'mlp.c_fc.bias'])), W[p + 'mlp.c_proj.weight'], W[p + 'mlp.c_proj.bias']));
      }
      x = ln(x.slice([0, 0, 0], [B, 1, D]).reshape([B, D]), W['ln_post.weight'], W['ln_post.bias']);
      x = tf.matMul(x, W['proj']); return x.div(x.norm(2, 1, true));
    });
  }

  /* ---- what the model is shown: the layer cropped to its pixels, on a contrasting plate ---- */
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function bboxOf(img) {
    const k = Math.min(1, 320 / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k)), c = mk(w, h), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 20) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
    if (x1 < 0) return null;
    return { x: x0 / w, y: y0 / h, w: (x1 - x0 + 1) / w, h: (y1 - y0 + 1) / h };
  }
  function shrink(img, sx, sy, sw, sh, w, h) { // step down by halves so small details average like a proper resize
    let c = img, cw = sw, ch = sh, ox = sx, oy = sy;
    while (cw > w * 2.2 || ch > h * 2.2) { const nw = Math.max(w, Math.round(cw / 2)), nh = Math.max(h, Math.round(ch / 2)), n = mk(nw, nh), q = n.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, ox, oy, cw, ch, 0, 0, nw, nh); c = n; ox = oy = 0; cw = nw; ch = nh; if (nw === w && nh === h) break; }
    return [c, ox, oy, cw, ch];
  }
  function prep(img) {
    const bb = bboxOf(img) || { x: 0, y: 0, w: 1, h: 1 }, sx = bb.x * img.width, sy = bb.y * img.height, sw = Math.max(1, bb.w * img.width), sh = Math.max(1, bb.h * img.height);
    const n = 48, c = mk(n, n), x = c.getContext('2d', { willReadFrequently: true }); { const [s, a, b, w, h] = shrink(img, sx, sy, sw, sh, n, n); x.drawImage(s, a, b, w, h, 0, 0, n, n); }
    const d = x.getImageData(0, 0, n, n).data, P = new Float32Array(n * n), on = new Uint8Array(n * n), cols = new Set(); let solid = 0, soft = 0, La = 0, A = 0, sat = 0;
    for (let i = 0; i < n * n; i++) {
      const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], a = d[i * 4 + 3], L = r * 0.299 + g * 0.587 + b * 0.114; P[i] = L; La += L * a; A += a;
      if (a > 20 && a < 235) soft++;
      if (a > 128) { on[i] = 1; solid++; cols.add((r >> 5) << 6 | (g >> 5) << 3 | (b >> 5)); sat += Math.max(r, g, b) - Math.min(r, g, b); }
    }
    const lum = La / Math.max(1, A), off = lum > 128 ? -90 : 345; for (let i = 0; i < n * n; i++) if (!on[i]) P[i] = off;
    let eh = 0, ev = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (i && Math.abs(P[j * n + i] - P[j * n + i - 1]) > 48) eh++; if (j && Math.abs(P[j * n + i] - P[(j - 1) * n + i]) > 48) ev++; }
    const m = Math.max(sw, sh) * 1.08, k = SIZE / m, w = Math.max(1, Math.round(sw * k)), h = Math.max(1, Math.round(sh * k)), o = mk(SIZE, SIZE), q = o.getContext('2d', { willReadFrequently: true });
    q.fillStyle = lum > 178 ? 'rgb(32,32,34)' : 'rgb(242,242,242)'; q.fillRect(0, 0, SIZE, SIZE); q.imageSmoothingQuality = 'high';
    { const [s, a, b, cw, ch] = shrink(img, sx, sy, sw, sh, w, h); q.drawImage(s, a, b, cw, ch, (SIZE - w) >> 1, (SIZE - h) >> 1, w, h); }
    const px = q.getImageData(0, 0, SIZE, SIZE).data, rgb = new Uint8Array(SIZE * SIZE * 3); for (let i = 0, j = 0; i < px.length; i += 4) { rgb[j++] = px[i]; rgb[j++] = px[i + 1]; rgb[j++] = px[i + 2]; }
    return { rgb, bb, lum, solid: solid / (n * n), soft: soft / (n * n), cols: cols.size, f: [solid / (n * n), soft / (n * n), Math.log1p(cols.size), sat / Math.max(1, solid) / 255, Math.log1p(eh / n), Math.log1p(ev / n), lum / 255] };
  }
  const geo = g => [Math.log(Math.max(1e-5, g.w * g.h)), clamp(Math.log(g.ar), -3, 3), g.cx, g.cy, Math.abs(g.cx - 0.5), Math.abs(g.cy - 0.5), Math.min(g.w, 1.5), Math.min(g.h, 1.5), g.z];

  // items: [{img, g:{w,h,cx,cy,z,ar}}] with sizes as fractions of the canvas
  // the graphics memory goes back to the preview when nothing has been looked at for a while
  function rest() { if (!W) return; for (const k in W) if (W[k] && W[k].dispose) W[k].dispose(); W = null; ready = null; held = kept; }
  async function look(items, onP) {
    clearTimeout(idle);
    const out = [], B0 = 4;
    for (let s = 0; s < items.length; s += B0) {
      const part = items.slice(s, s + B0), P = part.map(q => q.pre || prep(q.img)), B = part.length, px = new Uint8Array(B * SIZE * SIZE * 3); P.forEach((p, i) => px.set(p.rgb, i * SIZE * SIZE * 3));
      const [E, L, Nm] = tf.tidy(() => {
        const e = encode(px, B), G = tf.tensor2d(part.map((q, i) => P[i].f.concat(geo(q.g)).map((v, j) => clamp((v - W['head.mu'].a[j]) / W['head.sd'].a[j], -4, 4))));
        const h = gelu(tf.matMul(tf.concat([e.mul(12), G], 1), W['head.a.weight']).add(tf.tensor1d(W['head.a.bias'].a)));
        return [e, tf.softmax(tf.matMul(h, W['head.b.weight']).add(tf.tensor1d(W['head.b.bias'].a))), tf.softmax(tf.matMul(e, W['names'], false, true).mul(M.scale))];
      });
      const [e, l, nm] = await Promise.all([E.array(), L.array(), Nm.array()]); E.dispose(); L.dispose(); Nm.dispose();
      for (let i = 0; i < B; i++) {
        const p = {}; M.classes.forEach((c, j) => { p[c] = l[i][j]; });
        const by = {}; nm[i].forEach((v, j) => { by[M.names[j]] = (by[M.names[j]] || 0) + v; }); const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 3);
        let g = W['gender.b'].a[0]; for (let j = 0; j < e[i].length; j++) g += e[i][j] * W['gender.w'].a[j];
        out.push({ p, top, woman: 1 / (1 + Math.exp(-g)), pre: P[i], e: e[i] });
      }
      onP && onP(Math.min(1, (s + B) / items.length)); await new Promise(r => setTimeout(r, 0));
    }
    idle = setTimeout(rest, 40000); return out;
  }
  return { load, fetchPlus, get weak() { return weak; }, get here() { return !!held || (big && !!ready); }, get plus() { return big; }, look, prep, bboxOf, get backend() { return tf && tf.getBackend(); } };
})();
