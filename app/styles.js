// Presentation styles: each one places the flyer sheets in 3D over time.
// A style returns { N, D (loop seconds), per (seconds per flyer), start, cards(t), subs(t,fps,n), windows }.
// Card fields: i (flyer slot), dx, thT (y), lift (z, 800 = full size), thB (spin), tiltX, tiltY, bow,
// flexT/flexB (paper wave), rollV/r0/g (roll), a (opacity), bk (1 = page-style back).
const Styles = (() => {
  const { eio, seg } = Ring;
  const lerp = (a, b, k) => a + (b - a) * k;
  const mod = (a, n) => ((a % n) + n) % n;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const FW = 900, FLAT = 1e5;
  const card = (i, o) => Object.assign({ i, dx: 0, thT: 0, lift: 800, thB: 0, tiltX: 0, tiltY: 0, bow: 6, flexT: 0, flexB: i, rollV: FLAT, r0: 60, g: 5, a: 1, bk: 0 }, o);
  const subsFrom = moving => (t, fps, n = 5) => moving(t) ? Array.from({ length: n }, (_, k) => t + (k / n) * 0.5 / fps) : [t];
  // rotate a point on a tilted plane exactly like the renderer rotates a sheet
  function rot(X, Y, Z, thB, tx, ty) {
    const cz = Math.cos(thB), sz = Math.sin(thB);
    let x = X * cz - Y * sz, y = X * sz + Y * cz, z = Z;
    const y2 = y * Math.cos(tx) - z * Math.sin(tx), z2 = y * Math.sin(tx) + z * Math.cos(tx); y = y2; z = z2;
    const x2 = x * Math.cos(ty) + z * Math.sin(ty), z3 = -x * Math.sin(ty) + z * Math.cos(ty);
    return [x2, y, z3];
  }
  // shared one-flyer-at-a-time clock: hold, then transition to the next
  function clock(o) {
    const tr = 1.2 * o.speed, P = o.hold + tr, D = P * o.n;
    const pos = t => { t = mod(t, D); const k = Math.floor(t / P), f = t - k * P; return k + eio(seg(f - o.hold, 0, tr)); };
    const moving = t => { const f = mod(t, P) - o.hold; return f > -0.02 && f < tr + 0.02; };
    const windows = Array.from({ length: o.n }, (_, i) => ({ i, a: mod(i * P - tr * 0.5, D), b: mod(i * P - tr * 0.5, D) + P, open: i * P }));
    return { tr, P, D, pos, moving, windows };
  }
  const wrap = (d, N) => mod(d + N / 2, N) - N / 2;

  function bentoBoard(o, cascade) {
        const N = o.n, FH = o.FH, A = FW / FH;
        // 3x3 tracks; the hero spans 2x2 and five tiles fill the rest
        const TILES = [[0, 0, 2, 2], [2, 0, 1, 1], [2, 1, 1, 1], [0, 2, 1, 1], [1, 2, 1, 1], [2, 2, 1, 1]], T = TILES.length;
        const gcd = (a, b) => b ? gcd(b, a % b) : a, L = cascade ? N / gcd(T, N) : T * N / gcd(T, N) / 2;   // steps until the board repeats (two tiles change per step)
        const flip = (cascade ? 1.3 : 0.7) * o.speed, P = o.hold + flip, D = L * P;
        const ar = (o.fitW || 980) / (o.fitH || 760), GH = FH * 2.2, GW = GH * ar, gap = FW * 0.045;
        const sc = 0.86 * Math.min((o.fitW || 980) / GW, (o.fitH || 760) / GH), Z = 1300 / sc - 1300, up = 0.04 * (o.fitH || 760) / 0.55 / sc;
        const rnd = i => { const x = Math.sin(i * 91.7 + 3.3) * 43758.5453; return x - Math.floor(x); };
        // smooth random track sizes with whole-number cycles per loop, so the loop is seamless
        const cyc = k => Math.max(1, Math.round(D / (5.5 + 3 * rnd(k))));
        const wave = (t, k, amp) => 1 + amp * (0.65 * Math.sin(6.2832 * cyc(k) * t / D + 6.2832 * rnd(k + 40)) + 0.35 * Math.sin(6.2832 * cyc(k + 7) * 2 * t / D + 6.2832 * rnd(k + 70)));
        function tracks(t, total, base, k0) {
          const w = base.map((b, i) => b * wave(t, k0 + i, 0.55)), sum = w.reduce((a, b) => a + b, 0), free = total - gap * (w.length - 1);
          const size = w.map(x => x / sum * free), pos = []; let p = -total / 2;
          for (const s of size) { pos.push(p); p += s + gap; }
          return { pos, size };
        }
        // which flyer a tile shows after c of its own swaps; swaps come in pairs
        const swapAt = j => Math.floor(j / 2);
        function cards(t) {
          t = mod(t, D);
          const C = tracks(t, GW, [1, 1, 1], 0), R = tracks(t, GH, [1, 1, 1], 10), out = [];
          const step = Math.floor(t / P), f = t - step * P;
          TILES.forEach(([c0, r0, cs, rs], j) => {
            const x = C.pos[c0], y = R.pos[r0], w = C.pos[c0 + cs - 1] + C.size[c0 + cs - 1] - x, h = R.pos[r0 + rs - 1] + R.size[r0 + rs - 1] - y;
            const per = T / 2, slot = swapAt(j);   // the pair of tiles this one belongs to swaps every third step
            const cNow = step >= slot ? Math.floor((step - slot) / per) + 1 : 0;
            let flipping = step >= slot && (step - slot) % per === 0, u = flipping ? eio(seg(f - o.hold - (j % 2) * 0.12, 0, flip * 0.85)) : 1;
            let cN = cNow, cP = cNow - 1;
            if (cascade) { flipping = true; cN = step + 1; cP = step; u = eio(seg(f - o.hold - (c0 + r0) * 0.11, 0, flip * 0.6)); }
            const cPrev = flipping ? cP : cN;
            const fl = c => mod(j + T * c, N);
            // the cell stretches on its own in width and height; the flyer fills it, keeping its top (headline) in view
            const a = w / h, crop = a > A ? [0, (1 - A / a) * 0.15, 1, A / a] : [(1 - a / A) / 2, 0, a / A, 1];
            const base = { dx: x + w / 2, thT: y + h / 2 - up, lift: Z, sx: w / FW, sy: h / FH, crop, bow: 2, flexB: j, tiltX: 0.02 };
            if (!flipping || u >= 1) out.push(card(fl(cN), base));
            else if (u < 0.5) out.push(card(fl(cPrev), Object.assign({}, base, { tiltY: Math.PI * u, lift: Z - 60 * Math.sin(Math.PI * u) })));
            else out.push(card(fl(cN), Object.assign({}, base, { tiltY: -Math.PI * (1 - u), lift: Z - 60 * Math.sin(Math.PI * u) })));
          });
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: i * D / N, b: (i + 1) * D / N, open: i * D / N }));
        const moving = tt => { const ff = mod(tt, P) - o.hold; return ff > -0.02 && ff < flip + 0.2; };
        return { N, D, per: P, start: 0, cards, subs: subsFrom(moving), windows };
  }

  const LIST = {
    ring: {
      label: 'Paper ring', desc: 'Flyers roll up, the 3D ring turns, the next one unrolls.',
      make(o) {
        const r = Ring.make(o), s = o.speed;
        const windows = Array.from({ length: r.N }, (_, i) => { const a = (i - 1) * r.P + r.HOLD + 1.46 * s; return { i, a, b: a + r.P - 1.01 * s, open: a + 0.9 * s }; });
        return { N: r.N, D: r.TOTAL, per: r.P, start: r.start, cards: r.cards, subs: r.subs, windows };
      },
    },

    coverflow: {
      label: 'Cover flow', desc: 'Minimal: side flyers turn toward the centre as the row slides.',
      make(o) {
        const c = clock(o), N = o.n;
        function cards(t) {
          const p = c.pos(t), h = 1 / 240, vel = Math.abs(c.pos(t + h) - c.pos(t - h)) / (2 * h), out = [];
          for (let i = 0; i < N; i++) {
            const d = wrap(i - p, N), ad = Math.abs(d);
            if (ad > 3.4) continue;
            const sg = Math.sign(d), m = Math.min(ad, 1);
            out.push(card(i, {
              dx: sg * (m * 520 + Math.max(0, ad - 1) * 210), lift: 800 + m * 420 + Math.max(0, ad - 1) * 90,
              tiltY: sg * m * 1.0, thT: -10 + 14 * Math.sin(t * 1.3 + i), bow: 4 + 10 * Math.min(1, vel),
              flexT: 3 * Math.min(1, vel), flexB: t * 2 + i, a: clamp((3.4 - ad) / 0.7),
            }));
          }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },

    stack: {
      label: 'Card stack', desc: 'A pile of flyers; the top one swipes away to show the next.',
      make(o) {
        const c = clock(o), N = o.n;
        const jit = i => (((i * 37) % 11) - 5) / 5;
        function cards(t) {
          t = mod(t, c.D);
          const k = Math.floor(t / c.P), f = t - k * c.P, u = eio(seg(f - o.hold, 0, c.tr)), out = [];
          const dir = k % 2 ? -1 : 1;
          for (let i = 0; i < N; i++) {
            const rank = mod(i - k, N);
            if (rank === 0) {
              out.push(card(i, {
                dx: dir * Math.pow(u, 1.5) * 1500, thT: -60 * Math.sin(Math.PI * u) - 18 + 10 * Math.sin(t * 1.6), lift: 760 - 120 * Math.sin(Math.PI * u),
                thB: dir * 0.55 * u, tiltY: dir * 0.4 * u, tiltX: 0.04, bow: 10 + 30 * Math.sin(Math.PI * u), flexT: 8 * Math.sin(Math.PI * u), flexB: t * 3,
                a: 1 - seg(u, 0.7, 1),
              }));
            } else {
              const r = rank - u;
              if (r > 4.6) continue;
              const m = Math.min(r, 1);
              out.push(card(i, {
                dx: jit(i) * 26 * m, thT: r * 30 - 18, lift: 760 + r * 60, thB: jit(i) * 0.075 * m, tiltX: 0.04, bow: 8,
                a: rank === N - 1 ? clamp(u * 2) * clamp(4.6 - r) : clamp(4.6 - r),
              }));
            }
          }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },



    wall: {
      label: 'Tilted wall', desc: 'An endless tilted wall of flyers scrolling in columns.',
      make(o) {
        const N = o.n, per = o.hold + 1.2 * o.speed, D = N * per;
        const cw = FW * 1.1, ch = o.FH * 1.08, thB = -0.32, tx = 0.5, ty = -0.28, Z = 1650;
        function cards(t) {
          t = mod(t, D);
          const out = [];
          for (let col = -1; col <= 1; col++) {
            const dir = col === 0 ? 1 : -1, off = dir * (t / D) * N;
            for (let j = -4; j <= 4; j++) {
              const rr = j + Math.floor(off), wy = (rr - off) * ch, wx = col * cw;
              if (Math.abs(wy) > 4.2 * ch) continue;
              const i = mod(rr + col * 3 + 7, N);
              const [x, y, z] = rot(wx, wy, 0, thB, tx, ty);
              const near = clamp(1 - Math.hypot(x, y) / (ch * 0.75));
              out.push(card(i, { dx: x, thT: y, lift: Z + z - 260 * eio(near), thB, tiltX: tx, tiltY: ty, bow: 3 + 10 * near }));
            }
          }
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: i * per, b: (i + 1) * per - 0.1, open: i * per + per / 2 }));
        return { N, D, per, start: 0, cards, subs: (tt) => [tt], windows };
      },
    },

    fan: {
      label: 'Fan deck', desc: 'Flyers fanned like cards; each rises out to the front.',
      make(o) {
        const N = o.n, tu = 0.8 * o.speed, P = o.hold + tu, D = N * P, R = 1250, Zf = 1750;
        const sp = Math.min(0.13, 1.05 / N);
        const feat = (i, t) => {
          let e = 0;
          for (const rep of [-1, 0, 1]) { const b = i * P + rep * D; e = Math.max(e, eio(seg(t - b, 0, tu)) * (1 - eio(seg(t - b - P, 0, tu)))); }
          return e;
        };
        function cards(t) {
          t = mod(t, D);
          const out = [];
          for (let i = 0; i < N; i++) {
            const ang = (i - (N - 1) / 2) * sp;
            const fx = Math.sin(ang) * R, fy = 330 + R - Math.cos(ang) * R, fz = Zf - i * 3;
            const e = feat(i, t), arc = Math.sin(Math.PI * e);
            out.push(card(i, {
              dx: lerp(fx, 0, e), thT: lerp(fy, -40, e) - 260 * arc * (1 - e), lift: lerp(fz, 790, e),
              thB: lerp(ang, 0, e), tiltX: 0.03 * (1 - e), bow: 6 + 40 * arc, flexT: 8 * arc, flexB: t * 3 + i,
            }));
          }
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: i * P, b: i * P + P + tu, open: i * P + tu }));
        return { N, D, per: P, start: -0.2, cards, subs: subsFrom(tt => { const f = mod(tt, P); return f < tu + 0.02; }), windows };
      },
    },

    tunnel: {
      label: 'Zoom tunnel', desc: 'Outside the box: flyers fly at the camera along a spiral.',
      make(o) {
        const c = clock(o), N = o.n;
        function cards(t) {
          const p = c.pos(t), out = [];
          for (let i = 0; i < N; i++) {
            const d = mod(i - p + 1.2, N) - 1.2;
            if (d < -0.95 || d > 4.5) continue;
            const ang = i * 2.1, ad = Math.abs(d);
            const rOff = d < 0 ? 900 * ad : 560 * Math.min(1, d);
            out.push(card(i, {
              dx: Math.cos(ang) * rOff, thT: Math.sin(ang) * rOff * 0.75 - 20, lift: 800 + d * 1500,
              thB: 0.3 * Math.sin(ang) * Math.min(1, ad), tiltY: 0.25 * Math.cos(ang) * Math.min(1, ad), tiltX: 0.1 * Math.min(1, ad),
              bow: 6 + 20 * Math.min(1, ad), flexT: 6 * Math.min(1, ad), flexB: t * 2 + i,
              a: (d < 0 ? clamp((d + 0.95) / 0.55) : 1) * clamp((4.5 - d) / 1.2),
            }));
          }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },

    collage: {
      label: 'Collage drop', desc: 'Complex: flyers drop into a grid, unroll, then roll away.',
      make(o) {
        const N = o.n, cols = Math.max(2, Math.round(Math.sqrt(N * 1.25))), rows = Math.ceil(N / cols);
        const cw = FW * 1.1, ch = o.FH * 1.1;
        const sc = Math.min((o.fitW || 980) / (cols * cw), (o.fitH || 760) / (rows * ch));   // on-screen scale of a sheet
        const Z = 1300 / sc - 1300;
        const gap = 0.16 * o.speed, dIn = 0.55 * o.speed, dUn = 0.6 * o.speed;
        const inEnd = (N - 1) * gap + dIn + dUn;
        const D = Math.max(N * (o.hold + 1.2 * o.speed), inEnd + 2.5 + 1.4), outAt = D - 1.3 * o.speed;
        const pos = i => { const r = Math.floor(i / cols), inRow = r === rows - 1 ? N - r * cols : cols, cIdx = i - r * cols; return [(cIdx - (inRow - 1) / 2) * cw, (r - (rows - 1) / 2) * ch]; };
        function cards(t) {
          t = mod(t, D);
          const out = [];
          for (let i = 0; i < N; i++) {
            const t0 = i * gap, dr = eio(seg(t, t0, t0 + dIn)), un = eio(seg(t, t0 + dIn * 0.8, t0 + dIn * 0.8 + dUn));
            const back = eio(seg(t, outAt + (N - 1 - i) * 0.05, outAt + (N - 1 - i) * 0.05 + 0.45 * o.speed));
            const away = eio(seg(t, outAt + 0.5 * o.speed + i * 0.03, D - 0.05));
            if (dr <= 0) continue;
            const [gx, gy] = pos(i);
            const openAmt = un * (1 - back);
            out.push(card(i, {
              dx: gx, thT: gy - (1 - dr) * 2400 + away * 2600 + (1 - openAmt) * o.FH * 0.40, lift: Z - 300 * Math.sin(Math.PI * dr) * (1 - dr),
              thB: (1 - dr) * 0.4 * (i % 2 ? 1 : -1), tiltX: 0.12, rollV: Math.max(0, lerp(0, o.FH - 40, openAmt)), r0: lerp(40, 56, openAmt),
              bow: lerp(10, 18, openAmt), flexT: 6 * Math.sin(Math.PI * un), flexB: t * 2 + i, a: clamp(dr * 3) * (1 - away),
            }));
          }
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: i * gap, b: outAt + 0.6, open: i * gap + dIn + dUn }));
        return { N, D, per: D / N, start: 0, cards, subs: subsFrom(tt => { tt = mod(tt, D); return tt < inEnd || tt > outAt - 0.05; }), windows };
      },
    },

    flipcard: {
      label: 'Card flip', desc: 'Each flyer spins over, flashing your branded back, and lands as the next.',
      make(o) {
        const c = clock(o), N = o.n;
        const spring = x => x >= 1 ? 1 : 1 - Math.exp(-6 * x) * Math.cos(9 * x) * (1 - x);
        function cards(t) {
          t = mod(t, c.D);
          const k = Math.floor(t / c.P), f = t - k * c.P, raw = seg(f - o.hold, 0, c.tr), u = eio(Math.min(1, raw * 1.12)) * 0.92 + spring(raw) * 0.08;
          const A = 2 * Math.PI * u, i = A < Math.PI ? k % N : (k + 1) % N, arc = Math.sin(Math.PI * Math.min(1, raw));
          return [card(i, { tiltY: A, lift: 800 + 260 * arc, thT: -30 * arc + 8 * Math.sin(t * 1.4), bk: 1, bow: 6 + 26 * arc, flexT: 6 * arc, flexB: t * 3, tiltX: 0.05 * arc })];
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },

    slider: {
      label: 'Swipe slider', desc: 'Minimal: an Instagram-style carousel that glides flyer to flyer.',
      make(o) {
        const c = clock(o), N = o.n, gap = FW * 1.08;
        function cards(t) {
          const p = c.pos(t), h = 1 / 240, vel = (c.pos(t + h) - c.pos(t - h)) / (2 * h), out = [];
          for (let i = 0; i < N; i++) {
            const d = wrap(i - p, N), ad = Math.abs(d);
            if (ad > 2.6) continue;
            const m = Math.min(ad, 1);
            out.push(card(i, { dx: d * gap * (1 - 0.18 * m), lift: 800 + m * 380, thT: 40 * m, tiltY: -0.18 * clamp(vel, -1.5, 1.5), bow: 4 + 8 * Math.min(1, Math.abs(vel)), flexT: 3 * Math.min(1, Math.abs(vel)), flexB: t * 3 + i, a: clamp((2.6 - ad) / 0.6) * (1 - 0.25 * m) }));
          }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },

    rollreveal: {
      label: 'Roll reveal', desc: 'The top flyer rolls up off the stack to reveal the next one beneath.',
      make(o) {
        const c = clock(o), N = o.n, FH = o.FH;
        function cards(t) {
          t = mod(t, c.D);
          const k = Math.floor(t / c.P), f = t - k * c.P, u = seg(f - o.hold, 0, c.tr);
          const roll = eio(seg(u, 0, 0.62)), fly = eio(seg(u, 0.5, 1)), out = [];
          const cur = k % N, next = (k + 1) % N;
          out.push(card(next, { lift: 812 + 60 * (1 - eio(seg(u, 0.3, 1))), thT: 0, bow: 6, a: u > 0 ? 1 : 0 }));
          out.push(card(cur, { rollV: lerp(FH + 200, 0, roll), r0: 46, thT: -fly * 1700 + 6 * Math.sin(t * 1.5), lift: 800 - 120 * Math.sin(Math.PI * fly), thB: 0.25 * fly, tiltX: 0.1 * roll, bow: 6 + 14 * roll, flexT: 6 * Math.sin(Math.PI * u), flexB: t * 3, a: 1 - seg(u, 0.85, 1) }));
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },

    brochure: {
      label: 'Brochure fold', desc: 'Flyers arrive folded like a tri-fold brochure and spring open.',
      make(o) {
        const c = clock(o), N = o.n, FH = o.FH, L = FH / 3;
        const springOpen = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-5 * x) * Math.cos(10 * x);
        function sheet(i, a, extra) {
          return card(i, Object.assign({ fold: a, thT: 0.5 * L * (1 - Math.cos(a)), lift: 800 + 0.5 * L * Math.sin(a), bk: 0, bow: 4 }, extra, { thT: (extra.thT || 0) + 0.5 * L * (1 - Math.cos(a)), lift: (extra.lift || 800) + 0.5 * L * Math.sin(a) }));
        }
        function cards(t) {
          t = mod(t, c.D);
          const k = Math.floor(t / c.P), f = t - k * c.P, u = seg(f - o.hold, 0, c.tr), out = [];
          const cur = k % N, next = (k + 1) % N;
          // current folds up and lifts away
          const fo = eio(seg(u, 0, 0.5)), away = eio(seg(u, 0.3, 0.75));
          out.push(sheet(cur, 2.7 * fo, { thT: -away * 1600, lift: 800 + 200 * away, thB: -0.2 * away, tiltX: 0.25 * fo, a: 1 - seg(u, 0.65, 0.78) }));
          // next arrives folded from below and springs open
          const inn = eio(seg(u, 0.45, 0.8)), op = springOpen(seg(u, 0.7, 1));
          if (u > 0.45) out.push(sheet(next, 2.7 * (1 - op), { thT: (1 - inn) * 1500, lift: 900 - 100 * inn, thB: 0.15 * (1 - inn), tiltX: 0.25 * (1 - op), flexT: 4 * Math.sin(Math.PI * op), flexB: t * 3 }));
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },

    gridzoom: {
      label: 'Grid zoom', desc: 'Complex: the camera pulls out to the whole grid and dives into the next flyer.',
      make(o) {
        const c = clock(o), N = o.n, cols = Math.max(2, Math.round(Math.sqrt(N * 1.25))), rows = Math.ceil(N / cols);
        const cw = FW * 1.12, ch = o.FH * 1.12;
        const sc = Math.min((o.fitW || 980) / (cols * cw), (o.fitH || 760) / (rows * ch)), Zg = 1300 / sc - 1300;
        const pos = i => { const r = Math.floor(i / cols), inRow = r === rows - 1 ? N - r * cols : cols, ci = i - r * cols; return [(ci - (inRow - 1) / 2) * cw, (r - (rows - 1) / 2) * ch]; };
        function cards(t) {
          t = mod(t, c.D);
          const k = Math.floor(t / c.P), f = t - k * c.P, u = seg(f - o.hold, 0, c.tr);
          const a = pos(k % N), b = pos((k + 1) % N);
          const out1 = eio(seg(u, 0, 0.5)), in1 = eio(seg(u, 0.5, 1));
          const fx = u < 0.5 ? a[0] : b[0], fy = u < 0.5 ? a[1] : b[1], zoom = u < 0.5 ? 1 - out1 : in1;
          const cx = fx * zoom, cy = fy * zoom, cz = (Zg - 800) * zoom;
          const out = [];
          for (let i = 0; i < N; i++) {
            const [gx, gy] = pos(i), lift = Zg - cz;
            out.push(card(i, { dx: gx - cx, thT: gy - cy, lift, bow: 3 + 6 * zoom, tiltX: 0.04 * (1 - zoom) }));
          }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },

    bento: {
      label: 'Bento grid', desc: 'New: a tiled bento board whose cells keep resizing at random while staying joined, flipping in new flyers.',
      make(o) { return bentoBoard(o, false); },
    },

    bentocascade: {
      label: 'Bento cascade', desc: 'Bento + card flip: the whole board turns over in a diagonal wave to a new set of flyers.',
      make(o) { return bentoBoard(o, true); },
    },

    mosaic: {
      label: 'Seamless mosaic', desc: 'Bento without gaps: tiles lock into one big flyer, split apart into a grid of flyers, then re-form as the next.',
      make(o) {
        const N = o.n, FH = o.FH, n = 3, P = o.hold + 2.2 * o.speed, D = N * P, tr = 2.2 * o.speed;
        const sc = 0.92, TW = FW * sc / n, TH = FH * sc / n, GAPMAX = FW * 0.05;
        const cover = (w, h) => { const a = w / h, A = FW / FH; return a > A ? [0, (1 - A / a) * 0.3, 1, A / a] : [(1 - a / A) / 2, 0, a / A, 1]; };
        function cards(t) {
          t = mod(t, D);
          const k = Math.floor(t / P), f = t - k * P, u = seg(f - o.hold, 0, tr), out = [];
          const split = eio(seg(u, 0, 0.22)) * (1 - eio(seg(u, 0.8, 1)));
          const gap = GAPMAX * split, cur = k % N, next = (k + 1) % N;
          for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
            const j = r * n + c, dl = (c + r) * 0.035;
            const fA = eio(seg(u, 0.18 + dl, 0.38 + dl)), fB = eio(seg(u, 0.55 + dl, 0.75 + dl));
            const x = (c - 1) * (TW + gap), y = (r - 1) * (TH + gap);
            const piece = fl => card(fl, { cr: split > 0.02 ? undefined : 0, crop: [c / n, r / n, 1 / n, 1 / n] });
            const whole = card((cur + 1 + j) % N, { crop: cover(TW, TH) });
            let q, ang;
            if (fA < 0.5) { q = piece(cur); ang = Math.PI * fA; }
            else if (fB <= 0) { q = whole; ang = -Math.PI * (1 - Math.min(1, fA)); }
            else if (fB < 0.5) { q = whole; ang = Math.PI * fB; }
            else { q = piece(next); ang = -Math.PI * (1 - fB); }
            if (fA >= 0.5 && fA < 1 && fB <= 0) ang = -Math.PI * (1 - fA);
            Object.assign(q, { dx: x, thT: y - 20, lift: 800 - 40 * Math.sin(Math.abs(ang)) - 20 * split, sx: sc / n, sy: sc / n, tiltY: ang, bow: 1 + 3 * split, flexB: j });
            if (split <= 0.02) q.cr = (r === 0 || r === n - 1) && (c === 0 || c === n - 1) ? undefined : 0;
            out.push(q);
          }
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: i * P - tr * 0.2, b: (i + 1) * P - tr * 0.2, open: i * P }));
        return { N, D, per: P, start: 0, cards, subs: subsFrom(tt => mod(tt, P) > o.hold - 0.02), windows };
      },
    },

    spiraltunnel: {
      label: 'Spiral tunnel', desc: 'Tunnel + ring: fly through a corkscrew tunnel of flyers that keeps twisting around you.',
      make(o) {
        const c = clock(o), N = o.n;
        function cards(t) {
          const p = c.pos(t), out = [], spin = t * 0.5;
          for (let i = 0; i < N; i++) {
            const d = mod(i - p + 1.1, N) - 1.1;
            if (d < -0.9 || d > 5.5) continue;
            const ad = Math.abs(d), m = Math.min(1, ad);
            const ang = i * 1.257 + spin + d * 0.9, R = 760 * m;
            out.push(card(i, {
              dx: Math.cos(ang) * R, thT: Math.sin(ang) * R * 0.8 - 20, lift: 800 + d * 1250,
              thB: (ang + Math.PI / 2) * m * 0.5 + 0.15 * Math.sin(spin) * (1 - m), tiltX: 0.35 * Math.sin(ang) * m, tiltY: -0.35 * Math.cos(ang) * m,
              bow: 6 + 24 * m, flexT: 6 * m, flexB: t * 2 + i, a: (d < 0 ? clamp((d + 0.9) / 0.5) : 1) * clamp((5.5 - d) / 1.5),
            }));
          }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },

    coverscrolls: {
      label: 'Coverflow scrolls', desc: 'Coverflow + roll: side flyers wait rolled into scrolls and unroll as they slide to the middle.',
      make(o) {
        const c = clock(o), N = o.n, FH = o.FH;
        function cards(t) {
          const p = c.pos(t), out = [];
          for (let i = 0; i < N; i++) {
            const d = wrap(i - p, N), ad = Math.abs(d);
            if (ad > 3.4) continue;
            const sg = Math.sign(d), m = Math.min(ad, 1), rl = eio(m);
            out.push(card(i, {
              dx: sg * (m * 470 + Math.max(0, ad - 1) * 300), lift: 800 + m * 380 + Math.max(0, ad - 1) * 120,
              thT: lerp(0, FH * 0.42, rl) - 20 + 8 * Math.sin(t * 1.3 + i), tiltY: sg * m * 0.55, tiltX: 0.08 * rl,
              rollV: lerp(FH + 200, 0, rl), r0: lerp(60, 48, rl), bow: 4 + 6 * rl, flexB: t * 2 + i, a: clamp((3.4 - ad) / 0.7),
            }));
          }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },

    shuffle: {
      label: 'Shuffle deck', desc: 'Like a card dealer: the deck splits, riffles back together and deals the top flyer to the camera.',
      make(o) {
        const N = o.n, tr = 2.0 * o.speed, P = o.hold + tr, D = N * P, VIS = Math.min(N, 9);
        const jit = i => (((i * 37) % 11) - 5) / 5;
        const deck = (r, t) => ({ dx: jit(r + 3) * 14, thT: 300 - r * 7, lift: 1450 + r * 10, thB: jit(r) * 0.05, tiltX: 0.55, bow: 3, flexB: t + r });
        function cards(t) {
          t = mod(t, D);
          const k = Math.floor(t / P), f = t - k * P, u = seg(f - o.hold, 0, tr), out = [];
          const away = eio(seg(u, 0, 0.22)), sp = eio(seg(u, 0.12, 0.38)), deal = eio(seg(u, 0.72, 1));
          const cur = k % N, next = (k + 1) % N;
          // the flyer on show is dealt off to the side
          if (away < 1) out.push(card(cur, { dx: away * 1500, thT: -20 + 220 * away, lift: 800 + 200 * away, thB: 0.6 * away, tiltX: 0.2 * away, bow: 6 + 30 * Math.sin(Math.PI * away), a: 1 - seg(away, 0.8, 1) }));
          for (let r = 0; r < VIS; r++) {
            const i = (k + 1 + r) % N;
            if (r === 0 && deal > 0) continue;
            const base = deck(r, t), side = r % 2 ? 1 : -1;
            const back = eio(seg(u, 0.42 + r * 0.025, 0.58 + r * 0.025)), s = sp * (1 - back), arc = Math.sin(Math.PI * back) * (sp > 0.5 ? 1 : 0);
            out.push(card(i, Object.assign(base, { dx: base.dx + side * 430 * s, thT: base.thT - 90 * s - 60 * arc, lift: base.lift - 80 * s, thB: base.thB + side * 0.18 * s, tiltY: side * 0.45 * s, bow: 3 + 34 * s + 18 * arc, flexT: 10 * arc })));
          }
          if (deal > 0 || u <= 0) {
            const e = u <= 0 ? 1 : deal, a = Math.sin(Math.PI * e), b = deck(0, t), i = u <= 0 ? cur : next;
            out.push(card(i, { dx: lerp(b.dx, 0, e), thT: lerp(b.thT, -20, e) - 180 * a, lift: lerp(b.lift, 800, e), thB: lerp(0, 0, e) - 0.35 * a, tiltX: lerp(0.55, 0, e), bow: 4 + 40 * a, flexT: 8 * a, flexB: t * 3 }));
          }
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: i * P - tr * 0.3, b: (i + 1) * P - tr * 0.3, open: i * P }));
        return { N, D, per: P, start: 0, cards, subs: subsFrom(tt => mod(tt, P) > o.hold - 0.02), windows };
      },
    },

    gallery: {
      label: 'Gallery walk', desc: 'A long corridor of flyers in deep perspective; each swings out to face you as you walk past.',
      make(o) {
        const c = clock(o), N = o.n, S = 1100, W = 1000;
        function cards(t) {
          const p = c.pos(t), out = [];
          for (let i = 0; i < N; i++) {
            const d = mod(i - p + 0.7, N) - 0.7;
            if (d < -0.7 || d > 6.5) continue;
            const side = i % 2 ? 1 : -1, m = eio(1 - Math.min(1, Math.abs(d)));
            out.push(card(i, {
              dx: lerp(side * W, 0, m), thT: lerp(-40, -20, m) + 10 * Math.sin(t * 0.9), lift: 800 + d * S,
              tiltY: lerp(side * 1.18, 0, m), tiltX: 0.04, bow: 3 + 10 * m, flexB: t + i,
              a: (d < 0 ? clamp((d + 0.7) / 0.4) : 1) * clamp((6.5 - d) / 1.5),
            }));
          }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },

    peacock: {
      label: 'Peacock fan', desc: 'Like a peacock opening its tail: every flyer fans out in a springy half-circle, then folds behind the next.',
      make(o) {
        const N = o.n, tr = 1.6 * o.speed, P = o.hold + tr, D = N * P, R = o.FH * 0.62;
        const spring = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-5.5 * x) * Math.cos(11 * x);
        function cards(t) {
          t = mod(t, D);
          const k = Math.floor(t / P), f = t - k * P, u = seg(f - o.hold, 0, tr), out = [];
          const fan = spring(seg(u, 0, 0.42)) * (1 - eio(seg(u, 0.66, 1))), slide = eio(seg(u, 0.38, 0.68));
          for (let i = 0; i < N; i++) {
            const w = wrap(i - k - slide, N), aw = Math.abs(w), ang = (w / (N / 2)) * 1.4 * fan;
            out.push(card(i, {
              dx: Math.sin(ang) * R, thT: R - Math.cos(ang) * R - 20 - 40 * fan, lift: 800 + aw * (6 + 140 * fan) + 60 * fan,
              thB: ang, tiltX: 0.05 * fan, bow: 6 + 14 * fan, flexT: 4 * fan, flexB: t * 3 + i, a: clamp((N / 2 - aw) / 0.7),
            }));
          }
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: i * P - tr * 0.5, b: (i + 1) * P - tr * 0.5, open: i * P }));
        return { N, D, per: P, start: 0, cards, subs: subsFrom(tt => mod(tt, P) > o.hold - 0.02), windows };
      },
    },

    infinitezoom: {
      label: 'Infinite zoom', desc: 'Each flyer hides the next as a tiny tile; the camera dives in, tile to flyer, forever.',
      make(o) {
        const N = o.n, FH = o.FH, tr = 1.7 * o.speed, P = o.hold + tr, D = N * P, M = 0.2, ZE = 1 / M;
        const spot = k => { const r = x => { const v = Math.sin(x * 12.9898 + 7.7) * 43758.5453; return v - Math.floor(v); }; return [(r(k) - 0.5) * FW * 0.5, (r(k + 31) - 0.5) * FH * 0.5]; };
        const at = (i, X, Y, m, lvl, extra) => card(i, Object.assign({ dx: X, thT: Y - 20, lift: 800 - lvl * 6, sx: m, sy: m, crs: m, bow: 0 }, extra));
        function cards(t) {
          t = mod(t, D);
          const k = Math.floor(t / P), f = t - k * P, u = seg(f - o.hold, 0, tr), e = eio(u), Z = Math.exp(Math.log(ZE) * e);
          const [tx, ty] = spot(k), qx = tx * ZE / (ZE - 1), qy = ty * ZE / (ZE - 1), out = [];
          const sx = (px, s) => qx + (px - qx) * s, sy = (py, s) => qy + (py - qy) * s;
          out.push(at(k % N, qx * (1 - Z), qy * (1 - Z), Z, 0, { a: Z > 3.8 ? clamp((ZE - Z) / 1.2) : 1 }));
          const X1 = sx(tx, Z), Y1 = sy(ty, Z), m1 = M * Z;
          out.push(at((k + 1) % N, X1, Y1, m1, 1, {}));
          const [tx2, ty2] = spot(k + 1);
          out.push(at((k + 2) % N, X1 + tx2 * m1, Y1 + ty2 * m1, M * m1, 2, {}));
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: i * P - tr * 0.5, b: (i + 1) * P - tr * 0.5, open: i * P }));
        return { N, D, per: P, start: 0, cards, subs: subsFrom(tt => mod(tt, P) > o.hold - 0.02), windows };
      },
    },

    accordion: {
      label: 'Mega accordion', desc: 'All the flyers joined edge to edge in one zig-zag strip that squeezes shut and springs open.',
      make(o) {
        const c = clock(o), N = o.n;
        function cards(t) {
          const p = c.pos(t), mv = Math.sin(Math.PI * clamp(p - Math.floor(p))), A = lerp(0.38, 1.15, eio(mv)) + 0.03 * Math.sin(t * 1.7);
          const cs = Math.cos(A), sn = Math.sin(A), out = [];
          const ex = j => j * FW * cs, ez = j => (j % 2 ? 1 : 0) * FW * sn;
          const ca = p + 0.5, cx = ex(Math.floor(ca)) + (ca - Math.floor(ca)) * FW * cs, cz = Math.floor(ca) % 2 ? FW * sn * (1 - (ca - Math.floor(ca))) : FW * sn * (ca - Math.floor(ca));
          for (let j = Math.floor(p) - 4; j <= Math.floor(p) + 5; j++) {
            const x = (ex(j) + ex(j + 1)) / 2 - cx, z = (ez(mod(j, 2)) + ez(mod(j + 1, 2))) / 2 - cz;
            if (Math.abs(x) > FW * 3.2) continue;
            const up = mod(j, 2) === 0;
            out.push(card(mod(j, N), { dx: x, lift: 800 + z + 120 * mv, thT: -20 + 30 * mv, tiltY: up ? -A : A, bow: 2, flexB: j, tiltX: 0.05 }));
          }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },

    turntable: {
      label: 'Turntable display', desc: 'The ring laid flat like a lazy-susan seen from above, with flyers standing on its edge like products.',
      make(o) {
        const c = clock(o), N = o.n, R = 1050, tilt = 0.32;
        function cards(t) {
          const p = c.pos(t), out = [];
          for (let i = 0; i < N; i++) {
            const a = 2 * Math.PI * (i - p) / N, zr = R * (1 - Math.cos(a));
            out.push(card(i, {
              dx: Math.sin(a) * R, lift: 800 + zr * Math.cos(tilt), thT: -20 - zr * 0.5 + 6 * Math.sin(t * 1.4 + i),
              tiltY: Math.sin(a) * 0.35, tiltX: 0.18, bow: 4, flexB: t * 2 + i, a: clamp(1.3 - zr / (2 * R)) * 0.9 + 0.1,
            }));
          }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },

    rack: {
      label: 'Magazine rack', desc: 'Flyers lean in a tiered rack; one slides up and out to the camera, then back into its slot.',
      make(o) {
        const N = o.n, tr = 1.5 * o.speed, P = o.hold + tr, D = N * P;
        const slot = r => ({ thT: 330 - r * 120, lift: 1250 + r * 230, tiltX: 0.5, dx: (r % 2 ? 18 : -18) });
        function cards(t) {
          t = mod(t, D);
          const k = Math.floor(t / P), f = t - k * P, u = seg(f - o.hold, 0, tr), out = [];
          const back = eio(seg(u, 0, 0.42)), shift = eio(seg(u, 0.3, 0.7)), outE = eio(seg(u, 0.58, 1));
          for (let i = 0; i < N; i++) {
            const r = mod(i - k, N) - shift;
            const rr = r < -0.5 ? r + N : r;
            if (rr > 5.6) continue;
            const s = slot(Math.max(0, rr)), isCur = i === k % N, isNext = i === (k + 1) % N;
            let e = 0;
            if (isCur) e = u <= 0 ? 1 : 1 - back;
            if (isNext) e = outE;
            const arc = Math.sin(Math.PI * e);
            out.push(card(i, {
              dx: lerp(s.dx, 0, e), thT: lerp(s.thT, -20, e) - 120 * arc * (1 - e), lift: lerp(s.lift, 800, e), tiltX: lerp(s.tiltX, 0, e),
              bow: 4 + 22 * arc, flexT: 6 * arc, flexB: t * 2 + i, a: (r < 0 && !isCur ? 0 : 1) * clamp((5.6 - rr) / 0.8) * (rr > N - 0.6 ? 0 : 1),
            }));
          }
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: i * P - tr * 0.3, b: (i + 1) * P - tr * 0.3, open: i * P }));
        return { N, D, per: P, start: 0, cards, subs: subsFrom(tt => mod(tt, P) > o.hold - 0.02), windows };
      },
    },

    drift: {
      label: 'Free float', desc: 'Ring without the ring: flyers drift in open 3D space and the camera glides from one to the next like a drone.',
      make(o) {
        const c = clock(o), N = o.n, S = 1000;
        const r = x => { const v = Math.sin(x * 78.233 + 1.3) * 43758.5453; return v - Math.floor(v); };
        const P3 = i => [(r(i) - 0.5) * 1700, (r(i + 17) - 0.5) * 900];
        function cards(t) {
          const p = c.pos(t), k = Math.floor(p), fr = p - k, out = [];
          const a0 = P3(mod(k, N)), a1 = P3(mod(k + 1, N)), cx = lerp(a0[0], a1[0], fr), cy = lerp(a0[1], a1[1], fr);
          const bank = 0.12 * Math.sin(Math.PI * fr) * Math.sign(a1[0] - a0[0]);
          for (let i = 0; i < N; i++) {
            const d = mod(i - p + 0.6, N) - 0.6;
            if (d < -0.6 || d > 6) continue;
            const [x, y] = P3(i), m = Math.min(1, Math.abs(d)), fx = x + 30 * Math.sin(t * 0.7 + i), fy = y + 24 * Math.cos(t * 0.6 + i * 2);
            const near = 1 - m;
            out.push(card(i, {
              dx: lerp(fx - cx, 0, near * 0), thT: (fy - cy) - 20, lift: 800 + d * S, thB: bank + 0.12 * Math.sin(i * 3 + t * 0.3) * m,
              tiltY: 0.3 * Math.sin(i * 2.1) * m, tiltX: 0.15 * Math.cos(i * 1.7) * m, bow: 4 + 10 * m, flexT: 3, flexB: t + i,
              a: (d < 0 ? clamp((d + 0.6) / 0.35) : 1) * clamp((6 - d) / 1.5),
            }));
          }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },

    pullout: {
      label: 'Tunnel pull-out', desc: 'Tunnel reversed: the camera flies backwards, flyers shrink into the distance and the next comes from behind you.',
      make(o) {
        const c = clock(o), N = o.n;
        function cards(t) {
          const p = c.pos(t), out = [];
          for (let i = 0; i < N; i++) {
            const d = mod(p - i + 1.0, N) - 1.0;
            if (d < -0.95 || d > 4.5) continue;
            const ang = i * 2.1, ad = Math.abs(d), rOff = d < 0 ? 900 * ad : 560 * Math.min(1, d);
            out.push(card(i, {
              dx: Math.cos(ang) * rOff, thT: Math.sin(ang) * rOff * 0.75 - 20, lift: 800 + d * 1500,
              thB: -0.3 * Math.sin(ang) * Math.min(1, ad), tiltY: -0.25 * Math.cos(ang) * Math.min(1, ad), tiltX: 0.1 * Math.min(1, ad),
              bow: 6 + 20 * Math.min(1, ad), flexT: 6 * Math.min(1, ad), flexB: t * 2 + i,
              a: (d < 0 ? clamp((d + 0.95) / 0.55) : 1) * clamp((4.5 - d) / 1.2),
            }));
          }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },

    liftoff: {
      label: 'Lift-off pile', desc: 'Scatter reversed: the top flyer peels off a pile on the table and flies up to fill the frame.',
      make(o) {
        const N = o.n, tr = 1.3 * o.speed, P = o.hold + tr, D = N * P;
        const rnd = i => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
        const pile = (i, r) => ({ dx: (rnd(i + 9) - 0.5) * 300, thT: 330 + (rnd(i + 21) - 0.5) * 120 - r * 3, lift: 1500 + r * 8, thB: (rnd(i) - 0.5) * 0.7, tiltX: 0.95, tiltY: 0, bow: 3 });
        function cards(t) {
          t = mod(t, D);
          const k = Math.floor(t / P), f = t - k * P, u = seg(f - o.hold, 0, tr), out = [];
          const down = eio(seg(u, 0, 0.55)), up = seg(u, 0.35, 1), ue = eio(up);
          for (let i = 0; i < N; i++) {
            const rank = mod(i - k, N);
            if (rank === 0) {   // on show, then settles back to the bottom of the pile
              const s = pile(i, N - 1), e = down, arc = Math.sin(Math.PI * e);
              out.push(card(i, { dx: lerp(0, s.dx, e), thT: lerp(-20, s.thT, e) - 200 * arc, lift: lerp(800, s.lift, e), thB: lerp(0, s.thB, e), tiltX: lerp(0, s.tiltX, e), bow: 6 + 30 * arc, flexT: 6 * arc, flexB: t * 3 }));
            } else if (rank === 1 && up > 0) {   // peels off the pile and flies to the camera
              const s = pile(i, 0), peel = eio(seg(up, 0, 0.35)), arc = Math.sin(Math.PI * ue);
              out.push(card(i, { dx: lerp(s.dx, 0, ue), thT: lerp(s.thT, -20, ue) - 220 * arc, lift: lerp(s.lift, 800, ue), thB: lerp(s.thB, 0, ue), tiltX: lerp(s.tiltX, 0, ue), bow: 4 + 60 * peel * (1 - ue) + 20 * arc, flexT: 8 * arc, flexB: t * 3 }));
            } else {
              const r = rank - 1 - (up > 0 ? 0 : 0), s = pile(i, Math.max(0, r));
              out.push(card(i, s));
            }
          }
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: i * P - tr * 0.4, b: (i + 1) * P - tr * 0.4, open: i * P }));
        return { N, D, per: P, start: 0, cards, subs: subsFrom(tt => mod(tt, P) > o.hold - 0.02), windows };
      },
    },

    vertflow: {
      label: 'Vertical coverflow', desc: 'Coverflow turned on its side: flyers scroll upward like a Reels or TikTok feed.',
      make(o) {
        const c = clock(o), N = o.n, FH = o.FH;
        function cards(t) {
          const p = c.pos(t), h = 1 / 240, vel = Math.abs(c.pos(t + h) - c.pos(t - h)) / (2 * h), out = [];
          for (let i = 0; i < N; i++) {
            const d = wrap(i - p, N), ad = Math.abs(d);
            if (ad > 3.2) continue;
            const sg = Math.sign(d), m = Math.min(ad, 1);
            out.push(card(i, {
              thT: -20 + sg * (m * FH * 0.62 + Math.max(0, ad - 1) * FH * 0.22), lift: 800 + m * 460 + Math.max(0, ad - 1) * 100,
              tiltX: -sg * m * 0.95, dx: 8 * Math.sin(t * 1.2 + i), bow: 4 + 10 * Math.min(1, vel), flexT: 3 * Math.min(1, vel), flexB: t * 2 + i, a: clamp((3.2 - ad) / 0.7) * (sg < 0 ? 1 - 0.8 * m : 1),
            }));
          }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },

    scatter: {
      label: 'Scatter pile', desc: 'Flyers tumble onto a table one by one, then get swept away.',
      make(o) {
        const N = o.n, drop = 0.8 * o.speed, P = o.hold + drop, D = N * P;
        const rnd = i => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
        function cards(t) {
          t = mod(t, D);
          const out = [], sweep = eio(seg(t, D - 0.7 * o.speed, D - 0.02));
          for (let i = 0; i < N; i++) {
            const t0 = i * P, u = seg(t, t0, t0 + drop);
            if (u <= 0) continue;
            const e = eio(u), land = 1 - Math.abs(Math.sin(Math.PI * Math.min(1, u * 1.6))) * (1 - u) * 0.25;
            const ang = (rnd(i) - 0.5) * 0.5, ox = (rnd(i + 9) - 0.5) * 260, oy = (rnd(i + 21) - 0.5) * 180;
            out.push(card(i, {
              dx: ox + (1 - e) * (rnd(i + 3) - 0.5) * 900 + sweep * (1400 + i * 60), thT: oy - (1 - e) * 1600, lift: 800 - i * 4 - 300 * (1 - e) * land,
              thB: ang + (1 - e) * (rnd(i + 5) - 0.5) * 2.2 + sweep * 0.4, tiltX: (1 - e) * 0.7, tiltY: (1 - e) * (rnd(i + 7) - 0.5) * 0.8,
              bow: 6 + 20 * (1 - e), flexT: 6 * Math.sin(Math.PI * u), flexB: t * 3 + i, a: 1 - seg(sweep, 0.7, 1),
            }));
          }
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: i * P, b: (i + 1) * P, open: i * P + drop }));
        return { N, D, per: P, start: -0.05, cards, subs: subsFrom(tt => { tt = mod(tt, D); return mod(tt, P) < drop + 0.02 || tt > D - 0.75 * o.speed; }), windows };
      },
    },
    /* ---------- set three ---------- */
    cube: {
      label: 'Cube spin', isNew: 1, desc: 'Flyers on the sides of a solid box that turns to the next face, edge to edge.',
      make(o) {
        const c = clock(o), N = o.n;
        function cards(t) {
          const p = c.pos(t), out = [], f = p - Math.floor(p), back = 330 * Math.sin(Math.PI * f), wob = 0.05 * Math.sin(6.2832 * t / c.D * Math.round(c.D / 6));
          for (let i = 0; i < N; i++) { const d = wrap(i - p, N); if (Math.abs(d) > 1.35) continue; const y = d * Math.PI / 2; if (Math.cos(y) < -0.35) continue; out.push(card(i, { thT: -20, lift: 800 + back, bow: 0, cr: 6, cam: [-0.09 * Math.sin(Math.PI * f) + wob * 0.5, -y + wob, 0, -20, 800 + back + FW / 2], gloss: 0.6 })); }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },
    slot: {
      label: 'Slot machine', isNew: 1, desc: 'A drum of flyers whirls past in a blur, then clicks to a stop on the next one.',
      make(o) {
        const N = o.n, FH = o.FH, tr = 1.75 * o.speed, P = o.hold + tr, D = P * N, st = Math.PI / 4, R = FH * 1.07 / 2 / Math.tan(st / 2);
        const spin = u => u <= 0 ? 0 : u >= 1 ? 1 : u < 0.72 ? 1.028 * (1 - Math.pow(1 - Math.pow(u / 0.72, 1.35), 2.4)) : 1.028 - 0.028 * eio((u - 0.72) / 0.28); // fast start, small overshoot, click back
        const turns = N < 6 ? 2 * N + 1 : N + 1, pos = t => { t = mod(t, D); const k = Math.floor(t / P); return k * turns + turns * spin((t - k * P - o.hold) / tr); };
        function cards(t) {
          const p = pos(t), h = 1 / 240, dp = mod(pos(t + h) - pos(t - h) + 0.5, turns * N) - 0.5, vel = Math.min(1, Math.abs(dp) / (2 * h) / 12), out = [], b = Math.floor(p + 0.5);
          for (let k = -2; k <= 2; k++) { const d = b + k - p, a = d * st; out.push(card(mod(b + k, N), { thT: -20, lift: 800 + 160 * vel, bow: 0, cam: [a, 0, 0, -20, 800 + 160 * vel + R], a: clamp((1.9 - Math.abs(d)) / 0.5) })); }
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: mod(i * P - tr * 0.3, D), b: mod(i * P - tr * 0.3, D) + P, open: i * P }));
        return { N, D, per: P, start: -tr * 0.4, cards, subs: (t, fps, n) => { const f = mod(t, P); return f > o.hold - 0.02 && f < o.hold + tr * 0.75 ? Array.from({ length: n + 4 }, (_, k) => t + (k / (n + 4)) * 0.9 / fps) : [t]; }, windows };
      },
    },
    blinds: {
      label: 'Shutter blinds', isNew: 1, desc: 'The flyer is cut into slats that turn like window blinds and become the next flyer.',
      make(o) {
        const N = o.n, FH = o.FH, S = 8, tr = 1.5 * o.speed, P = o.hold + tr, D = P * N;
        function cards(t) {
          t = mod(t, D); const k = Math.floor(t / P), f = t - k * P - o.hold, i = k % N, j = (k + 1) % N; if (f <= 0) return [card(i, { thT: -20, bow: 0 })];
          const out = []; for (let s = 0; s < S; s++) {
            const q = k % 2 ? S - 1 - s : s, u = eio(seg(f, q * tr * 0.055, q * tr * 0.055 + tr * 0.6)), b = { thT: -20 + ((s + 0.5) / S - 0.5) * FH, sy: 1 / S, sx: 1, crop: [0, s / S, 1, 1 / S], slice: 1, bow: 0, lift: 800 - 40 * Math.sin(Math.PI * u) };
            out.push(u < 0.5 ? card(i, { ...b, tiltX: Math.PI * u }) : card(j, { ...b, tiltX: -Math.PI * (1 - u) }));
          } return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: mod(i * P - tr * 0.5, D), b: mod(i * P - tr * 0.5, D) + P, open: i * P }));
        return { N, D, per: P, start: -tr * 0.5, cards, subs: subsFrom(tt => mod(tt, P) > o.hold - 0.02), windows };
      },
    },
    doors: {
      label: 'Double doors', isNew: 1, desc: 'The flyer splits down the middle and swings open like doors onto the next.',
      make(o) {
        const N = o.n, tr = 1.5 * o.speed, P = o.hold + tr, D = P * N;
        function cards(t) {
          t = mod(t, D); const k = Math.floor(t / P), u = seg(t - k * P - o.hold, 0, tr), i = k % N, j = (k + 1) % N; if (u <= 0) return [card(i, { thT: -20, bow: 0 })];
          const w = seg(u, 0, 0.86), a = 2.05 * eio(w), n = eio(seg(u, 0.12, 1)), out = [card(j, { thT: -20 + 26 * (1 - n), lift: lerp(1420, 800, n), bow: 0, a: clamp(u * 5) })];
          for (const sd of [-1, 1]) out.push(card(i, { dx: sd * FW / 4, thT: -20, lift: 796, sx: 0.5, sy: 1, crop: [sd < 0 ? 0 : 0.5, 0, 0.5, 1], slice: 1, bow: 0, bk: 1, cam: [0, sd * a, sd * FW / 2, -20, 796], a: 1 - seg(w, 0.62, 1) }));
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: mod(i * P - tr * 0.6, D), b: mod(i * P - tr * 0.6, D) + P, open: i * P }));
        return { N, D, per: P, start: -tr * 0.5, cards, subs: subsFrom(tt => mod(tt, P) > o.hold - 0.02), windows };
      },
    },
    splitflap: {
      label: 'Split-flap board', isNew: 1, desc: 'Like an old airport board: the top half snaps down and the next flyer is there.',
      make(o) {
        const N = o.n, FH = o.FH, tr = 0.95 * o.speed, P = o.hold + tr, D = P * N, mid = -20, half = (i, top, x) => card(i, Object.assign({ thT: mid + (top ? -1 : 1) * FH / 4, sx: 1, sy: 0.5, crop: [0, top ? 0 : 0.5, 1, 0.5], slice: 1, bow: 0 }, x));
        function cards(t) {
          t = mod(t, D); const k = Math.floor(t / P), u = seg(t - k * P - o.hold, 0, tr), i = k % N, j = (k + 1) % N; if (u <= 0) return [card(i, { thT: mid, bow: 0 })];
          const f = u < 0.68 ? Math.pow(u / 0.68, 2.1) : 1 - 0.07 * Math.sin(Math.PI * (u - 0.68) / 0.32) * (1 - (u - 0.68) / 0.32), a = Math.PI * f; // falls like a real flap, then a tiny bounce
          const out = [half(j, true, { lift: 806 }), half(i, false, { lift: 806 })];
          if (a < Math.PI / 2) out.push(half(i, true, { lift: 800, cam: [a, 0, 0, mid, 800] })); else out.push(half(j, false, { lift: 800, cam: [a - Math.PI, 0, 0, mid, 800] }));
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: mod(i * P - tr * 0.4, D), b: mod(i * P - tr * 0.4, D) + P, open: i * P }));
        return { N, D, per: P, start: -tr * 0.5, cards, subs: subsFrom(tt => mod(tt, P) > o.hold - 0.02), windows };
      },
    },
    burst: {
      label: 'Tile burst', isNew: 1, desc: 'The flyer bursts into tiles that tumble through the air and land as the next one.',
      make(o) {
        const N = o.n, FH = o.FH, X = 4, Y = 5, tr = 1.9 * o.speed, P = o.hold + tr, D = P * N, rnd = i => { const x = Math.sin(i * 78.233 + 1.7) * 43758.5453; return x - Math.floor(x); };
        function cards(t) {
          t = mod(t, D); const k = Math.floor(t / P), f = t - k * P - o.hold, i = k % N, j = (k + 1) % N; if (f <= 0) return [card(i, { thT: -20, bow: 0 })];
          const out = []; for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
            const id = y * X + x + k * 31, d = Math.hypot(x - 1.5, y - 2) / 3 * 0.16, u = eio(seg(f / tr, d, d + 0.82)), s = Math.sin(Math.PI * u), cx = ((x + 0.5) / X - 0.5) * FW, cy = ((y + 0.5) / Y - 0.5) * FH, axis = rnd(id) < 0.5;
            const b = { dx: cx * (1 + 0.62 * s) + (rnd(id + 3) - 0.5) * 260 * s, thT: -20 + cy * (1 + 0.5 * s) + (rnd(id + 5) - 0.5) * 220 * s, lift: 800 + (rnd(id + 7) - 0.35) * 620 * s, thB: (rnd(id + 9) - 0.5) * 1.5 * s, sx: 1 / X, sy: 1 / Y, crop: [x / X, y / Y, 1 / X, 1 / Y], slice: 1, bow: 0 }, dir = rnd(id + 11) < 0.5 ? 1 : -1, a = u < 0.5 ? Math.PI * u : -Math.PI * (1 - u);
            out.push(card(u < 0.5 ? i : j, { ...b, [axis ? 'tiltX' : 'tiltY']: a * dir }));
          } return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: mod(i * P - tr * 0.5, D), b: mod(i * P - tr * 0.5, D) + P, open: i * P }));
        return { N, D, per: P, start: -tr * 0.5, cards, subs: subsFrom(tt => mod(tt, P) > o.hold - 0.02), windows };
      },
    },
    helix: {
      label: 'Helix tower', isNew: 1, desc: 'A spiral staircase of flyers winding round a tower while the camera climbs it.',
      make(o) {
        const c = clock(o), N = o.n, FH = o.FH, R = 980, st = 1.02;
        function cards(t) {
          const p = c.pos(t), out = [];
          for (let i = 0; i < N; i++) for (const w of N < 9 ? [-N, 0, N] : [0]) { const d = wrap(i - p, N) + w, ad = Math.abs(d); if (ad > 4.4) continue; const y = d * st, m = Math.min(1, ad); out.push(card(i, { thT: -20 - d * FH * 0.36, lift: 800 + 120 * m, sx: 1 - 0.34 * m, sy: 1 - 0.34 * m, crs: 1 - 0.34 * m, bow: -26 * m, bk: 1, cam: [0.06 * Math.sin(p * 2.1), -y, 0, -20, 800 + 120 * m + R], a: clamp((4.4 - ad) / 1.2) })); }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },
    clothesline: {
      label: 'Hanging swing', isNew: 1, desc: 'Flyers hang by the top edge and swing with real weight each time they move along.',
      make(o) {
        const c = clock(o), N = o.n, FH = o.FH, W = FW * 1.05;
        // swing: leans back while the line is pulled, then rocks to rest
        const swing = (t, i) => { const f = mod(t, c.P) - o.hold, u = f / c.tr, tail = f > 0 ? f - c.tr : f + o.hold, pull = u > 0 && u < 1 ? -0.3 * Math.sin(Math.PI * u) * (u < 0.55 ? 1 : 1 - (u - 0.55) * 1.6) : 0, rock = tail >= 0 ? 0.19 * Math.exp(-1.7 * tail) * Math.sin(6.1 * tail) : 0; return pull + rock * (1 + 0.16 * Math.sin(i * 2.1)); };
        function cards(t) {
          const p = c.pos(t), out = [];
          for (let i = 0; i < N; i++) { const d = wrap(i - p, N), ad = Math.abs(d); if (ad > 1.9) continue; const a = swing(t, i), h = FH / 2, top = -20 - h + 34 * Math.min(1.6, ad * ad) * -1; out.push(card(i, { dx: d * W - Math.sin(-a) * h * -1, thT: top + Math.cos(a) * h, thB: -a, lift: 800 + 130 * Math.min(1, ad), tiltY: a * 0.5, bow: 6 + 26 * Math.abs(a), flexT: 10 * Math.abs(a) * 3, flexB: t * 3 + i })); }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },
    domino: {
      label: 'Domino fall', isNew: 1, desc: 'Flyers stand in a line; the front one topples forward and the next is right behind.',
      make(o) {
        const N = o.n, FH = o.FH, tr = 1.35 * o.speed, P = o.hold + tr, D = P * N, foot = -20 + FH / 2;
        function cards(t) {
          t = mod(t, D); const k = Math.floor(t / P), u = seg(t - k * P - o.hold, 0, tr), fall = Math.pow(seg(u, 0, 0.72), 2.3), step = eio(seg(u, 0.24, 1)), out = [];
          for (let r = Math.min(N - 1, 5); r >= 0; r--) { const i = mod(k + r, N), d = r - step; if (r === 0) { out.push(card(i, { thT: -20, lift: 800, bow: 2, bk: 1, cam: [1.6 * fall, 0, 0, foot, 800], a: 1 - seg(u, 0.52, 0.7) })); continue; }
            const nud = 0.05 * Math.exp(-7 * Math.max(0, u - 0.5)) * Math.sin(20 * Math.max(0, u - 0.5)); out.push(card(i, { dx: d * 150, thT: -20 - d * 205, lift: 800 + d * 330, bow: 2, cam: [nud, 0, 0, foot - d * 205, 800 + d * 330], a: clamp(Math.min(N - 1, 5) - d) })); }
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: mod(i * P - tr * 0.5, D), b: mod(i * P - tr * 0.5, D) + P, open: i * P }));
        return { N, D, per: P, start: -tr * 0.5, cards, subs: subsFrom(tt => mod(tt, P) > o.hold - 0.02), windows };
      },
    },
    orbit: {
      label: 'Orbit', isNew: 1, desc: 'One flyer in the middle while the others circle it like moons, swapping in one by one.',
      make(o) {
        const c = clock(o), N = o.n, FH = o.FH, M = Math.min(N - 1, 7), turn = Math.max(1, Math.round(c.D / 16));
        const moon = (q, t) => { const a = 6.2832 * (q / M + turn * t / c.D * 1), z = Math.sin(a); return { dx: Math.cos(a) * 880, thT: -20 + z * -430 - Math.cos(a) * 120, lift: 1010 + 340 * z, sx: 0.32, sy: 0.32, crs: 0.32, thB: 0.1 * Math.cos(a), tiltY: -0.5 * Math.cos(a), bow: 0 }; };
        const mix = (a, b, k) => { const r = {}; for (const f of ['dx', 'thT', 'lift', 'sx', 'sy', 'crs', 'thB', 'tiltY', 'bow']) r[f] = lerp(a[f], b[f], k); return r; };
        const hub = { dx: 0, thT: -20, lift: 800, sx: 0.86, sy: 0.86, crs: 0.86, thB: 0, tiltY: 0, bow: 4 };
        function cards(t) {
          const p = c.pos(t), k = Math.floor(p + 1e-6), u = p - k, out = [];
          for (let r = 0; r < Math.min(N, M + 2); r++) { const i = mod(k + r, N); // 0 is in the middle, 1 comes in next
            let s, a = 1; if (r === 0) { const w = eio(seg(u, 0, 0.78)); s = mix(hub, moon(M - u, t), w); s.lift += 260 * Math.sin(Math.PI * w); if (N > M + 1) a = 1 - seg(u, 0.7, 1); } else if (r === 1) { const w = eio(seg(u, 0.24, 1)); s = mix(moon(-u * 0.35, t), hub, w); s.lift -= 190 * Math.sin(Math.PI * w); s.tiltY += 0.7 * Math.sin(Math.PI * w); } else { const q = r - 1 - u; if (r === M + 1) a = seg(u, 0.4, 1); s = moon(q, t); }
            out.push(card(i, { ...s, a })); }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },
    silk: {
      label: 'Silk flag', isNew: 1, desc: 'The flyer ripples like cloth in the wind, then is whipped away as the next flows in.',
      make(o) {
        const N = o.n, tr = 1.7 * o.speed, P = o.hold + tr, D = P * N, w = x => 6.2832 * Math.round(D * x / 6.2832) / D;
        function cards(t) {
          t = mod(t, D); const k = Math.floor(t / P), u = seg(t - k * P - o.hold, 0, tr), i = k % N, j = (k + 1) % N, a = w(2.6), out = [], idle = 24 + 8 * Math.sin(w(0.9) * t);
          if (u < 1) { const e = Math.pow(seg(u, 0, 0.8), 2.2); out.push(card(i, { dx: -1750 * e, thT: -20 - 150 * Math.sin(Math.PI * e * 0.9), lift: 800 - 170 * Math.sin(Math.PI * Math.min(1, e * 1.2)), thB: -0.34 * e, tiltY: 0.12 * Math.sin(a * 0.5 * t) * (1 - e) - 0.75 * e, bow: 8 + 60 * Math.sin(Math.PI * e), flexT: idle + 95 * Math.sin(Math.PI * Math.min(1, e * 1.3)), flexB: -a * t })); }
          if (u > 0.1) { const e = eio(seg(u, 0.14, 1)); out.push(card(j, { dx: 1650 * (1 - e), thT: -20 + 110 * Math.sin(Math.PI * e), lift: 800 + 260 * (1 - e), thB: 0.24 * (1 - e), tiltY: 0.7 * (1 - e) + 0.12 * Math.sin(a * 0.5 * t) * e, bow: 8 + 40 * (1 - e), flexT: idle + 80 * (1 - e), flexB: -a * t })); }
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: mod(i * P - tr * 0.5, D), b: mod(i * P - tr * 0.5, D) + P, open: i * P }));
        return { N, D, per: P, start: -tr * 0.4, cards, subs: subsFrom(tt => mod(tt, P) > o.hold - 0.02), windows };
      },
    },
    whip: {
      label: 'Whip pan', isNew: 1, desc: 'Fast camera whips with real motion blur and a little overshoot, made for quick cuts.',
      make(o) {
        const N = o.n, FH = o.FH, tr = 0.62 * o.speed, P = o.hold + tr, D = P * N, q = u => { if (u <= 0) return 0; if (u >= 1) return 1; const e = u < 0.62 ? Math.pow(u / 0.62, 2.6) / 2 + (1 - Math.pow(1 - u / 0.62, 2.6)) / 2 : 1; return u < 0.62 ? e * 1.045 : 1 + 0.045 * Math.cos(Math.PI * (u - 0.62) / 0.38 / 2) * (1 - (u - 0.62) / 0.38); };
        const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
        function cards(t) {
          t = mod(t, D); const k = Math.floor(t / P), f = t - k * P - o.hold, u = q(f / tr), z = f < 0 ? (f + o.hold) / o.hold : 1, [x, y] = DIR[k % 4], out = [], i = k % N, j = (k + 1) % N, W = FW * 2.1, H = FH * 1.75, gone = 1 - seg(u, 0.74, 0.98), push = 26 * z;
          out.push(card(i, { dx: -x * u * W, thT: -20 - y * u * H, lift: 800 - push * (1 - Math.min(1, u)), thB: 0.05 * x * Math.sin(Math.PI * Math.min(1, u)), bow: 2, a: gone }));
          if (f > 0) out.push(card(j, { dx: x * (1 - u) * W, thT: -20 + y * (1 - u) * H, lift: 800, thB: 0.05 * x * Math.sin(Math.PI * Math.min(1, u)), bow: 2 }));
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: mod(i * P - tr * 0.4, D), b: mod(i * P - tr * 0.4, D) + P, open: i * P }));
        return { N, D, per: P, start: -tr * 0.4, cards, subs: (tt, fps, n) => mod(tt, P) > o.hold - 0.02 ? Array.from({ length: n + 6 }, (_, k) => tt + (k / (n + 6)) * 1.0 / fps) : [tt], windows };
      },
    },
    stairs: {
      label: 'Staircase', isNew: 1, desc: 'Flyers climb away like steps and the camera walks up them one at a time.',
      make(o) {
        const c = clock(o), N = o.n;
        function cards(t) {
          const p = c.pos(t), f = p - Math.floor(p), hop = 40 * Math.sin(Math.PI * f), out = [];
          for (let i = 0; i < N; i++) { let d = mod(i - p, N); if (d > N - 1.05) d -= N; if (d > 5.4 || d < -1.02) continue; const m = Math.max(0, d), s = d < 0 ? -d : 0; out.push(card(i, { dx: m * 470 - s * 900, thT: -20 - m * 330 + s * 1150 + hop * 0.6, lift: 800 + m * 430 - s * 330, tiltY: -0.42 * Math.min(1, m) + 0.3 * s, tiltX: 0.05 * Math.min(1, m), bow: 5, a: clamp((5.4 - d) / 1) * (1 - seg(s, 0.55, 1)) })); }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },
    popup: {
      label: 'Pop-up book', isNew: 1, desc: 'Flyers lie flat on the floor and spring up on their feet as the camera reaches them.',
      make(o) {
        const c = clock(o), N = o.n, FH = o.FH, foot = -20 + FH / 2, flat = 1.5;
        function cards(t) {
          const p = c.pos(t), h = 1 / 240, out = [];
          for (let i = 0; i < N; i++) { let d = mod(i - p, N); if (d > N - 1.4) d -= N; if (d > 3.6 || d < -1.35) continue;
            const up = d > 0 ? clamp(1 - d) : clamp(1 + d * 1.25), e = up <= 0 ? 0 : up >= 1 ? 1 : 1 - Math.cos(up * Math.PI * 0.5) * (1 - up) * (1 + 0.6 * Math.sin(up * 7)), z = 800 + d * (d > 0 ? 520 : 300), sd = i % 2 ? 1 : -1, x = d > 0 ? sd * 640 * Math.min(1, d) + sd * 130 * Math.max(0, d - 1) : 0;
            out.push(card(i, { dx: x, thT: -20, lift: z, bow: 3, bk: 1, cam: [flat * (1 - e) * (d < 0 ? 1.06 : -0.94), 0, 0, foot, z], a: clamp((3.6 - d) / 0.8) * (d < 0 ? 1 - seg(-d, 0.5, 0.72) : 1) })); }
          return out;
        }
        return { N, D: c.D, per: c.P, start: -c.tr * 0.5, cards, subs: subsFrom(c.moving), windows: c.windows };
      },
    },
    origami: {
      label: 'Origami unfold', isNew: 1, desc: 'The next flyer arrives folded into a small square and opens in two crisp folds.',
      make(o) {
        const N = o.n, FH = o.FH, tr = 2.0 * o.speed, P = o.hold + tr, D = P * N, piece = (i, x0, y0, w, h, ox, oy, z, extra) => card(i, Object.assign({ dx: (x0 + w / 2 - 0.5) * FW + ox, thT: -20 + (y0 + h / 2 - 0.5) * FH + oy, sx: w, sy: h, crop: [x0, y0, w, h], slice: 1, lift: z, bow: 0, bk: 1 }, extra));
        function cards(t) {
          t = mod(t, D); const k = Math.floor(t / P), u = seg(t - k * P - o.hold, 0, tr), i = k % N, j = (k + 1) % N; if (u <= 0) return [card(i, { thT: -20, bow: 0 })];
          const out = [], go = eio(seg(u, 0, 0.42)), inn = eio(seg(u, 0.1, 0.42)), A = eio(seg(u, 0.36, 0.68)), B = eio(seg(u, 0.64, 1));
          if (go < 1) out.push(card(i, { thT: -20 + 40 * go, lift: 800 + 900 * go, thB: -0.12 * go, bow: 0, a: 1 - seg(go, 0.45, 1) }));
          if (inn <= 0) return out;
          const ox = FW / 4 * (1 - A), oy = FH / 4 * (1 - B) - 900 * (1 - inn) * 0, z = 800 - 240 * (1 - inn) - 60 * Math.sin(Math.PI * A) * 0, sp = { a: clamp(inn * 3), }, ty = (1 - inn) * 760;
          // left column, then the right column opens from behind it, then the lower half drops down
          const top = A >= 1 ? [piece(j, 0, 0, 1, 0.5, 0, oy, z, sp)] : [piece(j, 0, 0, 0.5, 0.5, ox, oy + ty, z, sp), piece(j, 0.5, 0, 0.5, 0.5, ox, oy + ty, z + 2, { ...sp, cam: [0, -Math.PI * (1 - A), ox, -20, z + 2] })];
          out.push(...top); if (B > 0) { if (B >= 1) return [card(j, { thT: -20, bow: 0 })]; out.push(piece(j, 0, 0.5, 1, 0.5, 0, oy, z + 1, { cam: [Math.PI * (1 - B), 0, 0, -20 + oy, z + 1] })); }
          return out;
        }
        const windows = Array.from({ length: N }, (_, i) => ({ i, a: mod(i * P - tr * 0.5, D), b: mod(i * P - tr * 0.5, D) + P, open: i * P }));
        return { N, D, per: P, start: -tr * 0.4, cards, subs: subsFrom(tt => mod(tt, P) > o.hold - 0.02), windows };
      },
    },
  };

  function make(name, o) {
    const S = LIST[name] || LIST.ring;
    const r = S.make(o);
    r.style = LIST[name] ? name : 'ring';
    return r;
  }
  return { LIST, make, kit: { card, clock, wrap, lerp, mod, clamp, subsFrom, eio, seg, FW } };
})();
