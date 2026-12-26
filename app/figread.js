// Opens designs from Figma as layers: the file the "Animate with InXpire" plugin saves, or any SVG.
const FigRead = (() => {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }, X = c => c.getContext('2d', { willReadFrequently: true });
  const MAGIC = 'INXFIG01', rest = () => new Promise(r => setTimeout(r, 0));

  /* ---- the plugin's file: a list of layers, then their pictures one after another ---- */
  async function plugin(file) {
    const at = new DataView(await file.slice(0, 12).arrayBuffer()).getUint32(8, true), head = JSON.parse(await file.slice(12, 12 + at).text()); let p = 12 + at; const pics = head.pics.map(n => { const b = file.slice(p, p + n, 'image/png'); p += n; return b; });
    if (p > file.size + 1) throw new Error('the file is not complete. Save it from Figma again');
    const s = head.scale || 1, B = head.boards.filter(b => b.w > 1 && b.h > 1); if (!B.length) throw new Error('there is no frame in it');
    const draw = async i => { const im = await createImageBitmap(pics[i]), c = mk(im.width, im.height); X(c).drawImage(im, 0, 0); im.close && im.close(); c.png = pics[i]; return c; }; // its own file is kept, so saving it takes no time
    async function open(b, dx) { // one frame: only its pictures are unpacked
      const k = b.k || s, go = async L => { const o = []; for (const n of L) { if (n.kids) { o.push({ name: n.n, children: await go(n.kids), opacity: n.o, blendMode: n.b || 'pass through', hidden: false }); continue; } if (n.i === undefined || !pics[n.i]) continue; const c = await draw(n.i); await rest(); o.push({ name: n.n, canvas: c, left: Math.round(n.x * k) + dx, top: Math.round(n.y * k), opacity: n.o, blendMode: n.b || 'normal', vectorFill: n.v ? {} : undefined, text: n.t ? { text: n.t, style: { fontSize: (n.z || 24) * k }, transform: [1, 0, 0, 1, 0, 0] } : null }); } return o; };
      return go(b.layers);
    }
    if (B.length === 1) { const b = B[0], k = b.k || s; return { fig: true, width: Math.round(b.w * k), height: Math.round(b.h * k), children: await open(b, 0), note: head.note || '' }; }
    let x = 0; const P = B.map(b => { const k = b.k || s, w = Math.round(b.w * k), h = Math.round(b.h * k), q = { name: b.name || 'Frame', children: [], artboard: { rect: { left: x, top: 0, right: x + w, bottom: h } }, x, b }; x += w + 40; return q; });
    const psd = { fig: true, width: x - 40, height: Math.max(...P.map(q => q.artboard.rect.bottom)), children: P, note: head.note || '' }; let have = -1;
    psd.fill = async i => { if (have === i || !P[i]) return; P.forEach((q, j) => { if (j !== i) q.children = []; }); P[i].children = await open(P[i].b, P[i].x); have = i; };
    psd.thumbs = async (side = 200) => { const o = []; for (const b of B) { const c = mk(1, 1); if (b.pic === undefined || !pics[b.pic]) { o.push(null); continue; } const im = await createImageBitmap(pics[b.pic]), z = Math.min(1, side / Math.max(im.width, im.height)); c.width = Math.round(im.width * z); c.height = Math.round(im.height * z); const y = X(c); y.imageSmoothingQuality = 'high'; y.drawImage(im, 0, 0, c.width, c.height); im.close && im.close(); o.push(c); await rest(); } return o; };
    return psd;
  }

  /* ---- SVG: each named shape, picture or line of words is drawn on its own, inside the groups it sits in ---- */
  const SKIP = /^(defs|style|title|desc|metadata|lineargradient|radialgradient|clippath|mask|filter|symbol|pattern|script|marker|sodipodi:namedview)$/i, NS = 'http://www.w3.org/2000/svg';
  const tag = n => n.nodeName.toLowerCase(), hid = n => n.getAttribute('display') === 'none' || n.getAttribute('visibility') === 'hidden' || /display\s*:\s*none/.test(n.getAttribute('style') || ''), kidsOf = n => [...n.children].filter(c => !SKIP.test(tag(c)) && !hid(c));
  const nameOf = n => { const v = (n.getAttribute('inkscape:label') || n.getAttribute('data-name') || n.getAttribute('id') || '').replace(/_x([0-9A-F]{2,4})_/gi, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/&#10;|\s+/g, ' ').replace(/_(\d+)$/, '').trim(); return /^(path|rect|g|svg|image|layer|tspan|text|ellipse|circle|polygon|clip|paint)?[-_ ]?\d*(-\d+)*$/i.test(v) ? '' : v; };
  const isPic = n => tag(n) === 'image' || /url\(#pattern/i.test(n.getAttribute('fill') || ''), WORDS = /\p{L}{2,}.*\s.*\p{L}|[%₦$€£#@!?]|\d[\d,.]*\d/u;
  // Figma turns words into shapes but keeps them as the shape's name
  const says = n => { if (tag(n) !== 'path') return ''; const v = nameOf(n), d = n.getAttribute('d') || ''; return v && (WORDS.test(v) || (/^\p{L}[\p{L}\d '’&.,-]{1,40}$/u.test(v) && !/[-_]|^(vector|ellipse|rectangle|union|subtract|intersect|exclude|star|polygon|line|arrow|icon|shape|logo|mask|glow|shadow|background|bg)\b/i.test(v) && (d.match(/M/g) || []).length >= Math.min(3, v.length))) ? v : ''; };
  async function svg(file) {
    const doc = new DOMParser().parseFromString(await file.text(), 'image/svg+xml'), s = doc.documentElement; if (tag(s) !== 'svg' || doc.querySelector('parsererror')) throw new Error('the SVG is damaged. Export it again');
    const vb = (s.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number); let w = parseFloat(s.getAttribute('width')), h = parseFloat(s.getAttribute('height')); if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) { w = vb[2]; h = vb[3]; } else { w = w || 300; h = h || 150; s.setAttribute('viewBox', `0 0 ${w} ${h}`); }
    const k = Math.min(4, (window.Device && Device.lite ? 1440 : 2160) / Math.max(w, h) * (h > w ? h / w : 1), 3400 / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k); s.setAttribute('width', W); s.setAttribute('height', H); s.setAttribute('xmlns', NS); s.style.overflow = 'hidden';
    // a real copy on the page is needed to know where each part sits
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-99999px;top:0;opacity:0;pointer-events:none;contain:strict;width:10px;height:10px;overflow:hidden'; box.setAttribute('aria-hidden', 'true'); const live = document.importNode(s, true); live.querySelectorAll('script,foreignObject').forEach(n => n.remove()); live.querySelectorAll('*').forEach(n => { for (const a of [...n.attributes]) if (/^on/i.test(a.name) || (/href$/i.test(a.name) && !/^(#|data:image\/)/i.test(a.value.trim()))) n.removeAttribute(a.name); }); box.append(live); document.body.append(box);
    try {
      const parts = [], kids = []; let words = 0; const big = n => { try { const b = n.getBoundingClientRect(); return b.width * b.height / (W * H); } catch (e) { return 0; } };
      const mix = n => { const D = [...n.querySelectorAll('*')].filter(q => !SKIP.test(tag(q)) && !q.closest('defs,clipPath,mask,pattern')); return { pics: D.filter(isPic).length, text: D.filter(q => tag(q) === 'text' || says(q)).length, named: D.filter(q => nameOf(q)).length, wide: D.some(q => tag(q) !== 'g' && big(q) > 0.5) }; };
      const whole = (n, deep) => { // a group that is really one thing: an icon, a logo, a button, a masked picture
        if (n.getAttribute('filter') || n.getAttribute('mask') || /mix-blend-mode|filter\s*:|mask\s*:/.test(n.getAttribute('style') || '')) return true; const K = kidsOf(n), a = big(n), m = mix(n); if (K.length > 40 || deep > 6) return true;
        if (K.length === 1) return tag(K[0]) !== 'g'; if (a > 0.6) return false; if (n.getAttribute('clip-path') && !m.text && K.length < 3) return true; if (a < 0.035) return true; if (!m.pics && !m.text && m.named < 2) return true; if (a < 0.09 && K.length <= 3 && m.text < 2) return true; return K.every(q => tag(q) !== 'g' && !nameOf(q)); };
      const walk = (n, path, deep) => { for (const c of kidsOf(n)) { if (parts.length > 90) return; if (tag(c) === 'g' || tag(c) === 'svg' || tag(c) === 'a') { if (!kidsOf(c).length) continue; if (!whole(c, deep)) { walk(c, nameOf(c) ? path.concat(nameOf(c)) : path, deep + 1); continue; } } parts.push({ n: c, path }); } };
      walk(live, [], 0); if (parts.length > 90) { parts.length = 0; for (const c of kidsOf(live)) parts.push({ n: c, path: [] }); }
      // each part is drawn from its own small SVG: the groups around it, itself, and only the colours, pictures and masks it uses
      const styles = [...live.querySelectorAll('style')], origin = live.getBoundingClientRect(), ser = new XMLSerializer(), byId = new Map([...live.querySelectorAll('[id]')].map(n => [n.id, n]));
      const refs = (n, set) => { for (const q of [n, ...n.querySelectorAll('*')]) for (const a of q.attributes) for (const m of a.value.length < 4000 ? a.value.matchAll(/url\(["']?#([^"')]+)["']?\)|^#(.+)$/g) : []) { const id = m[1] || m[2]; if (/^url/.test(m[0]) || /href$/i.test(a.name)) if (!set.has(id) && byId.has(id)) { set.add(id); refs(byId.get(id), set); } } return set; };
      const shot = async (root, w, h) => { const url = URL.createObjectURL(new Blob([ser.serializeToString(root)], { type: 'image/svg+xml' })); try { const i = new Image(); i.decoding = 'async'; i.src = url; await i.decode(); const c = mk(w, h); X(c).drawImage(i, 0, 0, w, h); return c; } finally { URL.revokeObjectURL(url); } };
      const flat = await shot(live, W, H), V = vb.length === 4 && vb[2] > 0 ? vb : [0, 0, w, h];
      const lone = (n, x, y, cw, ch) => { let at = n.cloneNode(true); const css = at.style.mixBlendMode; if (css) at.style.mixBlendMode = ''; const need = refs(n, new Set()); for (let q = n.parentElement; q && q !== live; q = q.parentElement) { const g = q.cloneNode(false); refs(g, need); g.append(at); at = g; } const r = live.cloneNode(false), d = document.createElementNS(NS, 'defs'); for (const t of styles) d.append(t.cloneNode(true)); for (const id of need) { const q = byId.get(id); if (![...need].some(o => o !== id && byId.get(o).contains(q))) d.append(q.cloneNode(true)); } r.append(d, at); r.setAttribute('viewBox', [V[0] + x / k, V[1] + y / k, cw / k, ch / k].join(' ')); r.setAttribute('width', cw); r.setAttribute('height', ch); return r; };
      for (const { n, path } of parts) {
        let f = false; for (let q = n; q && q !== live; q = q.parentElement) if (q.getAttribute('filter') || /filter\s*:/.test(q.getAttribute('style') || '')) f = true; if (n.querySelector('[filter]')) f = true;
        const b = n.getBoundingClientRect(), pad = f ? Math.round(Math.max(W, H) * 0.14) : 16 + Math.ceil(parseFloat(getComputedStyle(n).strokeWidth || 0) * k * 2 || 0), L = Math.floor(Math.max(-W / 2, b.left - origin.left - pad)), T0 = Math.floor(Math.max(-H / 2, b.top - origin.top - pad)), R = Math.ceil(Math.min(W * 1.5, b.right - origin.left + pad)), B = Math.ceil(Math.min(H * 1.5, b.bottom - origin.top + pad)), cw = R - L, ch = B - T0; if (cw < 2 || ch < 2) continue;
        const css = n.style.mixBlendMode || '', c = await shot(lone(n, L, T0, cw, ch), cw, ch), d = X(c).getImageData(0, 0, cw, ch).data; let x0 = cw, y0 = ch, x1 = -1, y1 = -1; for (let y = 0, i = 3; y < ch; y++) for (let x = 0; x < cw; x++, i += 4) if (d[i] > 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) continue; const cut = mk(x1 - x0 + 1, y1 - y0 + 1); X(cut).drawImage(c, -x0, -y0); c.width = c.height = 1;
        const T = tag(n) === 'text' || (tag(n) === 'g' && n.querySelector('text') && kidsOf(n).every(q => /^(text|g)$/.test(tag(q)))) ? n : null, nm = nameOf(n), said = T ? T.textContent.replace(/\s+/g, ' ').trim() : says(n); if (said) words++; const fs = T ? parseFloat(getComputedStyle(tag(n) === 'text' ? n : n.querySelector('text')).fontSize) * k : (y1 - y0) * 0.8;
        kids.push({ name: nm || (said ? said.slice(0, 40) : isPic(n) || [...n.querySelectorAll('*')].some(isPic) ? 'Picture' : cut.width > W * 0.95 && cut.height > H * 0.95 ? 'Background' : 'Shape'), path, canvas: cut, left: L + x0, top: T0 + y0, opacity: 1, blendMode: css ? css.replace(/-/g, ' ') : 'normal', vectorFill: isPic(n) ? undefined : {}, text: said ? { text: said, style: { fontSize: fs }, transform: [1, 0, 0, 1, 0, 0] } : null }); await rest();
      }
      // the groups they came from become folders again, so the reader and the plan can use the names
      const root = []; for (const q of kids) { let at = root; for (const g of q.path) { const l = at[at.length - 1]; if (l && l.children && l.name === g) at = l.children; else { const f = { name: g, children: [], opacity: 1, blendMode: 'pass through' }; at.push(f); at = f.children; } } delete q.path; at.push(q); }
      return { svg: true, width: W, height: H, children: root, canvas: flat, note: kids.length < 2 ? 'This SVG is one single shape, so there are no separate layers in it.' : words || live.querySelector('text') ? '' : 'In Figma, tick "Include id attribute" when you export the SVG, so your layer names come along.' };
    } finally { box.remove(); }
  }
  const kind = async file => { const b = new Uint8Array(await file.slice(0, 4096).arrayBuffer()), t = new TextDecoder().decode(b); return t.startsWith(MAGIC) ? 'fig' : /<svg[\s>]/i.test(t) || (/^\s*(\uFEFF)?<\?xml/.test(t) && /\.svg$/i.test(file.name)) ? 'svg' : ''; };
  // every frame as one flat picture, for the Showcase page
  async function pages(file, max = 20) {
    const at = new DataView(await file.slice(0, 12).arrayBuffer()).getUint32(8, true), head = JSON.parse(await file.slice(12, 12 + at).text()), P = []; let p = 12 + at; for (const n of head.pics) { P.push(file.slice(p, p + n, 'image/png')); p += n; }
    const o = []; for (const b of head.boards.slice(0, max)) { if (b.pic === undefined || !P[b.pic]) continue; const im = await createImageBitmap(P[b.pic]), c = mk(im.width, im.height), x = X(c); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0); im.close && im.close(); o.push(c); await rest(); } return { o, more: Math.max(0, head.boards.length - max) };
  }
  return { kind, pages, read: async file => (await kind(file)) === 'fig' ? plugin(file) : svg(file), is: f => /\.(inxfig|svg)$/i.test(f.name), MAGIC };
})();
