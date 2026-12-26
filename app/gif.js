// Animated GIF writer: one palette for the whole film (256 colours picked by median cut), a light dither so gradients
// stay smooth, and only the pixels that changed are written, which keeps files small.
const Gif = (() => {
  const key = (r, g, b) => (r >> 3) << 10 | (g >> 3) << 5 | b >> 3;
  function palette(hist, n) { // hist: colour key -> count
    const P = []; for (let k = 0; k < 32768; k++) if (hist[k]) P.push([(k >> 10 & 31) * 8 + 4, (k >> 5 & 31) * 8 + 4, (k & 31) * 8 + 4, hist[k]]); if (!P.length) P.push([0, 0, 0, 1]);
    let B = [P]; const span = b => { const lo = [255, 255, 255], hi = [0, 0, 0]; let w = 0; for (const p of b) { w += p[3]; for (let i = 0; i < 3; i++) { if (p[i] < lo[i]) lo[i] = p[i]; if (p[i] > hi[i]) hi[i] = p[i]; } } const d = [(hi[0] - lo[0]) * 0.9, (hi[1] - lo[1]) * 1.2, (hi[2] - lo[2]) * 0.7], a = d.indexOf(Math.max(...d)); return { a, d: d[a], score: d[a] * Math.pow(w, 0.32) }; };
    let S = [span(P)]; while (B.length < n) { let bi = -1, bs = 0; for (let i = 0; i < B.length; i++) if (B[i].length > 1 && S[i].score > bs) { bs = S[i].score; bi = i; } if (bi < 0) break; const b = B[bi], a = S[bi].a; b.sort((p, q) => p[a] - q[a]); let w = 0, half = b.reduce((s, p) => s + p[3], 0) / 2, m = 1; for (let i = 0; i < b.length - 1; i++) { w += b[i][3]; m = i + 1; if (w >= half) break; } const L = b.slice(0, m), R = b.slice(m); B[bi] = L; S[bi] = span(L); B.push(R); S.push(span(R)); }
    return B.map(b => { let w = 0, r = 0, g = 0, l = 0; for (const p of b) { w += p[3]; r += p[0] * p[3]; g += p[1] * p[3]; l += p[2] * p[3]; } return [Math.round(r / w), Math.round(g / w), Math.round(l / w)]; });
  }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v / 16 - 0.47) * 9);
  function lzw(px, min, out) { // variable-length codes, packed into blocks of 255 bytes
    const clear = 1 << min, end = clear + 1; let size = min + 1, next = end + 1, acc = 0, bits = 0, map = new Map(), cur = -1; const blk = []; const push = c => { acc |= c << bits; bits += size; while (bits >= 8) { blk.push(acc & 255); acc >>>= 8; bits -= 8; if (blk.length === 255) { out.push(255, ...blk); blk.length = 0; } } };
    out.push(min); push(clear); for (let i = 0; i < px.length; i++) { const v = px[i]; if (cur < 0) { cur = v; continue; } const k = cur << 8 | v, h = map.get(k); if (h !== undefined) { cur = h; continue; } push(cur); if (next === 4096) { push(clear); map = new Map(); size = min + 1; next = end + 1; } else { map.set(k, next); if (next === 1 << size && size < 12) size++; next++; } cur = v; } push(cur); push(end); if (bits) blk.push(acc & 255); if (blk.length) out.push(blk.length, ...blk); out.push(0);
  }
  // frame(i) draws frame i and returns its ImageData; clearBg: keep the background see-through
  async function make({ W, H, n, fps, frame, clearBg, step, stop }) {
    const hist = new Uint32Array(32768), look = Math.min(n, 14); for (let s = 0; s < look; s++) { const d = (await frame(Math.floor((s + 0.5) * n / look))).data; for (let i = 0; i < d.length; i += 12) if (d[i + 3] > 127) hist[key(d[i], d[i + 1], d[i + 2])]++; await step(s / look * 0.1); if (stop()) return null; }
    const P = palette(hist, 255), T = 255, near = new Int16Array(32768).fill(-1), find = (r, g, b) => { const k = key(r, g, b); if (near[k] >= 0) return near[k]; let best = 0, bd = 1e9; for (let i = 0; i < P.length; i++) { const q = P[i], dr = r - q[0], dg = g - q[1], db = b - q[2], e = dr * dr * 0.8 + dg * dg * 1.3 + db * db * 0.6; if (e < bd) { bd = e; best = i; } } near[k] = best; return best; };
    const parts = [], head = [71, 73, 70, 56, 57, 97, W & 255, W >> 8, H & 255, H >> 8, 0xF7, T, 0]; for (let i = 0; i < 256; i++) head.push(...(P[i] || [0, 0, 0])); head.push(0x21, 0xFF, 11, ...[...'NETSCAPE2.0'].map(c => c.charCodeAt(0)), 3, 1, 0, 0, 0); parts.push(new Uint8Array(head));
    let prev = null, due = 0; const px = new Uint8Array(W * H), cl = v => v < 0 ? 0 : v > 255 ? 255 : v;
    for (let f = 0; f < n; f++) {
      const d = (await frame(f)).data, now = new Uint8Array(W * H); let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const o = i * 4; let v; if (clearBg && d[o + 3] < 128) v = T; else { const e = BAYER[(y & 3) * 4 + (x & 3)]; v = find(cl(d[o] + e), cl(d[o + 1] + e), cl(d[o + 2] + e)); } now[i] = v; if (!prev || clearBg || prev[i] !== v) { if (v !== T || !clearBg) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } }
      if (x1 < 0) { x0 = y0 = x1 = y1 = 0; } const w = x1 - x0 + 1, h = y1 - y0 + 1; let k = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x; px[k++] = !clearBg && prev && prev[i] === now[i] ? T : now[i]; }
      due += 100 / fps; const dl = Math.max(2, Math.round(due)); due -= dl; const out = [0x21, 0xF9, 4, (clearBg ? 2 : 1) << 2 | 1, dl & 255, dl >> 8, T, 0, 0x2C, x0 & 255, x0 >> 8, y0 & 255, y0 >> 8, w & 255, w >> 8, h & 255, h >> 8, 0]; lzw(px.subarray(0, k), 8, out); parts.push(new Uint8Array(out)); prev = now;
      await step(0.1 + 0.9 * (f + 1) / n); if (stop()) return null;
    }
    parts.push(new Uint8Array([0x3B])); return new Blob(parts, { type: 'image/gif' });
  }
  return { make };
})();
