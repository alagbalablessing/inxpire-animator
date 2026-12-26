// Layer effects: blur, motion blur, soft edges, shadow, glow, outline and colour changes, on one layer or (as an effect layer) on everything under it.
const Fx = (() => {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const hasFilter = (() => { try { const x = mk(1, 1).getContext('2d'); x.filter = 'blur(2px)'; return x.filter === 'blur(2px)'; } catch (e) { return false; } })();
  const c1 = v => Math.min(1, Math.max(0, v)), pc = v => Math.round(v) + '%', px = v => v + ' px', dg = v => v + '°', sg = v => (v > 0 ? '+' : '') + v;
  // n: name, ic: icon, main: the amounts that fade in and out, f: [key, label, min, max, step, start value, how it reads, kind]
  const LIST = {
    blur: { g: 'blur', n: 'Gaussian blur', s: 'Soft all over', main: ['size'], f: [['size', 'Amount', 0, 120, 1, 14, px]], all: 1 },
    motion: { g: 'blur', n: 'Motion blur', s: 'A streak in one direction', main: ['size'], f: [['follow', 'Follow the movement', 0, 0, 0, false, null, 'check'], ['size', 'Amount', 0, 300, 1, 70, px], ['angle', 'Direction', -90, 90, 1, 0, dg]], all: 1 },
    zoom: { g: 'blur', n: 'Zoom blur', s: 'Rushes out from the middle', main: ['size'], f: [['size', 'Amount', 0, 100, 1, 26, pc]], all: 1 },
    edges: { g: 'blur', n: 'Soft edges', s: 'Fades the ends of a picture', main: [], f: [['l', 'Left', 0, 100, 1, 14, pc], ['r', 'Right', 0, 100, 1, 14, pc], ['t', 'Top', 0, 100, 1, 14, pc], ['b', 'Bottom', 0, 100, 1, 14, pc]], one: 1 },
    shadow: { g: 'depth', n: 'Drop shadow', s: 'Lifts it off the page', main: ['op'], f: [['c', 'Colour', 0, 0, 0, '#000000', null, 'color'], ['op', 'Strength', 0, 100, 1, 45, pc], ['size', 'Softness', 0, 200, 1, 40, px], ['dist', 'Distance', 0, 200, 1, 22, px], ['angle', 'Light from', -180, 180, 1, 90, dg]], one: 1 },
    glow: { g: 'light', n: 'Glow', s: 'Light around it', main: ['op'], f: [['c', 'Colour', 0, 0, 0, '#c8f135', null, 'color'], ['op', 'Strength', 0, 100, 1, 80, pc], ['size', 'Size', 1, 200, 1, 46, px]], one: 1 },
    bloom: { g: 'light', n: 'Bloom', s: 'Bright parts glow', main: ['op'], f: [['op', 'Strength', 0, 100, 1, 55, pc], ['size', 'Size', 2, 120, 1, 34, px]], all: 1 },
    outline: { g: 'depth', n: 'Outline', s: 'A line around the shape', main: [], f: [['c', 'Colour', 0, 0, 0, '#ffffff', null, 'color'], ['size', 'Width', 1, 60, 1, 10, px]], one: 1 },
    light: { g: 'light', n: 'Light and contrast', s: 'Brighter, darker, punchier', main: ['b', 'ct'], f: [['b', 'Brightness', -100, 100, 1, 12, sg], ['ct', 'Contrast', -100, 100, 1, 14, sg]], all: 1 },
    colour: { g: 'colour', n: 'Colour', s: 'Hue, strength and warmth', main: ['sat', 'hue', 'warm'], f: [['hue', 'Hue', -180, 180, 1, 0, dg], ['sat', 'Saturation', -100, 100, 1, 30, sg], ['warm', 'Warmth', -100, 100, 1, 0, sg]], all: 1 },
    bw: { g: 'colour', n: 'Black and white', s: 'Takes the colour out', main: ['op'], f: [['op', 'Amount', 0, 100, 1, 100, pc]], all: 1 },
    duo: { g: 'colour', n: 'Two colours', s: 'Darks and lights recoloured', main: ['op'], f: [['c', 'Dark parts', 0, 0, 0, '#12210a', null, 'color'], ['c2', 'Light parts', 0, 0, 0, '#c8f135', null, 'color'], ['op', 'Amount', 0, 100, 1, 100, pc]], all: 1 },
    over: { g: 'colour', n: 'Colour overlay', s: 'One flat colour on top', main: ['op'], f: [['c', 'Colour', 0, 0, 0, '#c8f135', null, 'color'], ['op', 'Amount', 0, 100, 1, 60, pc]], all: 1 },
    split: { g: 'texture', n: 'Colour split', s: 'Red and blue pulled apart', main: ['size'], f: [['size', 'Amount', 0, 80, 1, 12, px], ['angle', 'Direction', -90, 90, 1, 0, dg]], all: 1 },
    grain: { g: 'texture', n: 'Film grain', s: 'A fine moving texture', main: ['op'], f: [['op', 'Amount', 0, 100, 1, 32, pc], ['size', 'Size', 1, 6, 0.5, 1.5, v => v + '×']], all: 1 },
    pixel: { g: 'texture', n: 'Pixelate', s: 'Big square dots', main: ['size'], f: [['size', 'Size', 1, 120, 1, 22, px]], all: 1 },
  };
  const GROUPS = { light: 'Light', depth: 'Depth', blur: 'Blur', colour: 'Colour', texture: 'Texture and glitch' }, MORE = {};
  const WHEN = { always: 'All the time', in: 'Clears as it comes in', out: 'Builds as it leaves', pulse: 'Comes and goes' }, AREAS = { all: 'Everything', edges: 'The edges', centre: 'The middle', top: 'The top', bottom: 'The bottom', left: 'The left', right: 'The right' };
  const start = k => Object.assign({ k, on: true, when: 'always', dur: 1 }, Object.fromEntries(LIST[k].f.map(q => [q[0], q[5]])));
  const live = l => (l && l.efx || []).filter(e => e.on !== false && LIST[e.k]);
  const canvasFx = l => live(l).filter(e => e.k !== 'edges' || l.type !== 'image'); // soft edges on a picture are part of the picture

  /* ---- working canvases, kept and used again ---- */
  const pool = []; const take = (w, h) => { let i = pool.findIndex(c => !c.busy && c.width === w && c.height === h); if (i < 0) i = pool.findIndex(c => !c.busy); let c = i < 0 ? null : pool[i]; if (!c) { c = mk(w, h); pool.push(c); } if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } c.busy = true; const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; if (hasFilter) x.filter = 'none'; x.shadowColor = 'transparent'; x.clearRect(0, 0, w, h); return c; }, give = c => { c.busy = false; }, tidy = () => { for (let i = pool.length - 1; i >= (typeof Device === "undefined" ? 6 : Device.pool); i--) if (!pool[i].busy) pool.splice(i, 1); };
  const X = c => c.getContext('2d');
  // a and b averaged exactly, each moved by m(ctx, side)
  function pair(src, m) { const o = take(src.width, src.height), x = X(o); x.globalAlpha = 0.5; x.save(); m(x, -1); x.drawImage(src, 0, 0); x.restore(); x.globalAlpha = 0.5; x.globalCompositeOperation = 'lighter'; x.save(); m(x, 1); x.drawImage(src, 0, 0); x.restore(); return o; }
  const swap = (a, b) => { give(a); return b; };
  function streak(S, dx, dy) { const L = Math.hypot(dx, dy); if (L < 0.8) return S; for (let d = 4; L / d >= 0.4 && d < 4096; d *= 2) S = swap(S, pair(S, (x, s) => x.translate(dx / d * s, dy / d * s))); return S; }
  function rush(S, z, cx, cy) { const far = Math.hypot(Math.max(cx, S.width - cx), Math.max(cy, S.height - cy)); if (z * far < 0.8) return S; for (let d = 4; z * far / d >= 0.4 && d < 4096; d *= 2) S = swap(S, pair(S, (x, s) => { const k = 1 + z / d * s; x.translate(cx, cy); x.scale(k, k); x.translate(-cx, -cy); })); return S; }
  function soft(S, r) { // Gaussian, r: sigma in pixels
    if (r < 0.3) return S; const o = take(S.width, S.height), x = X(o); if (hasFilter) { x.filter = `blur(${r.toFixed(2)}px)`; x.drawImage(S, 0, 0); x.filter = 'none'; return swap(S, o); }
    const f = Math.max(1, r / 2.2), w = Math.max(2, Math.ceil(S.width / f)), h = Math.max(2, Math.ceil(S.height / f)); let q = take(w, h); X(q).imageSmoothingQuality = 'high'; X(q).drawImage(S, 0, 0, w, h); const v = r / f * 3.4; q = streak(streak(streak(streak(q, v, 0), 0, v), v * 0.7, v * 0.7), -v * 0.7, v * 0.7); x.imageSmoothingQuality = 'high'; x.drawImage(q, 0, 0, S.width, S.height); give(q); return swap(S, o);
  }
  function colours(S, css, fs) { const o = take(S.width, S.height), x = X(o); if (hasFilter) { x.filter = css; x.drawImage(S, 0, 0); x.filter = 'none'; } else { x.drawImage(S, 0, 0); const D = x.getImageData(0, 0, o.width, o.height); Tone.paint(D.data, Tone.table([fs])); x.putImageData(D, 0, 0); } return swap(S, o); }
  const hex = c => { const n = parseInt(String(c || '#000').slice(1), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }, rgba = (c, a) => { const q = hex(c); return `rgba(${q[0]},${q[1]},${q[2]},${a})`; };
  let noise = null; function grainTile() { if (noise) return noise; noise = mk(256, 256); const x = X(noise), D = x.createImageData(256, 256); let s = 7; for (let i = 0; i < D.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s & 255; s = (s * 16807) % 2147483647; const u = s & 255; D.data[i] = D.data[i + 1] = D.data[i + 2] = (v + u) >> 1 > 127 ? 255 : 0; D.data[i + 3] = Math.abs(((v + u) >> 1) - 127) * 2; } x.putImageData(D, 0, 0); return noise; }
  // the border pixels carried outwards, so a blur never drags the empty outside in
  function bleed(S, x0, y0, w, h) {
    const o = take(S.width, S.height), x = X(o), W = S.width, H = S.height, r = W - x0 - w, b = H - y0 - h; x.imageSmoothingEnabled = false; x.drawImage(S, x0, y0, w, h, x0, y0, w, h);
    if (y0 > 0) x.drawImage(S, x0, y0, w, 1, x0, 0, w, y0); if (b > 0) x.drawImage(S, x0, y0 + h - 1, w, 1, x0, y0 + h, w, b); if (x0 > 0) x.drawImage(o, x0, 0, 1, H, 0, 0, x0, H); if (r > 0) x.drawImage(o, x0 + w - 1, 0, 1, H, x0 + w, 0, r, H); x.imageSmoothingEnabled = true; return swap(S, o);
  }

  /* ---- how strong an effect is right now ---- */
  function force(e, t, span) { const d = Math.max(0.05, e.dur || 1), ease = u => u * u * (3 - 2 * u); if (e.when === 'in') return 1 - ease(c1((t - span[0]) / d)); if (e.when === 'out') return ease(c1((t - (span[1] - d)) / d)); if (e.when === 'pulse') return 0.5 - 0.5 * Math.cos((t - span[0]) / d * Math.PI * 2); return 1; }
  const at = (e, t, span) => { const v = force(e, t, span), o = { ...e }; for (const k of LIST[e.k].main) o[k] = e[k] * v; return o; };

  /* ---- one effect on a canvas ---- k: pixels per design unit; C: {cx, cy, t, move, local} */
  function run(S, e0, k, C) {
    const e = at(e0, C.t, C.span), W = S.width, H = S.height;
    switch (e.k) {
      case 'blur': return soft(S, e.size * k * 0.6);
      case 'motion': { let dx, dy; if (e.follow && C.move) { const q = e.size / 42; dx = C.move.x * q * k; dy = C.move.y * q * k; const z = C.move.z * q; const L = Math.hypot(dx, dy), max = 420 * k; if (L > max) { dx *= max / L; dy *= max / L; } if (Math.abs(z) > 0.004) S = rush(S, Math.min(0.5, Math.abs(z)), C.cx, C.cy); } else if (e.follow) return S; else { const a = e.angle * Math.PI / 180; dx = Math.cos(a) * e.size * k; dy = Math.sin(a) * e.size * k; } return streak(S, dx, dy); }
      case 'zoom': return rush(S, e.size / 100, C.cx, C.cy);
      case 'edges': { if (!C.local) return S; const x = X(S), b = C.box; x.save(); C.local(x); wash(x, b, e, 1.5 / k); x.restore(); x.setTransform(1, 0, 0, 1, 0, 0); return S; }
      case 'shadow': case 'glow': { const o = take(W, H), x = X(o), g = e.k === 'glow', a = (e.angle || 0) * Math.PI / 180, op = c1(e.op / 100); if (op <= 0) { give(o); return S; } x.shadowColor = rgba(e.c, op); x.shadowBlur = e.size * k * (g ? 1.1 : 1.2); x.shadowOffsetX = W * 2 - (g ? 0 : Math.cos(a) * e.dist * k); x.shadowOffsetY = g ? 0 : Math.sin(a) * e.dist * k; x.drawImage(S, -W * 2, 0); if (g) x.drawImage(S, -W * 2, 0); x.shadowColor = 'transparent'; x.drawImage(S, 0, 0); return swap(S, o); }
      case 'bloom': { let q = take(W, H), x = X(q); x.drawImage(S, 0, 0); q = colours(q, 'brightness(.62) contrast(2.6) saturate(1.3)', (a, b, c) => [a, b, c].map(v => c1((v * 0.62 - 0.5) * 2.6 + 0.5))); q = soft(q, e.size * k * 0.6); x = X(S); x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = c1(e.op / 100); x.drawImage(q, 0, 0); x.restore(); give(q); return S; }
      case 'outline': { const r = e.size * k; if (r < 0.3) return S; const m = take(W, H), y = X(m), o = take(W, H), x = X(o), n = Math.min(40, 14 + Math.round(r)); for (let i = 0; i < n; i++) { const a = i / n * 6.2832; y.drawImage(S, Math.cos(a) * r, Math.sin(a) * r); } y.globalCompositeOperation = 'source-in'; y.fillStyle = e.c; y.fillRect(0, 0, W, H); x.drawImage(m, 0, 0); x.drawImage(S, 0, 0); give(m); return swap(S, o); }
      case 'light': { const b = 1 + e.b / 100 * (e.b > 0 ? 0.8 : 0.85), con = 1 + e.ct / 100 * (e.ct > 0 ? 1.1 : 0.85); return b === 1 && con === 1 ? S : colours(S, `brightness(${b.toFixed(3)}) contrast(${con.toFixed(3)})`, (r, g, l) => [r, g, l].map(v => c1((v * b - 0.5) * con + 0.5))); }
      case 'colour': { const s = Math.max(0, 1 + e.sat / 100 * (e.sat > 0 ? 1.4 : 1)), h = e.hue; if (s !== 1 || h) S = colours(S, `hue-rotate(${h.toFixed(1)}deg) saturate(${s.toFixed(3)})`, (r, g, b) => { const q = Tone.hsl(r, g, b); return Tone.unhsl(((q[0] + h) % 360 + 360) % 360, c1(q[1] * s), q[2]); }); if (e.warm) { const o = take(W, H), y = X(o); y.fillStyle = e.warm > 0 ? '#ff9a2e' : '#2e8bff'; y.fillRect(0, 0, W, H); atop(S, o, 'soft-light', c1(Math.abs(e.warm) / 100)); give(o); } return S; }
      case 'bw': return e.op <= 0 ? S : colours(S, `grayscale(${c1(e.op / 100).toFixed(3)})`, (r, g, b) => { const v = 0.2126 * r + 0.7152 * g + 0.0722 * b, u = c1(e.op / 100); return [r + (v - r) * u, g + (v - g) * u, b + (v - b) * u]; });
      case 'duo': { if (e.op <= 0) return S; let q = take(W, H); X(q).drawImage(S, 0, 0); q = colours(q, 'grayscale(1)', (r, g, b) => { const v = 0.2126 * r + 0.7152 * g + 0.0722 * b; return [v, v, v]; }); const A = hex(e.c), B = hex(e.c2), solid = (col, m) => { const f = take(W, H); X(f).fillStyle = col; X(f).fillRect(0, 0, W, H); atop(q, f, m, 1); give(f); }; solid(`rgb(${B.map((v, i) => Math.max(0, v - A[i])).join(',')})`, 'multiply'); solid(e.c, 'lighter'); atop(S, q, 'source-over', c1(e.op / 100)); give(q); return S; }
      case 'over': { const x = X(S); x.save(); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = c1(e.op / 100); x.fillStyle = e.c; x.fillRect(0, 0, W, H); x.restore(); return S; }
      case 'split': { const a = e.angle * Math.PI / 180, dx = Math.cos(a) * e.size * k / 2, dy = Math.sin(a) * e.size * k / 2; if (Math.hypot(dx, dy) < 0.3) return S; const o = take(W, H), x = X(o); x.globalCompositeOperation = 'lighter'; for (const [c, s] of [['#ff0000', -1], ['#00ff00', 0], ['#0000ff', 1]]) { const q = take(W, H), y = X(q); y.drawImage(S, dx * s, dy * s); y.globalCompositeOperation = 'source-in'; y.fillStyle = c; y.fillRect(0, 0, W, H); y.globalCompositeOperation = 'multiply'; y.drawImage(S, dx * s, dy * s); y.globalCompositeOperation = 'destination-in'; y.drawImage(S, dx * s, dy * s); x.drawImage(q, 0, 0); give(q); } return swap(S, o); }
      case 'grain': { if (e.op <= 0) return S; const g = take(W, H), y = X(g), z = Math.max(0.35, e.size * k), f = Math.floor(C.t * 15); y.scale(z, z); y.translate(-((f * 97) % 256), -((f * 57) % 256)); y.fillStyle = y.createPattern(grainTile(), 'repeat'); y.fillRect(0, 0, W / z + 256, H / z + 256); y.setTransform(1, 0, 0, 1, 0, 0); atop(S, g, 'overlay', c1(e.op / 100)); give(g); return S; }
      case 'pixel': { const d = Math.max(1, e.size * k); if (d < 1.6) return S; const w = Math.max(1, Math.round(W / d)), h = Math.max(1, Math.round(H / d)); let q = S, cw = W, ch = H; const tmp = []; while (cw > w * 2) { const n = take(Math.max(w, cw >> 1), Math.max(h, ch >> 1)); X(n).drawImage(q, 0, 0, cw, ch, 0, 0, n.width, n.height); tmp.push(n); q = n; cw = n.width; ch = n.height; } const s = take(w, h); X(s).drawImage(q, 0, 0, cw, ch, 0, 0, w, h); const o = take(W, H), x = X(o); x.imageSmoothingEnabled = false; x.drawImage(s, 0, 0, W, H); x.imageSmoothingEnabled = true; tmp.forEach(give); give(s); return swap(S, o); }
    }
    return MORE[e.k] ? MORE[e.k](S, e, k, C) : S;
  }
  // f painted onto S only where S has pixels, with a blend mode
  function atop(S, f, mode, a) { const q = take(S.width, S.height), y = X(q); y.drawImage(S, 0, 0); y.globalCompositeOperation = mode; y.globalAlpha = a; y.drawImage(f, 0, 0); y.globalAlpha = 1; y.globalCompositeOperation = 'destination-in'; y.drawImage(S, 0, 0); const x = X(S); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'copy'; x.drawImage(q, 0, 0); x.restore(); give(q); }
  // fades the four sides of a box away, in the box's own space
  function wash(x, b, e, over = 1) {
    x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 1; const S = [['l', b.w], ['r', b.w], ['t', b.h], ['b', b.h]];
    for (const [k, n] of S) { const d = n * c1((e[k] || 0) / 100); if (d < 0.5) continue; const g = k === 'l' ? x.createLinearGradient(b.x, 0, b.x + d, 0) : k === 'r' ? x.createLinearGradient(b.x + b.w, 0, b.x + b.w - d, 0) : k === 't' ? x.createLinearGradient(0, b.y, 0, b.y + d) : x.createLinearGradient(0, b.y + b.h, 0, b.y + b.h - d); for (let i = 0; i <= 10; i++) { const u = i / 10; g.addColorStop(u, `rgba(0,0,0,${(1 - u * u * (3 - 2 * u)).toFixed(4)})`); } x.fillStyle = g; if (k === 'l') x.fillRect(b.x - over, b.y - over, d + over, b.h + over * 2); else if (k === 'r') x.fillRect(b.x + b.w - d, b.y - over, d + over, b.h + over * 2); else if (k === 't') x.fillRect(b.x - over, b.y - over, b.w + over * 2, d + over); else x.fillRect(b.x - over, b.y + b.h - d, b.w + over * 2, d + over); }
    x.globalCompositeOperation = 'source-over';
  }
  // the picture of a layer with its soft edges, made once and kept
  const kept = new WeakMap();
  function picture(l, img) { const e = live(l).find(q => q.k === 'edges'); if (!e || !(e.l || e.r || e.t || e.b)) return img; const key = [e.l, e.r, e.t, e.b].join(); let q = kept.get(img); if (q && q.key === key) return q.c; const c = q ? q.c : mk(img.width, img.height), x = X(c); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'copy'; x.drawImage(img, 0, 0); wash(x, { x: 0, y: 0, w: img.width, h: img.height }, e); kept.set(img, { key, c }); return c; }

  // more: how far an effect reaches past the layer. own: it never needs what lies outside the page
  const more = (e, h) => { const T = LIST[e.k]; return T.pad ? T.pad(e, h) : 0; };
  const reach = (L, k, C) => Math.min(1400, Math.ceil(L.reduce((s, e) => s + (e.k === 'blur' || e.k === 'bloom' ? e.size * 1.9 : e.k === 'motion' ? (e.follow ? 150 : e.size * 0.55) : e.k === 'zoom' ? e.size / 100 * 0.52 * (C && C.F ? Math.max(C.F.W, C.F.H) : 1000) : e.k === 'shadow' ? e.size * 1.2 + e.dist : e.k === 'glow' ? e.size * 1.2 : e.k === 'outline' ? e.size + 1 : e.k === 'split' ? e.size : LIST[e.k].own ? 0 : more(e, 400)), 0) * k) + 2);
  // a layer with its effects: paint(ctx, k) draws it plain; the result lands on ctx in the layer's blend mode
  function layer(ctx, l, paint, C) {
    const L = canvasFx(l), k = C.k, W = ctx.canvas.width, H = ctx.canvas.height, P = reach(L, k, C); let ox = -P, oy = -P, SW = W + P * 2, SH = H + P * 2, cut = false;
    const n = C.near && C.near(); // a settled layer: only the part of the page it sits on is worked on
    if (n) {
      const m = reach(L, k, C) + L.reduce((q, e) => q + (LIST[e.k].own ? more(e, n.h) : 0), 0) * k + 14 + Math.max(n.w, n.h) * k * 0.05, Q = 48;
      const x0 = Math.max(-P, Math.floor((n.x * k - m) / Q) * Q), y0 = Math.max(-P, Math.floor((n.y * k - m) / Q) * Q), x1 = Math.min(W + P, Math.ceil(((n.x + n.w) * k + m) / Q) * Q), y1 = Math.min(H + P, Math.ceil(((n.y + n.h) * k + m) / Q) * Q);
      if (x1 <= x0 || y1 <= y0) return n; if ((x1 - x0) * (y1 - y0) < SW * SH * 0.72) { ox = x0; oy = y0; SW = x1 - x0; SH = y1 - y0; cut = true; }
    }
    let S = take(SW, SH); const x = X(S); x.setTransform(k, 0, 0, k, -ox, -oy); const b = paint(x); x.setTransform(1, 0, 0, 1, 0, 0); if (hasFilter) x.filter = 'none'; x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    if (!cut && b && !C.turn && b.x <= 0.8 && b.y <= 0.8 && b.x + b.w >= C.F.W - 0.8 && b.y + b.h >= C.F.H - 0.8 && (b.x > -P / k || b.y > -P / k || b.x + b.w < C.F.W + P / k || b.y + b.h < C.F.H + P / k)) S = bleed(S, P, P, W, H);
    const r = b ? { x: b.x * k - ox, y: b.y * k - oy, w: b.w * k, h: b.h * k } : { x: -ox, y: -oy, w: W, h: H };
    const D = { t: C.t, span: C.span, move: C.move, cx: r.x + r.w / 2, cy: r.y + r.h / 2, r, img: C.img, box: C.box, local: C.local && (q => { q.setTransform(k, 0, 0, k, -ox, -oy); C.local(q); }) };
    for (const e of L) S = run(S, e, k, D);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; if (l.blend && l.blend !== 'normal') ctx.globalCompositeOperation = l.blend; ctx.drawImage(S, ox, oy); ctx.restore(); give(S); tidy(); return b;
  }
  // where an effect layer works, as a see-through picture
  function area(x, l, W, H, o) {
    const s = c1((l.soft ?? 60) / 100), n = c1((l.much ?? 45) / 100), a = l.area || 'all', put = (g, f) => { for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, `rgba(0,0,0,${(o * c1(f(i / 12))).toFixed(4)})`); return g; }, ss = (a0, b0, v) => { const u = c1((v - a0) / Math.max(0.0001, b0 - a0)); return u * u * (3 - 2 * u); };
    if (a === 'all') { x.fillStyle = `rgba(0,0,0,${o})`; x.fillRect(0, 0, W, H); return; }
    if (a === 'edges' || a === 'centre') { x.save(); x.translate(W / 2, H / 2); x.scale(W / 2, H / 2); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1.4143), e0 = 1.4143 * (1 - n) * (1 - s * 0.6), e1 = Math.max(e0 + 0.01, 1.4143 * (1 - n) + 1.4143 * n * s * 0.9); x.fillStyle = put(g, u => { const v = ss(e0, e1, u * 1.4143); return a === 'edges' ? v : 1 - v; }); x.fillRect(-1, -1, 2, 2); x.restore(); return; }
    const V = a === 'top' || a === 'bottom', back = a === 'bottom' || a === 'right', g = V ? x.createLinearGradient(0, back ? H : 0, 0, back ? 0 : H) : x.createLinearGradient(back ? W : 0, 0, back ? 0 : W, 0); x.fillStyle = put(g, u => 1 - ss(n * (1 - s), Math.max(n * (1 - s) + 0.01, n * (1 + s * 0.4)), u)); x.fillRect(0, 0, W, H);
  }
  // an effect layer: takes everything drawn so far, changes it and lays it back
  function under(ctx, l, C) {
    const L = live(l).filter(e => LIST[e.k].all), o = c1(C.o); if (!L.length || o <= 0.003) return; const k = C.k, W = ctx.canvas.width, H = ctx.canvas.height, P = Math.min(reach(L, k, C), Math.ceil(Math.max(W, H) * 0.25)); let S = take(W + P * 2, H + P * 2); X(S).drawImage(ctx.canvas, P, P); S = bleed(S, P, P, W, H);
    const D = { t: C.t, span: C.span, move: null, cx: P + W / 2, cy: P + H / 2, r: { x: P, y: P, w: W, h: H } }; for (const e of L) S = run(S, e, k, D);
    const M = take(W, H); area(X(M), l, W, H, o); const x = X(S); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(M, P, P);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-out'; ctx.drawImage(M, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(S, P, P, W, H, 0, 0, W, H); ctx.restore(); give(M); give(S); tidy();
  }
  // a small picture of an effect for the menu
  function sample(cv, k, pic) { const x = X(cv), w = cv.width, h = cv.height, F = { W: w, H: h }, e = { ...start(k), when: 'always' }, z = { blur: { size: 9 }, motion: { size: 60, angle: -18 }, zoom: { size: 60 }, edges: { l: 40, r: 40, t: 40, b: 40 }, shadow: { size: 22, dist: 13, op: 85 }, glow: { size: 40, op: 100 }, bloom: { size: 16, op: 90 }, outline: { size: 5 }, light: { b: 20, ct: 40 }, colour: { hue: 60, sat: 40 }, split: { size: 14 }, grain: { op: 75, size: 2 }, pixel: { size: 12 } }[k] || LIST[k].demo; Object.assign(e, z); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h);
    const l = { type: 'x', efx: [e], blend: 'normal' }, C = { k: 1, F, t: 0.4, span: [0, 9], turn: true, box: { x: -w * 0.36, y: -h * 0.36, w: w * 0.72, h: h * 0.72 }, local: q => q.translate(w / 2, h / 2) }; layer(x, l, q => { pic(q, w, h); return { x: w * 0.14, y: h * 0.14, w: w * 0.72, h: h * 0.72 }; }, C); }
  // a list of effects shown on a small picture of a layer: z is how many pixels one design unit takes up there
  function shot(cv, efx, pic, z, img) { const w = cv.width, h = cv.height, x = X(cv); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); const C = { k: z, F: { W: w / z, H: h / z }, t: 1.1, span: [0, 9], turn: true, img, box: { x: -w * 0.34 / z, y: -h * 0.34 / z, w: w * 0.68 / z, h: h * 0.68 / z }, local: q => q.translate(w / 2 / z, h / 2 / z) }; layer(x, { type: 'x', efx, blend: 'normal' }, q => { q.save(); q.scale(1 / z, 1 / z); const b = pic(q, w, h) || { x: w * 0.16, y: h * 0.16, w: w * 0.68, h: h * 0.68 }; q.restore(); return { x: b.x / z, y: b.y / z, w: b.w / z, h: b.h / z }; }, C); }
  const add = (k, T, f) => { LIST[k] = T; MORE[k] = f; };
  return { LIST, WHEN, AREAS, GROUPS, add, shot, kit: { mk, take, give, X, swap, soft, streak, colours, atop, hex, rgba, c1, run, hasFilter }, reach: l => reach(live(l), 1, null), start, live, canvasFx, layer, under, picture, sample, hasFilter };
})();
