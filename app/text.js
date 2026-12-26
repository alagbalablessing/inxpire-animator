// Text layers: animated type. Every animation is a small recipe that says how one piece (a letter, word or line) differs
// from its resting place, so ins, outs and loops mix freely. Loops run a whole number of times, so the video joins up.
const TextFX = (() => {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2;
  const eio = x => x * x * x * (x * (6 * x - 15) + 10), oc = x => 1 - (1 - x) ** 3, ic = x => x * x * x, ox = x => x >= 1 ? 1 : (1 - Math.pow(2, -10 * x)) / 0.9990234375, ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const spr = (dt, w = 14, z = 0.52) => { if (dt <= 0) return 0; const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * dt) * (Math.cos(wd * dt) + (z * w / wd) * Math.sin(wd * dt)); };
  const bnc = x => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; };
  const rnd = i => { const q = Math.sin(i * 91.7 + 13.1) * 43758.5453; return q - Math.floor(q); };
  const hasFilter = (() => { try { const c = document.createElement('canvas').getContext('2d'); c.filter = 'blur(2px)'; return c.filter === 'blur(2px)'; } catch (e) { return false; } })();

  // unit: what moves on its own. d, g: a good length and gap. f(p: 0 to 1, dt: seconds since it began, i) gives the difference, in letter heights.
  const IN = {
    none: { label: 'None', unit: 'line', d: 0.5, g: 0 },
    lineUp: { label: 'Line reveal', unit: 'line', d: 0.8, g: 0.12, clip: 1, f: p => ({ dy: (1 - ox(p)) * 1.25 }) },
    wordUp: { label: 'Word rise', unit: 'word', d: 0.7, g: 0.07, clip: 1, f: (p, dt) => ({ dy: (1 - spr(dt, 13, 0.7)) * 1.2, r: (1 - oc(p)) * 5 }) },
    rise: { label: 'Letter rise', unit: 'char', d: 0.6, g: 0.03, clip: 1, f: p => ({ dy: (1 - ox(p)) * 1.2 }) },
    softWords: { label: 'Soft words', unit: 'word', d: 0.8, g: 0.09, f: p => { const e = oc(p); return { dy: (1 - e) * 0.32, a: e, bl: (1 - e) * 0.2 }; } },
    blurIn: { label: 'Focus', unit: 'line', d: 0.9, g: 0.14, f: p => { const e = oc(p); return { s: 1.08 - 0.08 * e, a: e, bl: (1 - e) * 0.24 }; } },
    fade: { label: 'Letter fade', unit: 'char', d: 0.6, g: 0.03, ord: 'rand', f: p => ({ a: ss(p) }) },
    wordPop: { label: 'Word pop', unit: 'word', d: 0.55, g: 0.11, f: (p, dt) => ({ s: lerp(0.3, 1, spr(dt, 16, 0.5)), a: clamp(p * 4) }) },
    letterPop: { label: 'Letter pop', unit: 'char', d: 0.55, g: 0.035, f: (p, dt) => ({ s: lerp(0.1, 1, spr(dt, 17, 0.45)), a: clamp(p * 5) }) },
    stomp: { label: 'Stomp', unit: 'word', d: 0.5, g: 0.16, f: (p, dt) => ({ s: lerp(2.1, 1, spr(dt, 18, 0.62)), a: clamp(p * 4), bl: (1 - oc(clamp(p * 1.7))) * 0.16 }) },
    zoomPunch: { label: 'Zoom punch', unit: 'block', d: 0.7, g: 0, f: p => { const e = ox(p); return { s: 5 - 4 * e, a: clamp(p * 4), bl: (1 - e) * 0.1 }; } },
    bounce: { label: 'Drop and bounce', unit: 'char', d: 0.9, g: 0.045, f: (p, dt, i, ch, li) => ({ dy: -(1 - bnc(p)) * (li ? 0.95 : 1.5), a: clamp(p * 5) }) },
    elastic: { label: 'Elastic', unit: 'char', d: 0.9, g: 0.03, f: (p, dt) => { const v = spr(dt, 18, 0.24); return { sy: Math.max(0.02, v), sx: 1 + (1 - v) * 0.35, dy: (1 - v) * 0.35, a: clamp(p * 7) }; } },
    flipUp: { label: 'Flip up', unit: 'char', d: 0.7, g: 0.035, f: (p, dt) => { const a = (1 - spr(dt, 12, 0.6)) * 1.6; return { sy: Math.max(0.01, Math.cos(a)), dy: Math.sin(a) * 0.35, a: clamp(p * 5) }; } },
    tumble: { label: 'Tumble', unit: 'char', d: 0.8, g: 0.04, f: (p, dt, i) => { const v = spr(dt, 12, 0.6); return { r: (1 - v) * (i % 2 ? 70 : -70), dy: (1 - v) * -0.7, a: clamp(p * 4) }; } },
    skewSlide: { label: 'Whip in', unit: 'word', d: 0.7, g: 0.07, f: p => { const e = ox(p); return { dx: -(1 - e) * 2.6, sk: -(1 - e) * 0.6, a: clamp(p * 3), bl: (1 - e) * 0.12 }; } },
    trackIn: { label: 'Close in', unit: 'block', d: 1.2, g: 0, spread: p => 1 + (1 - oc(p)) * 0.8, f: p => ({ a: ss(p * 1.2), bl: (1 - oc(p)) * 0.08 }) },
    trackOut: { label: 'Spread out', unit: 'block', d: 1.1, g: 0, spread: p => 0.55 + 0.45 * oc(p), f: p => ({ a: ss(p * 1.6), s: 0.92 + 0.08 * oc(p) }) },
    typewriter: { label: 'Typewriter', unit: 'char', d: 0.05, g: 0.055, type: 1, f: p => ({ a: p > 0 ? 1 : 0 }) },
    decode: { label: 'Decode', unit: 'char', d: 0.55, g: 0.035, f: (p, dt, i, ch) => ({ a: p > 0 ? 1 : 0, ch: p < 1 ? '#%&ABCDEFGHKMNRSXZ0123456789'[Math.floor(rnd(Math.floor(dt * 22) + i * 7) * 28)] || ch : ch }) },
    wipe: { label: 'Box sweep', unit: 'line', d: 0.9, g: 0.12, sweep: 1, f: () => ({}) },
    marker: { label: 'Marker', unit: 'line', d: 0.8, g: 0.14, mark: 1, f: p => ({ a: ss(clamp(p * 3)) }) },
    glitchIn: { label: 'Glitch in', unit: 'line', d: 0.55, g: 0.08, glitch: 1, f: (p, dt, i) => ({ dx: p < 1 ? (rnd(Math.floor(dt * 22) + i * 5) - 0.5) * (1 - p) * 0.9 : 0, a: p < 0.3 && rnd(Math.floor(dt * 22) + 3) < 0.35 ? 0 : clamp(p * 5) }) },
    countUp: { label: 'Count up', unit: 'block', d: 1.4, g: 0, count: 1, f: p => ({ a: clamp(p * 4) }) },
    echo: { label: 'Echo stack', unit: 'block', d: 0.8, g: 0, hide: 1, echo: 1, f: p => ({ dx: -0.5 * (1 - eio(p)), a: clamp(p * 5) }) },
  };
  const OUT = {
    none: { label: 'Stay', unit: 'line' },
    fade: { label: 'Fade', unit: 'line', f: q => ({ a: 1 - ss(q) }) },
    blur: { label: 'Blur away', unit: 'word', f: q => ({ a: 1 - ss(q), bl: ic(q) * 0.22, dy: -ic(q) * 0.25 }) },
    up: { label: 'Slide up', unit: 'line', clip: 1, f: q => ({ dy: -ic(q) * 1.3 }) },
    fall: { label: 'Fall', unit: 'char', f: (q, i) => ({ dy: ic(q) * 1.9, r: q * (rnd(i) - 0.5) * 70, a: 1 - ss(clamp(q * 1.6 - 0.6)) }) },
    shrink: { label: 'Shrink', unit: 'word', f: q => ({ s: Math.max(0.01, 1 - ic(q)), a: 1 - ss(clamp(q * 2 - 1)) }) },
    zoom: { label: 'Zoom past', unit: 'block', f: q => ({ s: 1 + ic(q) * 3.2, a: 1 - ss(q), bl: ic(q) * 0.1 }) },
    whip: { label: 'Whip out', unit: 'line', f: q => ({ dx: ic(q) * 5, sk: ic(q) * -0.5, a: 1 - ss(clamp(q * 1.5 - 0.5)), bl: ic(q) * 0.1 }) },
    del: { label: 'Delete', unit: 'char', back: 1, f: q => ({ a: q > 0 ? 0 : 1 }) },
    reverse: { label: 'Play in backwards', unit: 'line' },
  };
  const LOOP = { none: 'None', float: 'Float', pulse: 'Breathe', beat: 'Heartbeat', wave: 'Wave', jump: 'Word hop', wiggle: 'Wiggle', swing: 'Swing', shimmer: 'Shine', flow: 'Colour flow', flicker: 'Neon flicker', glitch: 'Glitch', ripple: 'Ripple', bob: 'Bob', rock: 'Rock', flips: 'Flip in turn', karaoke: 'Karaoke', grow: 'Slow push in', shake: 'Shake', stretch: 'Stretch wave', space: 'Breathing space', fadewave: 'Fade wave', blink: 'Blink', spinturn: 'Spin in turn', popturn: 'Pop in turn', sway: 'Side to side', drift: 'Slow drift', bounce: 'Bouncing', hopturn: 'Hop in turn', crowd: 'Crowd wave', jelly: 'Jelly', twist: 'Twist wave', dance: 'Dance', squeeze: 'Squeeze wave', drip: 'Drip', flipover: 'Flip over in turn', blinkturn: 'Blink in turn', shiver: 'Shiver', tick: 'Tick tock', magnify: 'Magnifying glass', pullback: 'Slow pull back', bend: 'Bend' };
  // library moves are written as move.ease|unit|order and turned into recipes the first time they are used
  const UN = { c: 'char', w: 'word', l: 'line' }, made = {};
  const parse = k => { const [id, u = 'c', o = 'fwd'] = String(k).split('|'); return Moves.LIST[id] ? { m: Moves.LIST[id], u, o } : null; };
  function lib(k, out) { const key = (out ? '<' : '>') + k; if (key in made) return made[key]; const q = parse(k); if (!q) return made[key] = null; const M = q.m, unit = UN[q.u], len = M.len || M.E.len; return made[key] = { label: M.label, unit, gen: M, ord: q.o, clip: M.clip, d: +((unit === 'char' ? 0.75 : unit === 'word' ? 0.85 : 0.95) * len).toFixed(2), g: unit === 'char' ? 0.035 : unit === 'word' ? 0.09 : 0.14 }; }
  const inOf = k => IN[k] || lib(k, 0) || IN.none, outOf = k => OUT[k] || lib(k, 1) || OUT.none;

  function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, k) { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; }
  function font(l) { return `${l.italic ? 'italic ' : ''}${l.weight} ${l.size}px "${l.font}", "Plus Jakarta Sans", system-ui, sans-serif`; }

  // where every letter and word sits (block centred on 0,0)
  function layout(ctx, l, textOverride) {
    ctx.font = font(l); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    const raw = (textOverride !== undefined ? textOverride : l.text) || '', src = l.upper ? raw.toUpperCase() : raw, tr = l.track * l.size;
    const lines = src.split('\n').map(s => {
      const chars = []; for (let i = 0; i < s.length; i++) chars.push({ ch: s[i], x: ctx.measureText(s.slice(0, i)).width + i * tr });
      const w = s.length ? ctx.measureText(s).width + (s.length - 1) * tr : 0; for (let i = 0; i < chars.length; i++) chars[i].w = (i + 1 < chars.length ? chars[i + 1].x : w) - chars[i].x;
      const words = []; let ws = -1; for (let i = 0; i <= s.length; i++) { const sp = i === s.length || s[i] === ' '; if (!sp && ws < 0) ws = i; if (sp && ws >= 0) { words.push({ a: ws, b: i }); ws = -1; } }
      return { s, chars, words, w };
    });
    const maxW = Math.max(0, ...lines.map(L => L.w)), H = l.size * (0.95 + Math.max(0, lines.length - 1) * l.lh);
    lines.forEach((L, i) => { L.x0 = l.align === 'left' ? -maxW / 2 : l.align === 'right' ? maxW / 2 - L.w : -L.w / 2; L.by = -H / 2 + l.size * 0.80 + i * l.size * l.lh; });
    return { lines, maxW, H };
  }
  function countText(text, e) {
    return text.replace(/\d[\d.,]*/g, m => { const g = /,\d{3}(\D|$)/.test(m), clean = g ? m.replace(/,/g, '') : m.replace(',', '.'), end = /[.,]$/.test(m) ? m.slice(-1) : '', v = parseFloat(clean) * e, dec = (clean.replace(/[.,]$/, '').split('.')[1] || '').length; return (g ? Math.round(v).toLocaleString('en-US') : dec ? v.toFixed(dec).replace('.', m.includes(',') ? ',' : '.') : String(Math.round(v))) + end; });
  }
  const units = (S, kind) => { const o = []; let c = 0; S.lines.forEach((L, li) => { if (kind === 'line') { if (L.s.length) o.push({ L, li, a: 0, b: L.chars.length, c0: c }); } else if (kind === 'word') L.words.forEach(W => o.push({ L, li, a: W.a, b: W.b, c0: c })); else if (kind === 'char') L.chars.forEach((q, i) => { if (q.ch !== ' ') o.push({ L, li, a: i, b: i + 1, c0: c }); }); c += L.chars.length; }); return o; };
  const rank = Moves.rank;

  // draws the layer centred at (0,0) in the current transform; returns its box
  function draw(ctx, l, t, k, D = 0) {
    const A = l.anim, size = l.size, I = inOf(A.in), O = A.out && A.out !== 'none' ? outOf(A.out) : null, amt = A.amt === undefined ? 1 : A.amt, od = A.outDur || 0.45, dur = Math.max(0.01, A.dur), w = f => D > 0 ? TAU * Math.max(1, Math.round(D * f)) / D : TAU * f;
    const outOn = O && t > A.outAt, back = outOn && A.out === 'reverse', bp0 = clamp((t - A.start) / dur), S = layout(ctx, l, I.count ? countText(l.text, oc(back ? 1 - clamp((t - A.outAt) / dur) : bp0)) : undefined);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; const a0 = ctx.globalAlpha;
    const Q = outOn && !back ? O : I, hop = (A.loop === 'jump' || A.loop === 'karaoke') && !outOn && t > (A.in === 'none' ? A.start : A.start + dur), kind = hop ? 'word' : Q.unit, U = kind === 'block' ? [null] : units(S, kind), n = U.length, gap = A.stagger || 0, tIn = A.in === 'none' ? A.start : A.start + dur + gap * Math.max(0, Moves.last(I.unit === 'block' ? 1 : I === Q ? n : units(S, I.unit).length, I.ord)), live = ss((t - tIn + 0.1) / 0.45), lp = A.loop;
    // the whole block, for loops that move everything
    let gx = 0, gy = 0, gs = 1, gr = 0, ga = 1; const gl = lp === 'glitch' && live > 0.9 && (t % 1.3) < 0.16;
    if (lp === 'float') gy = Math.sin(t * w(0.32)) * size * 0.07 * live; if (lp === 'pulse') gs = 1 + 0.035 * Math.sin(t * w(0.5)) * live; if (lp === 'swing') gr = Math.sin(t * w(0.4)) * 3 * live;
    if (lp === 'beat') { const u = (t * Math.max(1, Math.round((D || 1) * 1)) / (D || 1)) % 1; gs = 1 + 0.08 * live * (Math.exp(-Math.pow((u - 0.1) / 0.06, 2)) + 0.7 * Math.exp(-Math.pow((u - 0.3) / 0.06, 2))); }
    if (lp === 'flicker') { const f = Math.floor(t * 18); ga = live > 0.5 && rnd(f) < 0.1 ? 0.35 : live > 0.5 && rnd(f + 9) < 0.08 ? 0.7 : 1; } if (gl) gx = (rnd(Math.floor(t * 24)) - 0.5) * size * 0.14;
    if (lp === 'grow') gs = 1 + 0.05 * (1 - Math.cos(TAU * t / (D || 6))) * live; if (lp === 'shake') { const u = (t * Math.max(1, Math.round((D || 2) * 0.55)) / (D || 2)) % 1, e = Math.exp(-u * 9) * live; gx = Math.sin(t * 95) * size * 0.07 * e; gr = Math.sin(t * 71) * 2.4 * e; } if (lp === 'sway') gx = Math.sin(t * w(0.4)) * size * 0.16 * live; if (lp === 'drift') { gx = Math.sin(t * w(0.22)) * size * 0.1 * live; gy = Math.cos(t * w(0.44)) * size * 0.05 * live; } if (lp === 'bounce') gy = -Math.abs(Math.sin(t * w(0.8))) * size * 0.2 * live; if (lp === 'tick') gr = 4.5 * Math.tanh(Math.sin(t * w(0.6)) * 5) * live; if (lp === 'pullback') gs = 1 - 0.05 * (1 - Math.cos(TAU * t / (D || 6))) * live; if (lp === 'blink') ga = 1 - 0.75 * live * ss((Math.sin(t * w(0.7)) - 0.35) / 0.5);
    ctx.save(); if (gx || gy) ctx.translate(gx, gy); if (gs !== 1) ctx.scale(gs, gs); if (gr) ctx.rotate(gr * Math.PI / 180); ctx.globalAlpha = a0 * ga;

    // the box behind the words opens with the first piece
    if (l.box.on) S.lines.forEach((L, li) => {
      if (!L.s.length) return; let p = A.in === 'none' ? 1 : clamp((t - A.start - (Q.unit === 'line' || I.unit === 'line' ? li * gap : 0)) / (dur * (I.sweep || I.mark ? 1 : 0.8))); if (back) p = Math.min(p, 1 - clamp((t - A.outAt) / dur)); let al = 1; if (outOn && !back) al = 1 - ss((t - A.outAt) / 0.4);
      const e = I.sweep ? eio(clamp(p / 0.6)) : eio(p); if (e <= 0 || al <= 0) return; ctx.save(); ctx.globalAlpha *= al; const pad = l.box.pad * size, h = size * 1.05 + pad, y = L.by - size * 0.86 - pad * 0.5, W = (L.w + pad * 2) * e; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(L.x0 - pad, y, W, h, Math.min(l.box.radius * size, W / 2, h / 2)) : ctx.rect(L.x0 - pad, y, W, h); ctx.fillStyle = l.box.color; ctx.fill(); ctx.restore();
    });

    const fillOf = L => { const x1 = L.x0 + Math.max(1, L.w), g = ctx.createLinearGradient(L.x0, 0, x1, 0);
      if (lp === 'flow') { const s = (t * Math.max(1, Math.round((D || 4) * 0.3)) / (D || 4)) % 1; for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, mix(l.c1, l.c2, 0.5 - 0.5 * Math.cos(TAU * (i / 6 - s)))); return g; }
      g.addColorStop(0, l.c1); g.addColorStop(1, l.c2); if (lp === 'shimmer' && live > 0) { const ph = ((t * Math.max(1, Math.round((D || 3) * 0.33)) / (D || 3)) % 1) * 1.9 - 0.45; for (const [o, c] of [[ph - 0.14, 0], [ph, 1], [ph + 0.14, 0]]) if (o > 0 && o < 1) g.addColorStop(o, c ? '#ffffff' : mix(l.c1, l.c2, o)); } return g; };
    // one run of letters: depth, shadow, outline, then colour, so letters never shade each other
    const run = (L, a, b, o) => {
      const spread = o.spread || 1, mid = L.x0 + L.w / 2, P = []; for (let i = a; i < b; i++) { const c = L.chars[i], ch = o.ch && i === a ? o.ch : c.ch; if (ch === ' ') continue; let x = L.x0 + c.x, y = L.by; if (spread !== 1) x = mid + (x + c.w / 2 - mid) * spread - c.w / 2; let r = 0; const gi = o.c0 + i;
        if (lp === 'wave') y += Math.sin(t * w(0.6) - gi * 0.45) * size * 0.07 * live; if (lp === 'wiggle') { const f = Math.floor(t * 8); r = (rnd(f + gi * 13) - 0.5) * 9 * live; y += (rnd(f * 3 + gi * 7) - 0.5) * size * 0.05 * live; } let kx = 1, ky = 1, al = 1; const nc = Math.max(1, L.chars.length), turn = f => { const u = (t * Math.max(1, Math.round((D || 3) * f)) / (D || 3)) % 1 * (nc + 4) - i; return u > 0 && u < 4 ? u / 4 : 0; };
        if (live > 0) { if (lp === 'ripple') { const q = Math.max(0, Math.sin(t * w(0.5) - gi * 0.5)) ** 3; kx = ky = 1 + 0.2 * q * live; } else if (lp === 'bob') y += Math.sin(t * w(0.7) + (gi % 2) * Math.PI) * size * 0.055 * live; else if (lp === 'rock') r = Math.sin(t * w(0.6) - gi * 0.7) * 7 * live; else if (lp === 'stretch') { const q = Math.sin(t * w(0.5) - gi * 0.45); ky = 1 + 0.16 * q * live; y -= 0; } else if (lp === 'space') x += (x + c.w / 2 - mid) * 0.05 * (0.5 - 0.5 * Math.cos(t * w(0.35))) * live; else if (lp === 'fadewave') al = 1 - 0.6 * (0.5 + 0.5 * Math.sin(t * w(0.5) - gi * 0.5)) * live; else if (lp === 'flips') kx = Math.cos(TAU * ss(turn(0.3)) * live); else if (lp === 'spinturn') r = 360 * ss(turn(0.3)) * live; else if (lp === 'popturn') { const q = turn(0.36); kx = ky = 1 + 0.28 * Math.sin(Math.PI * q) * live; }
          else if (lp === 'hopturn') y -= Math.sin(Math.PI * turn(0.4)) * size * 0.32 * live; else if (lp === 'crowd') y -= Math.max(0, Math.sin(t * w(0.5) - gi * 0.55)) ** 2 * size * 0.24 * live; else if (lp === 'jelly') { const q = Math.sin(t * w(0.9) - gi * 0.25) * live; kx = 1 + 0.1 * q; ky = 1 - 0.13 * q; } else if (lp === 'twist') r = Math.sin(t * w(0.45) - gi * 0.4) * 16 * live;
          else if (lp === 'dance') { const q = Math.sin(t * w(0.7) + (gi % 2) * Math.PI) * live; r = q * 8; y -= Math.abs(q) * size * 0.08; } else if (lp === 'squeeze') kx = 1 - 0.34 * Math.max(0, Math.sin(t * w(0.45) - gi * 0.5)) ** 2 * live; else if (lp === 'drip') { const q = Math.sin(Math.PI * turn(0.34)) * live; ky = 1 + 0.3 * q; y += q * size * 0.14; } else if (lp === 'flipover') ky = Math.cos(TAU * ss(turn(0.3)) * live);
          else if (lp === 'blinkturn') al = 1 - 0.85 * Math.sin(Math.PI * turn(0.4)) * live; else if (lp === 'shiver') { x += Math.sin(t * w(8) + gi * 2.1) * size * 0.014 * live; y += Math.sin(t * w(9) + gi * 1.3) * size * 0.014 * live; } else if (lp === 'magnify') kx = ky = 1 + 0.42 * Math.exp(-(((t * Math.max(1, Math.round((D || 3) * 0.28)) / (D || 3)) % 1 * (nc + 6) - 3 - i) ** 2) / 2.2) * live;
          else if (lp === 'bend') { const u = nc > 1 ? i / (nc - 1) * 2 - 1 : 0; y += (u * u - 0.33) * Math.sin(t * w(0.4)) * size * 0.2 * live; } }
        P.push([ch, x, y, r, c.w, kx, ky, al]); }
      const each = f => { for (const q of P) { if (q[3] || q[5] !== 1 || q[6] !== 1 || q[7] !== 1) { ctx.save(); ctx.translate(q[1] + q[4] / 2, q[2] - size * 0.35); if (q[3]) ctx.rotate(q[3] * Math.PI / 180); if (q[5] !== 1 || q[6] !== 1) ctx.scale(Math.abs(q[5]) < 0.02 ? 0.02 : q[5], Math.abs(q[6]) < 0.02 ? 0.02 : q[6]); ctx.globalAlpha *= q[7]; f(q[0], -q[4] / 2, size * 0.35); ctx.restore(); } else f(q[0], q[1], q[2]); } };
      const X = l.extrude, Z = l.shadow, K = l.stroke, col = o.col || fillOf(L);
      if (X && X.on && !o.col) { ctx.fillStyle = X.color; const m = Math.max(2, Math.round(X.depth * size * Math.min(2, k) / 1.5)); for (let i = m; i > 0; i--) each((c, x, y) => ctx.fillText(c, x + i / m * X.depth * size, y + i / m * X.depth * size)); }
      if (l.glow && !o.col) { ctx.shadowColor = l.c2; ctx.shadowBlur = size * 0.3 * k; } else if (Z && Z.on && !o.col) { ctx.shadowColor = Z.color; ctx.shadowBlur = Z.blur * size * k; ctx.shadowOffsetX = Z.x * size * k; ctx.shadowOffsetY = Z.y * size * k; }
      if (K && K.on && !o.col) { ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, K.w * size * (l.hollow ? 1 : 2)); ctx.strokeStyle = l.hollow ? col : K.color; each((c, x, y) => ctx.strokeText(c, x, y)); if (!l.hollow) ctx.shadowColor = 'transparent'; }
      if (!(l.hollow && K && K.on)) { ctx.fillStyle = col; each((c, x, y) => ctx.fillText(c, x, y)); } ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
    };
    const all = o => { let c = 0; for (const L of S.lines) { if (L.s.length) run(L, 0, L.chars.length, { ...o, c0: c }); c += L.chars.length; } };
    const place = (cx, cy, v) => { if (v.a !== undefined) ctx.globalAlpha *= clamp(v.a); ctx.translate(cx + (v.dx || 0) * size, cy + (v.dy || 0) * size); if (v.r) ctx.rotate(v.r * Math.PI / 180); if (v.sk) ctx.transform(1, 0, v.sk, 1, 0, 0); const s = v.s === undefined ? 1 : Math.max(0.001, v.s); ctx.scale(s * (v.sx || 1), s * (v.sy === undefined ? 1 : v.sy)); ctx.translate(-cx, -cy); if (hasFilter && v.bl > 0.004 && n < 60) ctx.filter = `blur(${(v.bl * size * k).toFixed(1)}px)`; };

    if (kind === 'block') {
      const p = A.in === 'none' ? 1 : back ? Math.min(bp0, 1 - clamp((t - A.outAt) / dur)) : bp0, v = outOn && !back ? O.f(clamp((t - A.outAt) / od)) : I.f(p, t - A.start, 0);
      if (v.a === undefined || v.a > 0) { if (I.echo && p < 1) for (let c = 5; c > 0; c--) { ctx.save(); const e = 1 - eio(p); place(0, 0, { dx: (v.dx || 0) - c * 0.1 * e, dy: -c * 0.1 * e, a: 0.8 }); all({}); ctx.restore(); } ctx.save(); place(0, 0, v); all({ spread: I.spread && !(outOn && !back) ? I.spread(p) : 1 }); ctx.restore(); }
    } else {
      let typed = null, typing = false; const og = Math.min(gap || 0.03, 0.4 / Math.max(1, n)), hopW = lp === 'jump' || lp === 'karaoke' ? units(S, 'word') : null;
      U.forEach((q, i) => {
        const L = q.L, ri = rank(i, n, Q.ord), x0 = L.chars[q.a].x, x1 = q.b < L.chars.length ? L.chars[q.b].x : L.w, cx = L.x0 + (x0 + x1) / 2, cy = L.by - size * 0.36; let v, p;
        if (outOn && !back && O.gen) { const j = rank(i, n, O.ord); p = 1; v = Moves.go(O.gen, (t - A.outAt - j * og) / od, i, n, amt) || { a: 0 }; }
        else if (outOn && !back) { const j = O.back ? n - 1 - i : i; v = O.f(clamp((t - A.outAt - j * og) / (O.unit === 'char' ? 0.42 : 0.45)), i); p = 1; if (A.out === 'del' && v.a > 0) typed = q; }
        else { const dt = t - A.start - ri * gap; p = A.in === 'none' ? 1 : clamp(dt / dur); if (back) p = Math.min(p, 1 - clamp((t - A.outAt - (n - 1 - i) * og) / dur)); const d2 = back && p < 1 ? p * dur : dt; v = I.gen ? (dt < dur * 2.3 || back ? Moves.come(I.gen, back && p < 1 ? p : dt / dur, i, n, amt) || {} : {}) : I.f && p < 1 ? I.f(p, d2, i, L.chars[q.a].ch, q.li) : I.f && (I.unit !== 'line') && dt < dur * 2.2 && !back ? I.f(1, dt, i, L.chars[q.a].ch, q.li) : {}; if (A.in !== 'none' && p <= 0) { if (I.type) typing = true; return; } if (I.type) typed = q; }
        if (v.a !== undefined && v.a <= 0) return; ctx.save();
        if (Q.clip && (outOn || p < 1 || (v.dy && Math.abs(v.dy) > 0.001))) { ctx.beginPath(); ctx.rect(L.x0 - size, L.by - size * 1.04, L.w + size * 2, size * 1.34); ctx.clip(); }
        if (I.sweep && !(outOn && !back)) { const e = eio(clamp((p - 0.3) / 0.7)); ctx.beginPath(); ctx.rect(L.x0 - size, L.by - size * 1.2, (L.w + size * 1.2) * e, size * 1.8); ctx.clip(); }
        if (hopW && lp === 'jump' && live > 0) { const m = hopW.length, u = (t * Math.max(1, Math.round((D || 2) * 0.55)) / (D || 2)) % 1, wi = hopW.findIndex(W => W.L === L && W.a <= q.a && W.b >= q.b), ph = u * (m + 2) - wi; if (ph > 0 && ph < 1) v = { ...v, dy: (v.dy || 0) - Math.sin(ph * Math.PI) * 0.22 * live }; }
        if (hopW && lp === 'karaoke' && live > 0 && !outOn) { const m = hopW.length, u = (t * Math.max(1, Math.round((D || 3) * 0.42)) / (D || 3)) % 1, wi = hopW.findIndex(W => W.L === L && W.a <= q.a && W.b >= q.b), d = Math.abs(u * m - 0.5 - wi), e = ss(clamp(1.25 - Math.min(d, m - d))); v = { ...v, a: (v.a === undefined ? 1 : v.a) * lerp(1, 0.32 + 0.68 * e, live), s: (v.s === undefined ? 1 : v.s) * (1 + 0.05 * e * live) }; }
        place(cx, cy, v); const o = { c0: q.c0, ch: v.ch };
        if ((gl || (I.glitch && p < 1 && !outOn)) && (kind === 'line')) { const g = size * (gl ? 0.04 : 0.09 * (1 - p)); ctx.save(); ctx.globalAlpha *= 0.8; ctx.translate(g, 0); run(L, q.a, q.b, { ...o, col: '#ff2d55' }); ctx.translate(-g * 2, 0); run(L, q.a, q.b, { ...o, col: '#00e5ff' }); ctx.restore(); }
        run(L, q.a, q.b, o); ctx.restore();
      });
      if ((I.type && !outOn) || (outOn && A.out === 'del' && typed)) { const end = A.start + n * gap, show = typing || outOn || (t < end + 1.8 && Math.floor((t - end) * 2.6) % 2 === 0); if (show && t >= A.start - 0.4) { const q = typed || U[0]; if (q) { const c = q.L.chars[typed ? q.b - 1 : 0], x = q.L.x0 + c.x + (typed ? c.w : 0); ctx.fillStyle = l.c2; ctx.fillRect(x + size * 0.05, q.L.by - size * 0.78, Math.max(2, size * 0.055), size * 0.94); } } }
    }
    ctx.restore(); ctx.globalAlpha = a0; ctx.shadowBlur = 0; if (hasFilter) ctx.filter = 'none';
    const pad = l.box.on ? l.box.pad * size : 0;
    return { x: -S.maxW / 2 - pad - 6, y: -S.H / 2 - (l.box.on ? l.box.pad * size * 0.6 : 6), w: S.maxW + pad * 2 + 12, h: S.H + (l.box.on ? l.box.pad * size * 1.2 + size * 0.12 : 12) };
  }
  return { IN, OUT, LOOP, draw, layout, font, inOf, outOf, parse };
})();
