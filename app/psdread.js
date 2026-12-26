// Turns a parsed PSD into flat layers that look the way Photoshop shows them:
// layer and folder masks (with feather), clipping masks, fill opacity, layer styles, adjustment layers, folder blending and artboards.
// Soft endings (shadows, glows, fades) are kept to their very last pixel.
const PsdRead = (() => {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const BLEND = { multiply: 'multiply', screen: 'screen', overlay: 'overlay', 'soft light': 'soft-light', 'hard light': 'hard-light', lighten: 'lighten', darken: 'darken', 'color dodge': 'color-dodge', 'color burn': 'color-burn', difference: 'difference', exclusion: 'exclusion', luminosity: 'luminosity', color: 'color', hue: 'hue', saturation: 'saturation', 'linear dodge': 'lighter', 'linear burn': 'multiply', 'vivid light': 'hard-light', 'linear light': 'hard-light', 'pin light': 'hard-light', 'hard mix': 'hard-light', 'darker color': 'darken', 'lighter color': 'lighten' }, blendOf = m => BLEND[String(m || '').replace(/-/g, ' ')] || 'normal', gco = b => b === 'normal' ? 'source-over' : b;
  const op = L => L.opacity === undefined ? 1 : L.opacity;
  const boards = psd => (psd.children || []).filter(L => L.artboard && !L.hidden).map(L => ({ name: L.name || 'Artboard', r: L.artboard.rect, node: L })).filter(b => b.r && b.r.right > b.r.left);
  const rgb = (c, a = 1) => { const q = Tone.rgbOf(c); return `rgba(${Math.round(q[0])},${Math.round(q[1])},${Math.round(q[2])},${a})`; };
  const val = v => v == null ? 0 : typeof v === 'number' ? v : v.value || 0;
  const on = e => (Array.isArray(e) ? e : e ? [e] : []).filter(q => q && q.enabled !== false && q.present !== false);

  // a mask as a picture the size of the layer: white shows, black hides
  function maskPic(left, top, w, h, m) {
    const a = mk(w, h), x = a.getContext('2d', { willReadFrequently: true }), dc = m.defaultColor === undefined ? 255 : m.defaultColor, soft = (m.fromVectorData ? m.vectorMaskFeather : m.userMaskFeather) || 0;
    if (soft > 0.5 && canBlur) x.filter = `blur(${(soft / 2).toFixed(1)}px)`; // feathered in Photoshop's panel: kept as a number, not in the pixels
    x.fillStyle = `rgb(${dc},${dc},${dc})`; x.fillRect(-soft * 2, -soft * 2, w + soft * 4, h + soft * 4);
    if (m.canvas && m.canvas.width) { const ox = (m.positionRelativeToLayer ? left : 0) + m.left - left, oy = (m.positionRelativeToLayer ? top : 0) + m.top - top; if (!x.filter || x.filter === 'none') x.clearRect(ox, oy, m.canvas.width, m.canvas.height); x.drawImage(m.canvas, ox, oy); }
    return x.getImageData(0, 0, w, h).data;
  }
  const canBlur = (() => { const x = mk(1, 1).getContext('2d'); x.filter = 'blur(2px)'; return x.filter === 'blur(2px)'; })();
  function maskAt(left, top, w, h, m) { const M = maskPic(left, top, w, h, m), d = (m.fromVectorData ? m.vectorMaskDensity : m.userMaskDensity) ?? 1; return d >= 1 ? i => M[i * 4] : i => 255 - (255 - M[i * 4]) * d; }
  const hasMask = m => m && !m.disabled && (m.canvas || m.defaultColor === 0);
  function applyMask(cv, left, top, m) { // m: ag-psd mask, in document coordinates
    if (!hasMask(m)) return cv;
    const w = cv.width, h = cv.height, f = maskAt(left, top, w, h, m), o = mk(w, h), y = o.getContext('2d', { willReadFrequently: true }); y.drawImage(cv, 0, 0);
    const D = y.getImageData(0, 0, w, h), d = D.data; let any = false; for (let i = 3, j = 0; i < d.length; i += 4, j++) { const v = f(j); if (v < 255) { d[i] = d[i] * v / 255; any = true; } }
    if (!any) return cv; y.putImageData(D, 0, 0); return o;
  }
  // "Blend if" on the layer's own brightness: dark or light pixels taken out
  function blendIf(cv, L) {
    const q = L.blendingRanges && L.blendingRanges.compositeGrayBlendSource; if (!q || q.length < 4 || (q[0] === 0 && q[1] === 0 && q[2] === 255 && q[3] === 255)) return cv;
    const o = mk(cv.width, cv.height), x = o.getContext('2d', { willReadFrequently: true }); x.drawImage(cv, 0, 0); const D = x.getImageData(0, 0, o.width, o.height), d = D.data, [a, b, c, e] = q;
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; let k = l < a ? 0 : l < b ? (l - a) / (b - a) : 1; k *= l > e ? 0 : l > c ? (e - l) / (e - c || 1) : 1; if (k < 1) d[i + 3] *= k; } x.putImageData(D, 0, 0); return o;
  }
  // the exact pixels that hold anything at all, down to the faintest end of a shadow
  function tight(cv) {
    const w = cv.width, h = cv.height, d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data; let x0 = w, x1 = -1, y0 = -1, y1 = -1;
    for (let j = 0; j < h; j++) { const r = j * w * 4 + 3; let i = 0; while (i < w && !d[r + i * 4]) i++; if (i === w) continue; if (y0 < 0) y0 = j; y1 = j; if (i < x0) x0 = i; let e = w - 1; while (e > x1 && !d[r + e * 4]) e--; if (e > x1) x1 = e; }
    return x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1];
  }
  // colour overlay, gradient overlay, stroke and drop shadow; returns the finished picture and how much it grew
  function effects(cv, fx, fill) {
    if (!fx || fx.disabled) return fill < 1 ? { c: fade(cv, fill), pad: 0 } : { c: cv, pad: 0 };
    const w = cv.width, h = cv.height; let body = fill < 1 ? fade(cv, fill) : cv, drew = fill > 0;
    const lay = (o, mode) => { const r = mk(w, h), y = r.getContext('2d'); y.drawImage(body, 0, 0); y.globalCompositeOperation = gco(blendOf(mode)); y.drawImage(o, 0, 0); body = r; drew = true; };
    const over = (paint, mode) => { const o = mk(w, h), x = o.getContext('2d'); x.drawImage(cv, 0, 0); x.globalCompositeOperation = 'source-in'; paint(x); lay(o, mode); };
    const gradient = (x, e, g, W, H) => { // linear, reflected, radial, angle and diamond, with see-through ends
      const S = Tone.stops(g, e.reverse); if (!S.length) return 'rgba(0,0,0,0)'; const k = (e.scale > 0 ? (e.scale > 5 ? e.scale / 100 : e.scale) : 1), a = -(e.angle ?? 90) * Math.PI / 180, cx = W / 2 + ((e.offset && e.offset.x) || 0) / 100 * W, cy = H / 2 + ((e.offset && e.offset.y) || 0) / 100 * H, half = (Math.abs(W * Math.cos(a)) + Math.abs(H * Math.sin(a))) / 2 * k, dx = Math.cos(a) * half, dy = Math.sin(a) * half, put = (G, f) => { for (const q of S) f(q[0]).forEach(p => G.addColorStop(Math.min(1, Math.max(0, p)), `rgba(${Math.round(q[1])},${Math.round(q[2])},${Math.round(q[3])},${q[4].toFixed(4)})`)); return G; };
      if (e.type === 'radial' || e.type === 'diamond') return put(x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, half)), p => [p]); if (e.type === 'angle' && x.createConicGradient) return put(x.createConicGradient(a, cx, cy), p => [p]);
      if (e.type === 'reflected') return put(x.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy), p => [0.5 + p / 2, 0.5 - p / 2]); return put(x.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy), p => [p]);
    };
    for (const e of on(fx.gradientOverlay)) if (e.gradient && e.gradient.colorStops) over(x => { const b = tight(cv) || [0, 0, w, h]; x.globalAlpha = e.opacity ?? 1; x.translate(b[0], b[1]); x.fillStyle = gradient(x, e, e.gradient, b[2] - b[0], b[3] - b[1]); x.fillRect(-b[0], -b[1], w, h); }, e.blendMode);
    for (const e of on(fx.solidFill)) over(x => { x.fillStyle = rgb(e.color, e.opacity ?? 1); x.fillRect(0, 0, w, h); }, e.blendMode);
    const far = 20000, tint = e => e.color || (e.gradient && e.gradient.colorStops && e.gradient.colorStops[0] && e.gradient.colorStops[0].color) || { r: 255, g: 255, b: 190 }, offs = e => { const a = (e.angle ?? 120) * Math.PI / 180, D = val(e.distance); return [-Math.cos(a) * D, Math.sin(a) * D]; }, choke = e => { const c = val(e.choke); return Math.min(1, c > 1 ? c / 100 : c); };
    const inner = (e, dx, dy, middle) => { // shade that falls inwards from the edge
      const s = val(e.size), c = choke(e), p = Math.ceil(s * 2 + Math.abs(dx) + Math.abs(dy)) + 2, inv = mk(w + p * 2, h + p * 2), q = inv.getContext('2d'); if (middle) q.drawImage(cv, p, p); else { q.fillRect(0, 0, inv.width, inv.height); q.globalCompositeOperation = 'destination-out'; q.drawImage(cv, p, p); }
      over(x => { const o = mk(w, h), y = o.getContext('2d'); y.shadowColor = rgb(tint(e), e.opacity ?? 0.5); y.shadowBlur = s * (1 - c); y.shadowOffsetX = far + dx; y.shadowOffsetY = dy; y.drawImage(inv, -p - far, -p); if (c > 0.05) y.drawImage(inv, -p - far, -p); x.drawImage(o, 0, 0); }, 'normal'); };
    for (const e of on(fx.innerGlow)) if (val(e.size) > 0) inner(e, 0, 0, e.source === 'center');
    for (const e of on(fx.innerShadow)) if (val(e.size) + val(e.distance) > 0) { const o = offs(e); inner(e, o[0], o[1]); }
    const st = on(fx.stroke).filter(e => (e.color || e.gradient) && val(e.size) > 0), sh = on(fx.dropShadow).slice(0, 3), gl = on(fx.outerGlow).filter(e => val(e.size) > 0);
    if (!st.length && !sh.length && !gl.length) return drew ? { c: body, pad: 0 } : null;
    const pad = Math.ceil(Math.max(0, ...st.map(e => val(e.size)), ...sh.map(e => val(e.distance) + val(e.size) * 1.7), ...gl.map(e => val(e.size) * 1.7)) + 2);
    const o = mk(w + pad * 2, h + pad * 2), x = o.getContext('2d'), grown = r => { if (r < 0.5) return cv; const g = mk(w + pad * 2, h + pad * 2), q = g.getContext('2d'); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832; q.drawImage(cv, pad + Math.cos(a) * r, pad + Math.sin(a) * r); } q.drawImage(cv, pad, pad); return g; };
    const under = (e, dx, dy, dflt) => { // the soft shape only, drawn by throwing the picture off the canvas
      const c = choke(e), s = val(e.size), g = grown(s * c), own = fill < 0.999 && e.layerConceals !== false ? mk(o.width, o.height) : null, y = own ? own.getContext('2d') : x; y.save(); y.shadowColor = rgb(tint(e), e.opacity ?? dflt); y.shadowBlur = s * (1 - c); y.shadowOffsetX = far + dx; y.shadowOffsetY = dy; y.drawImage(g, (g === cv ? pad : 0) - far, g === cv ? pad : 0); y.restore();
      if (own) { y.globalCompositeOperation = 'destination-out'; y.drawImage(cv, pad, pad); x.drawImage(own, 0, 0); } drew = true; };
    for (const e of sh) { const q = offs(e); under(e, q[0], q[1], 0.5); }
    for (const e of gl) under(e, 0, 0, 0.75);
    x.drawImage(body, pad, pad);
    for (const e of st) { // grow (outside) or trim (inside) the outline
      const s = val(e.size), pos = e.position || 'outside', r = pos === 'center' ? s / 2 : s, t = mk(o.width, o.height), q = t.getContext('2d');
      if (pos !== 'inside') { for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; q.drawImage(cv, pad + Math.cos(a) * r, pad + Math.sin(a) * r); } }
      else q.drawImage(cv, pad, pad);
      q.globalCompositeOperation = 'source-in'; q.fillStyle = e.fillType === 'gradient' && e.gradient && e.gradient.colorStops ? gradient(q, { ...e.gradient, type: e.gradient.style || e.gradient.type }, e.gradient, t.width, t.height) : rgb(e.color, 1); q.fillRect(0, 0, t.width, t.height); q.globalCompositeOperation = 'destination-out';
      if (pos !== 'outside') { // cut the middle out
        const inn = mk(o.width, o.height), n = inn.getContext('2d'); n.drawImage(cv, pad, pad); n.globalCompositeOperation = 'destination-in'; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; n.drawImage(cv, pad + Math.cos(a) * r, pad + Math.sin(a) * r); }
        q.drawImage(inn, 0, 0);
      } else q.drawImage(cv, pad, pad);
      x.globalAlpha = e.opacity ?? 1; x.drawImage(t, 0, 0); x.globalAlpha = 1; drew = true;
    }
    return drew ? { c: o, pad } : null;
  }
  function fade(cv, a) { const o = mk(cv.width, cv.height), x = o.getContext('2d'); x.globalAlpha = a; x.drawImage(cv, 0, 0); return o; }

  // pictures are unpacked only when a design needs them, so a file with many artboards stays light
  const pic = L => L.canvas || (window.agPsd && L.rawData && window.agPsd.getLayerCanvas ? window.agPsd.getLayerCanvas(L) : null), maskOf = L => { const m = L.mask; return !m || m.disabled || m.canvas || !(window.agPsd && window.agPsd.getLayerMaskCanvas) ? m : { ...m, canvas: window.agPsd.getLayerMaskCanvas(L) }; };
  const whole = psd => psd.canvas || (window.agPsd && window.agPsd.getCompositeCanvas ? window.agPsd.getCompositeCanvas(psd) : null);
  // small pictures of every artboard, cut from the flat copy Photoshop keeps in the file
  function previews(psd, side = 200) {
    const B = boards(psd); if (!B.length || psd.width * psd.height > 2.2e8 || Math.max(psd.width, psd.height) > 16000) return []; let W = null; try { W = whole(psd); } catch (e) { W = null; } if (!W) return [];
    const out = B.map(b => { const w = b.r.right - b.r.left, h = b.r.bottom - b.r.top, k = side / Math.max(w, h), c = mk(w * k, h * k), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(W, b.r.left, b.r.top, w, h, 0, 0, c.width, c.height); return c; });
    if (W !== psd.canvas) { W.width = W.height = 1; } return out;
  }
  // a light, glow or shadow that Photoshop's canvas cuts off gets a soft end past the cut, so it never shows as a straight line when it moves
  function softEnds(r, R) {
    const w = r.canvas.width, h = r.canvas.height, reach = Math.round(Math.min(R.w, R.h) * 0.16), d = r.canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, side = { l: r.left <= 1 && r.left > -R.w * 0.02, t: r.top <= 1 && r.top > -R.h * 0.02, r: Math.abs(r.left + w - R.w) <= Math.max(1, R.w * 0.02), b: Math.abs(r.top + h - R.h) <= Math.max(1, R.h * 0.02) }, ext = { l: 0, t: 0, r: 0, b: 0 }; let any = false;
    const see = (n, f) => { let full = 0, some = 0; for (let i = 0; i < n; i++) { const a = d[f(i) * 4 + 3]; if (a > 2) some++; if (a > 235) full++; } return some > n * 0.02 && full < some * 0.35; };
    if (side.l && see(h, i => i * w)) ext.l = reach; if (side.r && see(h, i => i * w + w - 1)) ext.r = reach; if (side.t && see(w, i => i)) ext.t = reach; if (side.b && see(w, i => (h - 1) * w + i)) ext.b = reach;
    for (const k in ext) if (ext[k]) { ext[k] = Math.min(ext[k], k === 'l' || k === 'r' ? w : h); any = true; } if (!any) return;
    const W = w + ext.l + ext.r, H = h + ext.t + ext.b, c = mk(W, H), x = c.getContext('2d', { willReadFrequently: true }), L = ext.l, T = ext.t; x.drawImage(r.canvas, L, T); // mirrored outwards, then faded
    const flip = (sx, sy, ox, oy) => { x.save(); x.translate(ox, oy); x.scale(sx, sy); x.drawImage(r.canvas, 0, 0); x.restore(); };
    for (const [i, on1] of [[-1, ext.l], [0, 1], [1, ext.r]]) for (const [j, on2] of [[-1, ext.t], [0, 1], [1, ext.b]]) if ((i || j) && on1 && on2) flip(i ? -1 : 1, j ? -1 : 1, i < 0 ? L : i > 0 ? L + w * 2 : L, j < 0 ? T : j > 0 ? T + h * 2 : T);
    x.globalCompositeOperation = 'destination-out'; const wash = (x0, y0, x1, y1, a, b, cw, ch) => { const g = x.createLinearGradient(x0, y0, x1, y1); for (let q = 0; q <= 8; q++) { const u = q / 8; g.addColorStop(u, `rgba(0,0,0,${(1 - u * u * (3 - 2 * u)).toFixed(4)})`); } x.fillStyle = g; x.fillRect(a, b, cw, ch); };
    if (ext.l) wash(0, 0, L, 0, 0, 0, L, H); if (ext.r) wash(W, 0, L + w, 0, L + w, 0, ext.r, H); if (ext.t) wash(0, 0, 0, T, 0, 0, W, T); if (ext.b) wash(0, H, 0, T + h, 0, T + h, W, ext.b);
    r.canvas = c; r.left -= L; r.top -= T; r.soft = true;
  }
  function flatten(psd, bi = 0) {
    const B = boards(psd), bd = B[Math.min(bi, B.length - 1)], out = [], skip = { adj: 0 };
    const root = bd ? bd.node.children : psd.children, R = bd ? { x: bd.r.left, y: bd.r.top, w: bd.r.right - bd.r.left, h: bd.r.bottom - bd.r.top } : { x: 0, y: 0, w: psd.width, h: psd.height };
    const fillOf = L => L.fillOpacity === undefined ? 1 : L.fillOpacity;
    const tone = (r, S) => { // the colour changes that sit above a layer, in order
      let run = []; const flush = () => { if (run.length) { r.canvas = Tone.apply(r.canvas, run); run = []; } };
      for (const q of S) { if (!q.masks.length) { run.push(q.f); continue; } flush(); const M = q.masks.map(m => maskAt(r.left, r.top, r.canvas.width, r.canvas.height, m)); r.canvas = Tone.apply(r.canvas, [q.f], M.length === 1 ? M[0] : i => M.reduce((v, f) => v * f(i) / 255, 255)); } flush(); };
    const adjust = (L, masks) => { const f = Tone.step(L.adjustment, op(L) * fillOf(L), L.blendMode || 'normal'); if (f === null) { skip.adj++; return null; } return f ? { f, masks: (L.mask && !L.mask.disabled ? [maskOf(L)] : []).concat(masks).filter(hasMask) } : null; };
    const finish = r => { // layer styles, then the colours changed above it
      const e = effects(r.canvas, r.fx, r.fill); if (!e || r.opacity <= 0.003) return false; r.canvas = e.c; r.left -= e.pad; r.top -= e.pad; r.fill = 1; delete r.fx; if (r.tone) { tone(r, r.tone); delete r.tone; } return true; };
    const add = (e, h) => e && Object.fromEntries(['dropShadow', 'outerGlow', 'solidFill'].filter(k => on(e[k]).length && !on((h || {})[k]).length).map(k => [k, e[k]]));
    function walk(list, path, masks, alpha, into, from, fx) { // from: where the colour changes in this folder start to count
      let base = null, baseHidden = false;
      for (const L of list || []) {
        if (L.children) {
          base = null; baseHidden = !!L.hidden; if (L.hidden || L.artboard) continue; const way = L.blendMode || 'pass through', M = L.mask ? masks.concat(maskOf(L)) : masks, p = path.concat(L.name || ''), F = L.effects && !L.effects.disabled ? { ...fx, ...add(L.effects, fx) } : fx;
          if (way === 'pass through' || (way === 'normal' && !into.one)) { walk(L.children, p, M, alpha * op(L), into, way === 'normal' ? into.length : from, F); continue; }
          const own = []; own.one = true; walk(L.children, p, M, 1, own, 0, F); const all = own.filter(r => r.adj || finish(r)), K = all.filter(r => !r.adj); if (!K.length) continue; // a folder with its own blend mode is one picture
          const x0 = Math.max(-R.w * 0.5 + R.x, Math.min(...K.map(r => r.left))), y0 = Math.max(-R.h * 0.5 + R.y, Math.min(...K.map(r => r.top))), x1 = Math.min(R.x + R.w * 1.5, Math.max(...K.map(r => r.left + r.canvas.width))), y1 = Math.min(R.y + R.h * 1.5, Math.max(...K.map(r => r.top + r.canvas.height))); if (x1 - x0 < 2 || y1 - y0 < 2) continue;
          const c = mk(x1 - x0, y1 - y0), x = c.getContext('2d', { willReadFrequently: true }), pile = { canvas: c, left: x0, top: y0 }; let i = 0; for (const r of all) { if (r.adj) { pile.canvas = c; tone(pile, [r.adj]); x.globalAlpha = 1; x.globalCompositeOperation = 'copy'; x.drawImage(pile.canvas, 0, 0); continue; } x.globalAlpha = r.opacity; x.globalCompositeOperation = i++ ? gco(r.blend) : 'source-over'; x.drawImage(r.canvas, r.left - x0, r.top - y0); }
          into.push({ name: L.name || 'Folder', group: path.join(' / '), path: path.slice(), canvas: c, left: x0, top: y0, opacity: op(L) * alpha, blend: blendOf(way), text: null, vector: false, smart: true, fill: 1, clips: [] }); continue;
        }
        if (L.adjustment) {
          if (L.hidden || (L.clipping && baseHidden)) continue; const q = adjust(L, L.clipping ? [] : masks); if (!q) continue;
          if (L.clipping) { if (base) tone(base, [q]); } else if (into.one) into.push({ adj: q }); else { for (let i = from; i < into.length; i++) (into[i].tone = into[i].tone || []).push(q); } continue;
        }
        if (!L.clipping) { base = null; baseHidden = !!L.hidden; }
        if (L.hidden || (L.clipping && baseHidden)) continue;
        const own = pic(L); if (!own || own.width < 2 || own.height < 2) continue;
        let cv = blendIf(own, L); for (const m of (L.mask ? [maskOf(L)] : []).concat(masks)) cv = applyMask(cv, L.left, L.top, m);
        const fill = fillOf(L);
        if (L.clipping && base) { // clipped pictures belong to the layer they are clipped to: bake them in
          const e = L.effects && !L.effects.disabled ? effects(cv, L.effects, fill) : { c: cv, pad: 0 }; if (!e) continue; const w = base.canvas.width, h = base.canvas.height, t = mk(w, h), x = t.getContext('2d'); x.drawImage(e.c, L.left - e.pad - base.left, L.top - e.pad - base.top); x.globalCompositeOperation = 'destination-in'; x.drawImage(base.canvas, 0, 0);
          const n = mk(w, h), y = n.getContext('2d', { willReadFrequently: true }); y.drawImage(base.canvas, 0, 0); y.globalAlpha = op(L) * (L.effects && !L.effects.disabled ? 1 : fill); y.globalCompositeOperation = gco(blendOf(L.blendMode)); y.drawImage(t, 0, 0);
          y.globalAlpha = 1; y.globalCompositeOperation = 'destination-in'; y.drawImage(base.canvas, 0, 0); base.canvas = n; base.clips.push(L.name || ''); continue;
        }
        const r = { name: L.name || 'Layer', group: path.join(' / '), path: path.slice(), canvas: cv, left: L.left, top: L.top, opacity: op(L) * alpha, blend: blendOf(L.blendMode), text: L.text || null, vector: !!(L.vectorFill || L.vectorMask || L.vectorStroke), smart: !!L.placedLayer, fx: fx && Object.keys(fx).length ? { ...(L.effects && !L.effects.disabled ? L.effects : {}), ...add(fx, L.effects) } : L.effects, fill, clips: [] };
        into.push(r); base = r;
      }
    }
    walk(root, [], [], 1, out, 0, null);
    const done = [];
    for (const r of out) {
      if (!finish(r)) continue; // invisible in Photoshop too
      r.left -= R.x; r.top -= R.y;
      const bb = tight(r.canvas); if (!bb) continue; let [x0, y0, x1, y1] = bb; const W = r.canvas.width, H = r.canvas.height;
      // keep what shows on the canvas, plus half a canvas around it so moves never reveal a cut edge
      const mx = R.w * 0.5, my = R.h * 0.5; x0 = Math.max(x0, Math.floor(-mx - r.left)); y0 = Math.max(y0, Math.floor(-my - r.top)); x1 = Math.min(x1, Math.ceil(R.w + mx - r.left)); y1 = Math.min(y1, Math.ceil(R.h + my - r.top));
      if (x1 - x0 < 2 || y1 - y0 < 2 || r.left + x1 < 1 || r.top + y1 < 1 || r.left + x0 > R.w - 1 || r.top + y0 > R.h - 1) continue;
      if (x0 > 0 || y0 > 0 || x1 < W || y1 < H) { const c = mk(x1 - x0, y1 - y0); c.getContext('2d', { willReadFrequently: true }).drawImage(r.canvas, -x0, -y0); r.canvas = c; r.left += x0; r.top += y0; }
      softEnds(r, R); done.push(r);
    }
    return { W: R.w, H: R.h, layers: done, skip };
  }
  return { boards, flatten, previews, whole };
})();
