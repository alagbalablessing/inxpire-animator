// Paper ring carousel timeline: where every flyer is, how rolled it is, how it is tilted.
// Same motion as the After Effects source renders (ring V14): roll up, ring turns, next lays flat and unrolls.
const Ring = (() => {
  const TAU = Math.PI * 2;
  const seg = (t, a, b) => Math.min(Math.max((t - a) / (b - a), 0), 1);
  const lerp = (a, b, k) => a + (b - a) * k;
  const eio = x => x * x * x * (x * (6 * x - 15) + 10);
  const mod = (a, n) => ((a % n) + n) % n;

  function smoothOpen(u) {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    const x1 = 0.40, y1 = 0, x2 = 0.20, y2 = 1;
    let t = u;
    for (let k = 0; k < 10; k++) {
      const cx = 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3 - u;
      const dx = 3 * x1 * (1 - t) ** 2 + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t;
      if (Math.abs(dx) < 1e-6) break;
      t = Math.min(1, Math.max(0, t - cx / dx));
    }
    return 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  }

  // opts: {n, hold, speed, FH}
  function make(opts) {
    const N = opts.n, HOLD = opts.hold, s = opts.speed, FH = opts.FH;
    const TR = 1.80 * s, P = HOLD + TR, TOTAL = P * N;
    const DELTA = TAU / 10;
    const RC = 1290, Z0 = 800, ALPHA = 0.22;
    const RU0 = 0, RU1 = 0.45 * s, MV0 = 0.62 * s, MV1 = 1.40 * s;
    const UN0 = 1.46 * s, UN1 = 1.95 * s, LV0 = 0.40 * s, LV1 = 0.72 * s, AR0 = 1.18 * s, AR1 = 1.46 * s;
    // wobble and paper-wave rates snapped to whole cycles per loop, so the loop has no seam
    const wobR = TAU * Math.max(1, Math.round(TOTAL / 2.4)) / TOTAL;
    const wob2R = TAU * Math.max(1, Math.round(TOTAL / 1.8)) / TOTAL;
    const waveR = TAU * Math.max(1, Math.round(TOTAL * 1.6 / TAU)) / TOTAL;

    function ringpos(t) {
      t = mod(t, TOTAL);
      const k = Math.floor(t / P), f = t - k * P;
      return k + eio(seg(f - HOLD, MV0, MV1));
    }
    function openness(i, t) {
      let best = [0, 0, 0];
      for (const rep of [-1, 0, 1]) {
        const base = (i - 1) * P + HOLD + rep * TOTAL;
        const pu = seg(t, base + UN0, base + UN1 + 0.2 * s);
        const end = i * P + HOLD + rep * TOTAL;
        const pr = seg(t, end + RU0, end + RU1);
        if (t < base + UN0 - 0.01 || t > end + RU1 + 0.01) continue;
        const pe = smoothOpen(pu) * (1 - eio(pr));
        if (pe >= best[0]) best = [pe, pu, pr];
      }
      return best;
    }
    function flatness(i, t) {
      let best = 0;
      for (const rep of [-1, 0, 1]) {
        const base = (i - 1) * P + HOLD + rep * TOTAL;
        const end = i * P + HOLD + rep * TOTAL;
        if (t < base + AR0 - 0.01 || t > end + LV1 + 0.01) continue;
        best = Math.max(best, eio(seg(t, base + AR0, base + AR1)) * (1 - eio(seg(t, end + LV0, end + LV1))));
      }
      return best;
    }
    function cards(t) {
      t = mod(t, TOTAL);
      const pos = ringpos(t), h = 1 / 240;
      const vel = (ringpos(t + h) - ringpos(t - h)) / (2 * h);
      const wob = Math.sin(wobR * t), wob2 = Math.sin(wob2R * t + 1.0);
      const out = [];
      for (let i = 0; i < N; i++) {
        const d = mod(pos - i + N / 2, N) - N / 2;
        const th = d * DELTA;
        if (Math.abs(th) > 78 * Math.PI / 180) continue;
        const x = RC * Math.sin(th), zr = RC * (1 - Math.cos(th));
        let z = Z0 + zr * Math.cos(ALPHA);
        const [pe, pu, pr] = openness(i, t);
        const pv = Math.min(pe, 1);
        const dy = -zr * Math.sin(ALPHA) - 40 + 10 * wob2 + (1 - pv) * FH * 0.40;
        const rollV = Math.max(0, lerp(0, FH - 70, pe));
        const r0 = lerp(48, 62, pv);
        const swing = Math.sin(Math.PI * Math.min(1, pu * 1.4)) * (1 - pr);
        z -= 45 * swing + 25 * Math.sin(Math.PI * pr);
        let tz = 0.16 * Math.sin(th) + 0.01 * wob2;
        const ty = -0.7 * th + 0.05 * swing - 0.04 * Math.sin(Math.PI * pr);
        let tx = ALPHA * 0.8 + 0.03 * wob + 0.11 * swing + 0.2 * (1 - pv);
        const bow = lerp(12, 26, pv);
        const wave = 7 * swing + 6 * Math.sin(Math.PI * pr) + 6 * Math.min(1, Math.abs(vel));
        // waiting rolls stand upright, turning about their own centre
        const hflat = flatness(i, t);
        const phi = (Math.PI / 2) * (1 - hflat);
        tx *= 0.3 + 0.7 * hflat;
        tz *= 0.45 + 0.55 * hflat;
        const py = -FH / 2 + 60;
        const place = (X0, Y0) => {
          const Y1 = Y0 * Math.cos(tx), Z1 = Y0 * Math.sin(tx);
          return [X0 * Math.cos(ty) + Z1 * Math.sin(ty), Y1, -X0 * Math.sin(ty) + Z1 * Math.cos(ty)];
        };
        const ang = tz + phi, ang0 = tz;
        const a = place(-py * Math.sin(ang), py * Math.cos(ang));
        const b = place(-py * Math.sin(ang0), py * Math.cos(ang0));
        const cx = b[0] - a[0] - 36 * (1 - hflat), cy = b[1] - a[1], cz = b[2] - a[2];
        out.push({ i, dx: x + cx, lift: z + cz, thT: dy + cy, thB: ang, flexT: wave, flexB: waveR * t + i,
                   tiltX: tx, tiltY: ty, bow, rollV, r0, g: 5 });
      }
      return out;
    }
    // sub-frame times for motion blur while the ring turns
    function subs(t, fps, n = 5) {
      const f = mod(t, P) - HOLD;
      const moving = f > MV0 - 0.02 && f < MV1 + 0.02;
      if (!moving) return [t];
      const r = [];
      for (let k = 0; k < n; k++) r.push(t + (k / n) * 0.5 * (30 / fps) / 30);
      return r;
    }
    // video starts with the first flyer lying flat as a roll, just before it unrolls
    const start = -P + HOLD + 1.40 * s;
    return { N, P, TOTAL, HOLD, cards, subs, start };
  }

  // Curvature profile down the sheet: flat above rollV, spiral roll below it (rolled toward the viewer).
  function profile(c, FH, GY, out, off) {
    const dv = FH / GY, kap = profile.k || (profile.k = new Float32Array(2048));
    for (let j = 0; j <= GY; j++) {
      const v = j * dv;
      let k = 0;
      if (v > c.rollV) {
        let e = Math.min(1, (v - c.rollV) / 40); e = e * e * (3 - 2 * e);
        k = e / Math.sqrt(c.r0 * c.r0 + (FH - v) * c.g / Math.PI);
      }
      if (c.fold) {   // accordion (Z) fold at the thirds
        const w = 26, b1 = v - FH / 3, b2 = v - 2 * FH / 3;
        if (Math.abs(b1) < w / 2) k += c.fold * (1 + Math.cos(6.2832 * b1 / w)) / w;
        if (Math.abs(b2) < w / 2) k -= c.fold * (1 + Math.cos(6.2832 * b2 / w)) / w;
      }
      kap[j] = k;
    }
    let y = 0, z = 0, a = 0;
    out[off] = 0; out[off + 1] = 0; out[off + 2] = kap[0]; out[off + 3] = 0;
    for (let j = 1; j <= GY; j++) {
      a += 0.5 * (kap[j] + kap[j - 1]) * dv;
      y += Math.cos(a) * dv; z -= Math.sin(a) * dv;
      const o = off + j * 4;
      out[o] = y; out[o + 1] = z; out[o + 2] = kap[j]; out[o + 3] = 0;
    }
  }

  return { make, profile, eio, seg };
})();
