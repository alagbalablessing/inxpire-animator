// Colour changes as small lookup tables: Photoshop's adjustment layers when a design is opened, and the colour effects of the app.
const Tone = (() => {
  const c1 = v => v < 0 ? 0 : v > 1 ? 1 : v, mix = (a, b, u) => a + (b - a) * u, lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
  // any Photoshop colour as 0..255 red, green, blue
  function rgbOf(c) {
    if (!c) return [0, 0, 0]; if ('fr' in c) return [c.fr * 255, c.fg * 255, c.fb * 255]; if ('r' in c) return [c.r, c.g, c.b];
    if ('h' in c) { const s = c.s > 1 ? c.s / 100 : c.s, v = c.b > 1 ? c.b / 100 : c.b, h = (c.h > 1 ? c.h : c.h * 360) / 60, f = n => { const k = (n + h) % 6; return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255; }; return [f(5), f(3), f(1)]; }
    if ('c' in c) { const q = [c.c, c.m, c.y, c.k].map(v => c1(v > 1 ? v / 100 : v)); return [0, 1, 2].map(i => 255 * (1 - q[i]) * (1 - q[3])); }
    if ('l' in c) { const y = ((c.l > 1 ? c.l : c.l * 100) + 16) / 116, x = y + c.a / 500, z = y - c.b / 200, f = v => v > 0.2069 ? v ** 3 : (v - 16 / 116) / 7.787, X = 0.9505 * f(x), Y = f(y), Z = 1.089 * f(z), g = v => 255 * c1(v > 0.0031308 ? 1.055 * v ** (1 / 2.4) - 0.055 : 12.92 * v); return [g(3.2406 * X - 1.5372 * Y - 0.4986 * Z), g(-0.9689 * X + 1.8758 * Y + 0.0415 * Z), g(0.0557 * X - 0.204 * Y + 1.057 * Z)]; }
    if ('k' in c) { const v = 255 * (1 - c1(c.k > 1 ? c.k / 100 : c.k)); return [v, v, v]; } return [0, 0, 0];
  }
  function hsl(r, g, b) { const a = Math.max(r, g, b), i = Math.min(r, g, b), l = (a + i) / 2, d = a - i; if (d < 1e-6) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1) || 1e-6); let h = a === r ? ((g - b) / d) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; return [h < 0 ? h + 360 : h, Math.min(1, s), l]; }
  function unhsl(h, s, l) { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; }
  // a smooth line through the points of a curve, as 256 steps
  function spline(P) {
    const p = (P || []).map(q => [q.input / 255, q.output / 255]).sort((a, b) => a[0] - b[0]), n = p.length, t = new Float32Array(256); if (n < 2) { for (let i = 0; i < 256; i++) t[i] = i / 255; return t; }
    const y2 = new Float64Array(n), u = new Float64Array(n); for (let i = 1; i < n - 1; i++) { const s = (p[i][0] - p[i - 1][0]) / (p[i + 1][0] - p[i - 1][0] || 1e-6), q = s * y2[i - 1] + 2; y2[i] = (s - 1) / q; u[i] = (6 * ((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0] || 1e-6) - (p[i][1] - p[i - 1][1]) / (p[i][0] - p[i - 1][0] || 1e-6)) / (p[i + 1][0] - p[i - 1][0] || 1e-6) - s * u[i - 1]) / q; }
    for (let i = n - 2; i >= 0; i--) y2[i] = y2[i] * y2[i + 1] + u[i];
    let k = 0; for (let i = 0; i < 256; i++) { const x = i / 255; if (x <= p[0][0]) { t[i] = p[0][1]; continue; } if (x >= p[n - 1][0]) { t[i] = p[n - 1][1]; continue; } while (k < n - 2 && x > p[k + 1][0]) k++; const h = p[k + 1][0] - p[k][0] || 1e-6, a = (p[k + 1][0] - x) / h, b = 1 - a; t[i] = c1(a * p[k][1] + b * p[k + 1][1] + ((a ** 3 - a) * y2[k] + (b ** 3 - b) * y2[k + 1]) * h * h / 6); }
    return t;
  }
  const at = (t, v) => { const x = c1(v) * 255, i = x | 0; return i >= 255 ? t[255] : t[i] + (t[i + 1] - t[i]) * (x - i); };
  // colour and see-through stops of a Photoshop gradient, joined: [[place, r, g, b, alpha], ...]
  function stops(g, rev) {
    const n = v => c1(v > 1 ? v / 4096 : v), half = S => { const o = []; S.forEach((s, i) => { o.push(s); const q = S[i + 1]; if (q && s[2] !== undefined && Math.abs(s[2] - 0.5) > 0.02) o.push([s[0] + (q[0] - s[0]) * s[2], s[1].map((v, j) => (v + q[1][j]) / 2)]); }); return o; }, mid = v => v === undefined ? 0.5 : v > 1 ? v / 100 : v;
    const C = half((g.colorStops || []).map(s => [n(s.location), rgbOf(s.color), mid(s.midpoint)]).sort((a, b) => a[0] - b[0])), A = half((g.opacityStops || []).map(s => [n(s.location), [s.opacity > 1 ? s.opacity / 100 : s.opacity ?? 1], mid(s.midpoint)]).sort((a, b) => a[0] - b[0]));
    if (!C.length) return []; const see = (S, x) => { if (x <= S[0][0]) return S[0][1]; for (let i = 1; i < S.length; i++) if (x <= S[i][0]) { const a = S[i - 1], b = S[i], u = (x - a[0]) / (b[0] - a[0] || 1e-6); return a[1].map((v, j) => mix(v, b[1][j], u)); } return S[S.length - 1][1]; };
    const X = [...new Set([...C, ...A].map(s => +s[0].toFixed(4)))].sort((a, b) => a - b), fine = []; X.forEach((x, i) => { fine.push(x); if (A.length && i < X.length - 1) for (let k = 1; k < 4; k++) fine.push(x + (X[i + 1] - x) * k / 4); });
    const out = fine.map(x => [x, ...see(C, x), A.length ? see(A, x)[0] : 1]); return rev ? out.map(q => [1 - q[0], ...q.slice(1)]).reverse() : out;
  }
  const inside = (h, q) => { const g = (a, b) => ((b - a) % 360 + 360) % 360, w = g(q.a, h), A = g(q.a, q.b), B = g(q.a, q.c), C = g(q.a, q.d); return w >= C ? 0 : w < A ? w / (A || 1) : w <= B ? 1 : 1 - (w - B) / (C - B || 1); };
  // one adjustment as a function of a colour (0..1); null when it cannot be read
  function make(a) {
    switch (a && a.type) {
      case 'curves': { const T = (a.channels || []).map(q => q && q.length > 1 ? spline(q) : null); if (!T.some(Boolean)) return 0; const [m, r, g, b] = T, f = (t, v) => { v = t ? at(t, v) : v; return m ? at(m, v) : v; }; return (x, y, z) => [f(r, x), f(g, y), f(b, z)]; }
      case 'levels': { const L = [a.rgb, a.red, a.green, a.blue].some(Boolean) ? [a.rgb, a.red, a.green, a.blue] : (a.channels || []), f = (q, v) => { if (!q) return v; const i = (v * 255 - q.shadowInput) / (q.highlightInput - q.shadowInput || 1); return c1((q.shadowOutput + (q.highlightOutput - q.shadowOutput) * c1(i) ** (1 / (q.midtoneInput || 1))) / 255); }; return (x, y, z) => [f(L[0], f(L[1], x)), f(L[0], f(L[2], y)), f(L[0], f(L[3], z))]; }
      case 'brightness/contrast': { const b = (a.brightness || 0) / 100, c = (a.contrast || 0) / 100; if (!b && !c) return 0; const m = (a.meanValue ?? 127) / 255, old = a.useLegacy, f = v => { if (old) { v = v + b * 100 / 255; const k = c >= 0 ? 1 / Math.max(0.01, 1 - c) : 1 + c; return c1(m + (v - m) * k); } v = b >= 0 ? 1 - (1 - v) ** (1 + b * 0.9) : v ** (1 - b * 0.9); return c1(v + c * (v * v * (3 - 2 * v) - v) * (c > 0 ? 1.15 : 1.5)); }; return (x, y, z) => [f(x), f(y), f(z)]; }
      case 'exposure': { const e = 2 ** (a.exposure || 0), o = a.offset || 0, g = 1 / Math.max(0.01, a.gamma ?? 1), t = new Float32Array(256); for (let i = 0; i < 256; i++) t[i] = c1(Math.max(0, (i / 255) ** 2.2 * e + o) ** g) ** (1 / 2.2); return (x, y, z) => [at(t, x), at(t, y), at(t, z)]; }
      case 'hue/saturation': {
        const light = (q, l) => l > 0 ? q.map(v => v + (1 - v) * l) : q.map(v => v * (1 + l)), S = (s, k) => k > 0 ? Math.min(1, s / Math.max(0.01, 1 - k)) : s * (1 + k);
        if (a.colorize) { const q = a.colorization || {}, h = ((q.hue || 0) % 360 + 360) % 360, s = c1((q.saturation || 0) / 100), l = (q.lightness || 0) / 100; return (x, y, z) => light(unhsl(h, s, lum(x, y, z)), l); }
        const m = a.master || {}, R = ['reds', 'yellows', 'greens', 'cyans', 'blues', 'magentas'].map(k => a[k]).filter(q => q && (q.hue || q.saturation || q.lightness)); if (!R.length && !m.hue && !m.saturation && !m.lightness) return 0;
        return (x, y, z) => { let [h, s, l] = hsl(x, y, z), dh = m.hue || 0, ds = m.saturation || 0, dl = 0; if (s > 0.001) for (const q of R) { const w = inside(h, q); if (w) { dh += q.hue * w; ds += q.saturation * w; dl += q.lightness * w * s; } } return light(light(unhsl(((h + dh) % 360 + 360) % 360, S(s, Math.max(-1, Math.min(1, ds / 100))), l), dl / 100), (m.lightness || 0) / 100); };
      }
      case 'vibrance': { const v = (a.vibrance || 0) / 100, s0 = (a.saturation || 0) / 100; if (!v && !s0) return 0; return (x, y, z) => { const g = lum(x, y, z), s = Math.max(x, y, z) - Math.min(x, y, z), k = (1 + s0) * (1 + v * (v > 0 ? 1 - s : 0.8)); return [c1(g + (x - g) * k), c1(g + (y - g) * k), c1(g + (z - g) * k)]; }; }
      case 'color balance': {
        const V = k => { const q = a[k] || {}; return [q.cyanRed || 0, q.magentaGreen || 0, q.yellowBlue || 0].map(v => v / 100); }, sh = V('shadows'), mi = V('midtones'), hi = V('highlights'), keep = a.preserveLuminosity !== false; if (![...sh, ...mi, ...hi].some(Boolean)) return 0;
        const f = (v, l, i) => { const A = 0.25, B = 0.333, K = 0.7, p = c1((l - B) / -A + 0.5) * K, q = c1((l - B) / A + 0.5) * c1((l + B - 1) / -A + 0.5) * K, r = c1((l + B - 1) / A + 0.5) * K; return c1(v + sh[i] * p + mi[i] * q + hi[i] * r); };
        return (x, y, z) => { const l = (Math.max(x, y, z) + Math.min(x, y, z)) / 2, o = [f(x, l, 0), f(y, l, 1), f(z, l, 2)]; if (!keep) return o; const [h, s] = hsl(...o); return unhsl(h, s, l); };
      }
      case 'black & white': { const w = ['reds', 'yellows', 'greens', 'cyans', 'blues', 'magentas'].map((k, i) => (a[k] ?? [40, 60, 40, 60, 20, 80][i]) / 100), T = a.useTint && a.tintColor ? hsl(...rgbOf(a.tintColor).map(v => v / 255)) : null; return (x, y, z) => { const mx = Math.max(x, y, z), mn = Math.min(x, y, z), md = x + y + z - mx - mn, p = mx === x ? 0 : mx === y ? 2 : 4, s = mn === z ? 1 : mn === x ? 3 : 5, v = c1(mn + (mx - md) * w[p] + (md - mn) * w[s]); return T ? unhsl(T[0], T[1], v) : [v, v, v]; }; }
      case 'photo filter': { const c = rgbOf(a.color).map(v => v / 255), d = a.density === undefined ? 0.25 : a.density > 1 ? a.density / 100 : a.density; return (x, y, z) => { const o = [mix(x, x * c[0], d), mix(y, y * c[1], d), mix(z, z * c[2], d)]; if (a.preserveLuminosity === false) return o; const k = lum(x, y, z) - lum(...o); return o.map(v => c1(v + k)); }; }
      case 'channel mixer': { const f = (q, x, y, z) => c1((q.red * x + q.green * y + q.blue * z + (q.constant || 0)) / 100); if (a.monochrome && a.gray) return (x, y, z) => { const v = f(a.gray, x, y, z); return [v, v, v]; }; if (!a.red || !a.green || !a.blue) return null; return (x, y, z) => [f(a.red, x, y, z), f(a.green, x, y, z), f(a.blue, x, y, z)]; }
      case 'gradient map': { const S = stops(a, a.reverse); if (!S.length) return null; const t = [0, 1, 2].map(() => new Float32Array(256)); for (let i = 0; i < 256; i++) { const x = i / 255; let k = 1; while (k < S.length - 1 && x > S[k][0]) k++; const p = S[k - 1] || S[0], q = S[k] || p, u = c1((x - p[0]) / (q[0] - p[0] || 1e-6)); for (let j = 0; j < 3; j++) t[j][i] = mix(p[j + 1], q[j + 1], u) / 255; } return (x, y, z) => { const l = lum(x, y, z); return [at(t[0], l), at(t[1], l), at(t[2], l)]; }; }
      case 'selective color': {
        const K = ['reds', 'yellows', 'greens', 'cyans', 'blues', 'magentas', 'whites', 'neutrals', 'blacks'].map(k => a[k]).map(q => q && (q.c || q.m || q.y || q.k) ? [q.c, q.m, q.y, q.k].map(v => (v || 0) / 100) : null); if (!K.some(Boolean)) return 0; const rel = a.mode !== 'absolute';
        return (x, y, z) => { const mx = Math.max(x, y, z), mn = Math.min(x, y, z), md = x + y + z - mx - mn, W = [mx === x ? mx - md : 0, mn === z ? md - mn : 0, mx === y ? mx - md : 0, mn === x ? md - mn : 0, mx === z ? mx - md : 0, mn === y ? md - mn : 0, mn > 0.5 ? (mn - 0.5) * 2 : 0, 1 - Math.abs(mx - 0.5) - Math.abs(mn - 0.5), mx < 0.5 ? (0.5 - mx) * 2 : 0], o = [x, y, z]; for (let i = 0; i < 9; i++) if (K[i] && W[i] > 0) for (let j = 0; j < 3; j++) { const v = [x, y, z][j], d = (-1 - K[i][j]) * K[i][3] - K[i][j]; o[j] += Math.min(1 - v, Math.max(-v, rel ? d * (1 - v) : d)) * W[i]; } return o.map(c1); };
      }
      case 'invert': return (x, y, z) => [1 - x, 1 - y, 1 - z];
      case 'posterize': { const n = Math.max(2, a.levels || 4), f = v => Math.min(n - 1, Math.floor(v * n)) / (n - 1); return (x, y, z) => [f(x), f(y), f(z)]; }
      case 'threshold': { const l = (a.level ?? 128) / 255; return (x, y, z) => { const v = lum(x, y, z) >= l ? 1 : 0; return [v, v, v]; }; }
      default: return null;
    }
  }
  const BL = { multiply: (a, b) => a * b, screen: (a, b) => 1 - (1 - a) * (1 - b), overlay: (a, b) => a < 0.5 ? 2 * a * b : 1 - 2 * (1 - a) * (1 - b), 'soft light': (a, b) => b < 0.5 ? a - (1 - 2 * b) * a * (1 - a) : a + (2 * b - 1) * ((a < 0.25 ? ((16 * a - 12) * a + 4) * a : Math.sqrt(a)) - a), lighten: Math.max, darken: Math.min, 'linear dodge': (a, b) => a + b, 'hard light': (a, b) => b < 0.5 ? 2 * a * b : 1 - 2 * (1 - a) * (1 - b) };
  // the adjustment with its own strength and blend mode
  function step(a, o = 1, mode = 'normal') { const f = make(a); if (!f) return f; const B = BL[mode], hue = mode === 'color' || mode === 'hue' || mode === 'saturation', L = mode === 'luminosity'; if (o >= 1 && !B && !hue && !L) return f; return (x, y, z) => { let q = f(x, y, z); if (B) q = [B(x, q[0]), B(y, q[1]), B(z, q[2])]; else if (hue || L) { const k = hue ? lum(x, y, z) - lum(...q) : lum(...q) - lum(x, y, z); q = hue ? q.map(v => v + k) : [x + k, y + k, z + k]; } return [mix(x, c1(q[0]), o), mix(y, c1(q[1]), o), mix(z, c1(q[2]), o)]; }; }
  const N = 33;
  function table(fs) { // several steps in a row as one table
    const T = new Float32Array(N * N * N * 3); let i = 0; for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) { let q = [r / (N - 1), g / (N - 1), b / (N - 1)]; for (const f of fs) q = f(q[0], q[1], q[2]); T[i++] = q[0] * 255; T[i++] = q[1] * 255; T[i++] = q[2] * 255; } return T;
  }
  // recolour a picture; mask(i) gives 0..255 for a pixel when only a part should change
  function apply(cv, fs, mask) {
    const w = cv.width, h = cv.height, o = document.createElement('canvas'); o.width = w; o.height = h; const x = o.getContext('2d', { willReadFrequently: true }); x.drawImage(cv, 0, 0); const D = x.getImageData(0, 0, w, h); paint(D.data, fs instanceof Float32Array ? fs : table(fs), mask); x.putImageData(D, 0, 0); return o;
  }
  function paint(d, T, mask) {
    const k = (N - 1) / 255, X = 3, Y = N * 3, Z = N * N * 3; let last = -1, r1 = 0, g1 = 0, b1 = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue; const r = d[i], g = d[i + 1], b = d[i + 2], key = r << 16 | g << 8 | b;
      if (key !== last) { last = key; const fr = r * k, fg = g * k, fb = b * k, ir = Math.min(N - 2, fr | 0), ig = Math.min(N - 2, fg | 0), ib = Math.min(N - 2, fb | 0), u = fr - ir, v = fg - ig, w = fb - ib, p = ir * X + ig * Y + ib * Z;
        let q, s, a, c, e, f; if (u >= v) { if (v >= w) { q = X; s = X + Y; a = u; c = v; e = w; } else if (u >= w) { q = X; s = X + Z; a = u; c = w; e = v; } else { q = Z; s = X + Z; a = w; c = u; e = v; } } else if (w >= v) { q = Z; s = Y + Z; a = w; c = v; e = u; } else if (w >= u) { q = Y; s = Y + Z; a = v; c = w; e = u; } else { q = Y; s = X + Y; a = v; c = u; e = w; } f = X + Y + Z;
        const z0 = 1 - a, z1 = a - c, z2 = c - e; r1 = T[p] * z0 + T[p + q] * z1 + T[p + s] * z2 + T[p + f] * e; g1 = T[p + 1] * z0 + T[p + q + 1] * z1 + T[p + s + 1] * z2 + T[p + f + 1] * e; b1 = T[p + 2] * z0 + T[p + q + 2] * z1 + T[p + s + 2] * z2 + T[p + f + 2] * e; }
      if (mask) { const m = mask(i >> 2) / 255; if (!m) continue; d[i] = r + (r1 - r) * m + 0.5; d[i + 1] = g + (g1 - g) * m + 0.5; d[i + 2] = b + (b1 - b) * m + 0.5; } else { d[i] = r1 + 0.5; d[i + 1] = g1 + 0.5; d[i + 2] = b1 + 0.5; }
    }
  }
  return { rgbOf, stops, step, table, apply, paint, hsl, unhsl };
})();
