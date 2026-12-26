// Background studio: gradients (linear, radial, conic, mesh), your own image, textures, grain and looping overlay animations.
const BG = (() => {
  const TAU = Math.PI * 2;
  const hex = h => { const n = parseInt((h || '#000000').slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  // whole number of cycles per loop, so every animation joins up seamlessly
  const cyc = (D, per) => Math.max(1, Math.round(D / Math.max(0.5, per)));
  let grainTiles = null;
  function grain() {
    if (grainTiles) return grainTiles;
    grainTiles = [0, 1, 2, 3].map(f => {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const x = c.getContext('2d'), d = x.createImageData(256, 256);
      for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (Math.random() - 0.5) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
      x.putImageData(d, 0, 0); return c;
    });
    return grainTiles;
  }
  const texCache = {};
  function texture(kind, col) {
    const key = kind + col; if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas'), x = c.getContext('2d');
    if (kind === 'paper') {
      c.width = c.height = 512; const d = x.createImageData(512, 512);
      for (let y = 0; y < 512; y++) for (let i = 0; i < 512; i++) { const k = (y * 512 + i) * 4, v = 128 + 40 * (Math.sin(i * 0.05 + Math.sin(y * 0.031) * 3) * 0.3 + (Math.random() - 0.5)); d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 255; }
      x.putImageData(d, 0, 0);
    } else if (kind === 'dots') { c.width = c.height = 36; x.fillStyle = col; x.beginPath(); x.arc(18, 18, 2.4, 0, TAU); x.fill(); }
    else if (kind === 'grid') { c.width = c.height = 72; x.strokeStyle = col; x.lineWidth = 1.2; x.strokeRect(0.5, 0.5, 72, 72); }
    else if (kind === 'lines') { c.width = 8; c.height = 8; x.fillStyle = col; x.fillRect(0, 0, 8, 2); }
    else if (kind === 'diag') { c.width = c.height = 40; x.strokeStyle = col; x.lineWidth = 3; x.beginPath(); x.moveTo(-10, 50); x.lineTo(50, -10); x.stroke(); }
    return texCache[key] = c;
  }
  // the effect on top: usually over the backdrop only, or over the whole picture when it is set to come in front
  function over(ctx, b, t, D, W, H) {
    if (!b.overlay || b.overlay === 'none') return; const C = b.colors && b.colors.length ? b.colors : ['#ffffff', '#dddddd'], sp = b.speed || 1, u = D > 0 ? t / D : 0;
    const oc = b.overlayColor || '#ffffff', oa = b.overlayAmt ?? 0.6;
    if (b.overlay === 'orbs') {
      const n = cyc(D, 10 / sp);
      for (let i = 0; i < 4; i++) {
        const a = TAU * n * u + i * 1.7, x = W * (0.2 + 0.6 * rnd(i)) + W * 0.12 * Math.cos(a), y = H * (0.2 + 0.6 * rnd(i + 7)) + H * 0.1 * Math.sin(a * 1.3), r = W * (0.28 + 0.12 * rnd(i + 2));
        const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(oc, 0.45 * oa)); g.addColorStop(1, rgba(oc, 0));
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
    } else if (b.overlay === 'bokeh') {
      for (let i = 0; i < 26; i++) {
        const n = 1 + (i % 3), y = ((rnd(i + 1) - n * u) % 1 + 1) % 1 * (H * 1.2) - H * 0.1, x = W * rnd(i + 40) + W * 0.03 * Math.sin(TAU * u * n + i), r = W * (0.015 + 0.04 * rnd(i + 80));
        const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(oc, 0.5 * oa)); g.addColorStop(0.7, rgba(oc, 0.18 * oa)); g.addColorStop(1, rgba(oc, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
    } else if (b.overlay === 'sweep') {
      const n = cyc(D, 6 / sp), p = (u * n) % 1, x = -W * 0.6 + p * W * 2.2;
      ctx.save(); ctx.translate(x, H / 2); ctx.rotate(0.35);
      const g = ctx.createLinearGradient(-W * 0.18, 0, W * 0.18, 0); g.addColorStop(0, rgba(oc, 0)); g.addColorStop(0.5, rgba(oc, 0.35 * oa)); g.addColorStop(1, rgba(oc, 0));
      ctx.fillStyle = g; ctx.fillRect(-W * 0.18, -H, W * 0.36, H * 2); ctx.restore();
    } else if (b.overlay === 'beams') {
      const n = cyc(D, 5 / sp);
      [[0.12, 0.13], [0.3, 0.09], [0.5, 0.15], [0.74, 0.1]].forEach(([bx, bw], i) => {
        const a = (0.1 + 0.06 * Math.sin(TAU * n * u + i * 1.9)) * oa * 1.6;
        const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, rgba(oc, 0)); g.addColorStop(0.55, rgba(oc, a)); g.addColorStop(0.88, rgba(oc, 0));
        ctx.fillStyle = g; ctx.fillRect(W * bx, 0, W * bw, H);
      });
    } else if (b.overlay === 'sparkle') {
      for (let i = 0; i < 34; i++) {
        const n = 1 + (i % 4), tw = Math.max(0, Math.sin(TAU * (n * u + rnd(i + 3)))) ** 3, x = W * rnd(i + 11), y = H * rnd(i + 29), r = W * (0.004 + 0.008 * rnd(i)) * (0.4 + tw);
        if (tw < 0.02) continue;
        ctx.fillStyle = rgba(oc, tw * oa); ctx.beginPath();
        ctx.moveTo(x, y - r * 3); ctx.quadraticCurveTo(x, y, x + r * 3, y); ctx.quadraticCurveTo(x, y, x, y + r * 3); ctx.quadraticCurveTo(x, y, x - r * 3, y); ctx.quadraticCurveTo(x, y, x, y - r * 3); ctx.fill();
      }
    }
    else if (b.overlay === 'confetti') {
      const pal = C.length > 2 ? [oc, ...C.slice(1)] : [oc, '#ffffff', oc];
      for (let i = 0; i < 70; i++) {
        const z = 0.45 + 0.75 * rnd(i + 5), n = 1 + (i % 2), p = (rnd(i + 1) + n * u) % 1, y = p * H * 1.2 - H * 0.1, x = W * rnd(i + 31) + W * 0.05 * Math.sin(TAU * u * (1 + i % 3) + i), a = TAU * u * (2 + i % 4) + i, w = W * 0.017 * z, h = w * (i % 3 ? 0.55 : 1);
        ctx.save(); ctx.globalAlpha = Math.min(1, 0.35 + oa); ctx.translate(x, y); ctx.rotate(a * 0.5 * (i % 2 ? 1 : -1) * 2); ctx.scale(1, Math.cos(a)); ctx.fillStyle = pal[i % pal.length]; if (i % 4 === 0) { ctx.beginPath(); ctx.arc(0, 0, w * 0.42, 0, TAU); ctx.fill(); } else ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore();
      }
    } else if (b.overlay === 'dust') {
      for (let i = 0; i < 90; i++) {
        const z = rnd(i + 3), n = 1 + (i % 2), y = H * (1.1 - ((rnd(i + 7) + n * u) % 1) * 1.2), x = W * rnd(i + 19) + W * 0.03 * Math.sin(TAU * u * (1 + i % 2) + i * 2), r = W * (0.0012 + 0.0035 * z * z), tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(TAU * u * (2 + i % 5) + i * 3));
        ctx.fillStyle = rgba(oc, oa * tw * (0.35 + 0.6 * z)); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
    } else if (b.overlay === 'leak') {
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 3; i++) { const a = TAU * u * cyc(D, 7 / sp) + i * 2.1, x = i === 1 ? W * (1.02 + 0.1 * Math.cos(a)) : W * (-0.02 + 0.12 * Math.sin(a)), y = H * (0.18 + 0.32 * i + 0.08 * Math.sin(a)), r = Math.max(W, H) * (0.42 + 0.08 * Math.sin(a + 1)); const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(oc, 0.85 * oa)); g.addColorStop(0.35, rgba(oc, 0.34 * oa)); g.addColorStop(1, rgba(oc, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
      ctx.restore();
    } else if (b.overlay === 'rings') {
      const n = cyc(D, 5 / sp); ctx.save(); ctx.strokeStyle = oc;
      for (let i = 0; i < 5; i++) { const p = (u * n + i / 5) % 1, r = Math.hypot(W, H) * 0.62 * p; ctx.globalAlpha = oa * 0.55 * Math.sin(Math.PI * Math.min(1, p * 1.02)); ctx.lineWidth = W * (0.0015 + 0.004 * (1 - p)); ctx.beginPath(); ctx.arc(W / 2, H * 0.52, r, 0, TAU); ctx.stroke(); }
      ctx.restore();
    } else if (b.overlay === 'streaks') {
      ctx.save(); ctx.lineCap = 'round';
      for (let i = 0; i < 26; i++) { const n = 1 + (i % 3), p = (rnd(i + 2) + n * u * cyc(D, 6 / sp)) % 1, L = W * (0.12 + 0.3 * rnd(i + 8)), x = -L + p * (W + 2 * L), y = H * rnd(i + 23); const g = ctx.createLinearGradient(x - L, 0, x, 0); g.addColorStop(0, rgba(oc, 0)); g.addColorStop(1, rgba(oc, oa * (0.25 + 0.5 * rnd(i + 4)))); ctx.strokeStyle = g; ctx.lineWidth = W * (0.001 + 0.0022 * rnd(i + 6)); ctx.beginPath(); ctx.moveTo(x - L, y); ctx.lineTo(x, y); ctx.stroke(); }
      ctx.restore();
    }
  }
  function draw(ctx, b, t, D, W, H, img) {
    const C = b.colors && b.colors.length ? b.colors : ['#ffffff', '#dddddd'], sp = b.speed || 1;
    const live = t; if (b.freeze) t = D * 0.3; // no movement: the look is held at one good moment, effects on top still play
    const u = D > 0 ? t / D : 0;
    // 1. base gradient
    const fx = b.type === 'fx' && typeof Backdrops !== 'undefined' ? Backdrops.draw(b, u, D, ctx.canvas.width, ctx.canvas.height) : null;
    if (fx) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(fx, 0, 0, W, H); }
    else if (b.type === 'image' && img) {
      ctx.fillStyle = C[0]; ctx.fillRect(0, 0, W, H);
      const n = cyc(D, 12 / sp), m = b.imgMotion || 'kenburns';
      let s = Math.max(W / img.width, H / img.height) * (b.imgFit === 'contain' ? Math.min(W / img.width, H / img.height) / Math.max(W / img.width, H / img.height) : 1);
      let ox = 0, oy = 0;
      if (m === 'kenburns') { s *= 1.06 + 0.06 * Math.sin(TAU * n * u); ox = 0.02 * W * Math.sin(TAU * n * u + 1); oy = 0.015 * H * Math.cos(TAU * n * u); }
      else if (m === 'pan') { s *= 1.15; ox = 0.06 * W * Math.sin(TAU * n * u); }
      else if (m === 'zoom') { s *= 1 + 0.12 * (0.5 - 0.5 * Math.cos(TAU * n * u)); }
      ctx.save();
      if (b.imgBlur > 0) ctx.filter = `blur(${b.imgBlur * W / 1080}px)`;
      ctx.drawImage(img, W / 2 - img.width * s / 2 + ox, H / 2 - img.height * s / 2 + oy, img.width * s, img.height * s);
      ctx.restore();
      if (b.imgDim) { ctx.fillStyle = rgba(b.dimColor || '#000000', b.imgDim); ctx.fillRect(0, 0, W, H); }
    } else if (b.type === 'solid') { ctx.fillStyle = C[0]; ctx.fillRect(0, 0, W, H); }
    else if (b.type === 'radial') {
      const pulse = b.anim === 'pulse' ? 0.12 * Math.sin(TAU * cyc(D, 4 / sp) * u) : 0;
      const cx = W * (b.cx ?? 0.5), cy = H * (b.cy ?? 0.45), R = Math.hypot(W, H) * (0.62 + pulse);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R); C.forEach((c, i) => g.addColorStop(i / Math.max(1, C.length - 1), c));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else if (b.type === 'conic' && ctx.createConicGradient) {
      const rot = b.anim === 'rotate' ? TAU * cyc(D, 14 / sp) * u : 0;
      const g = ctx.createConicGradient((b.angle || 0) * Math.PI / 180 + rot, W * (b.cx ?? 0.5), H * (b.cy ?? 0.5));
      const cs = [...C, C[0]]; cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else if (b.type === 'mesh' || b.type === 'fx') {
      ctx.fillStyle = C[0]; ctx.fillRect(0, 0, W, H);
      const n = cyc(D, 9 / sp), mv = b.anim === 'none' ? 0 : 1;
      C.slice(1).forEach((c, i) => {
        const a = TAU * n * u * mv + i * 2.1, bx = W * (0.25 + 0.5 * rnd(i + 3)) + W * 0.22 * Math.cos(a) * mv, by = H * (0.2 + 0.6 * rnd(i + 9)) + H * 0.16 * Math.sin(a * (i % 2 ? 1 : -1)) * mv;
        const r = Math.max(W, H) * (0.55 + 0.15 * rnd(i + 5));
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, r); g.addColorStop(0, rgba(c, 0.95)); g.addColorStop(0.55, rgba(c, 0.35)); g.addColorStop(1, rgba(c, 0));
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      });
    } else {   // linear
      let ang = (b.angle ?? 180) * Math.PI / 180;
      if (b.anim === 'rotate') ang += TAU * cyc(D, 16 / sp) * u;
      const shift = b.anim === 'flow' ? Math.sin(TAU * cyc(D, 8 / sp) * u) * 0.25 : 0;
      const L = Math.hypot(W, H) / 2, dx = Math.sin(ang) * L, dy = -Math.cos(ang) * L;
      const g = ctx.createLinearGradient(W / 2 - dx, H / 2 - dy, W / 2 + dx, H / 2 + dy);
      C.forEach((c, i) => g.addColorStop(Math.min(1, Math.max(0, i / Math.max(1, C.length - 1) + (i && i < C.length - 1 ? shift : 0))), c));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    // 2. overlay animation
    if (!b.overFront) over(ctx, b, live, D, W, H);
    // 3. texture pattern
    if (b.texture && b.texture !== 'none' && (b.texAmt ?? 0.3) > 0) {
      const tc = texture(b.texture, b.texColor || '#ffffff');
      ctx.save(); ctx.globalAlpha = b.texAmt ?? 0.3;
      if (b.texture === 'paper') ctx.globalCompositeOperation = 'overlay';
      const n = cyc(D, 20 / sp), off = b.texMove ? (u * n * (tc.width)) % tc.width : 0;
      const pat = ctx.createPattern(tc, 'repeat'); ctx.translate(off, off); ctx.fillStyle = pat; ctx.fillRect(-tc.width, -tc.height, W + tc.width * 2, H + tc.height * 2);
      ctx.restore();
    }
    // 4. vignette
    if (b.vignette > 0) {
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.62);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${b.vignette})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    // 5. animated film grain
    if (b.grain > 0) {
      const tiles = grain(), f = tiles[Math.floor(live * 12) % 4];
      ctx.save(); ctx.globalAlpha = Math.min(0.5, b.grain * 0.5); ctx.globalCompositeOperation = 'overlay';
      const pat = ctx.createPattern(f, 'repeat'); ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
  }
  // flip a palette between light and dark, keeping each hue
  function flip(colors) {
    return colors.map(h => {
      let [r, g, b] = hex(h).map(v => v / 255);
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let hh = 0, s = 0; const l = (mx + mn) / 2;
      if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh /= 6; }
      const L = Math.min(0.97, Math.max(0.04, 1 - l * 0.92 - 0.02));
      const q = L < 0.5 ? L * (1 + s) : L + s - L * s, p = 2 * L - q;
      const f = tt => { tt = (tt + 1) % 1; return tt < 1 / 6 ? p + (q - p) * 6 * tt : tt < 0.5 ? q : tt < 2 / 3 ? p + (q - p) * (2 / 3 - tt) * 6 : p; };
      return '#' + [f(hh + 1 / 3), f(hh), f(hh - 1 / 3)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
    });
  }
  const isDark = colors => { const c = hex(colors[0]); return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 < 0.45; };
  const T = (name, cat, o) => Object.assign({ name, cat, type: 'linear', colors: ['#ffffff', '#eeeeee'], angle: 180, anim: 'none', speed: 1, amt: 0.6, detail: 1, grain: 0, texture: 'none', texAmt: 0.25, texColor: '#ffffff', vignette: 0, overlay: 'none', overlayColor: '#ffffff', overlayAmt: 0.6 }, o);
  const X = (name, cat, look, colors, o) => T(name, cat, Object.assign({ type: 'fx', look, colors, grain: 0.1 }, o));
  const TEMPLATES = {
    sky: T('Sky blue', 'light', { colors: ['#FBFDFD', '#EEF9FE', '#D6F4FC'] }),
    white: X('White studio', 'light', 'studio', ['#FFFFFF', '#EDF0F3', '#C9CFD6'], { amt: 0.6 }),
    peach: X('Peach blend', 'light', 'liquid', ['#FFF3EA', '#FFB48F', '#FF9CC4', '#A9CDFF', '#FFE3C2'], { grain: 0.2 }),
    candy: X('Candy glass', 'light', 'ribs', ['#FFE1EF', '#BFE0FF', '#FFF3C4', '#FFB3D1'], { amt: 0.55 }),
    paper: T('Cream paper', 'light', { colors: ['#F7F1E3', '#EFE6D2'], texture: 'paper', texAmt: 0.35, grain: 0.25, vignette: 0.12 }),
    pearl: X('Pearl silk', 'light', 'silk', ['#D9DCE3', '#EEF0F4', '#FFFFFF', '#F6EDEA'], { amt: 0.4 }),
    mint: X('Mint paper', 'light', 'waves', ['#F3FFF6', '#C9F5DA', '#8FE3BE', '#4FC3A1', '#1F8F83'], { amt: 0.5 }),
    clean: T('Clean white', 'light', { colors: ['#FFFFFF', '#F2F4F7', '#E6EAF0'], grain: 0.15 }),
    lime: X('Lime glass', 'dark', 'ribs', ['#0B1406', '#3C6B0F', '#C8F135', '#EFFFC2'], { amt: 0.7 }),
    studio: X('Dark studio', 'dark', 'studio', ['#4A4D55', '#202228', '#08090B'], { amt: 0.8, grain: 0.25 }),
    limeroom: X('Lime room', 'dark', 'studio', ['#B9E52C', '#3E5A10', '#080B04'], { amt: 0.75, grain: 0.25, overlay: 'dust', overlayColor: '#E9FFB0', overlayAmt: 0.45 }),
    velvet: X('Black silk', 'dark', 'silk', ['#050506', '#17181C', '#3A3D45', '#7D828D'], { amt: 0.75, grain: 0.2 }),
    midnight: X('Midnight blend', 'dark', 'liquid', ['#070A1A', '#2B2E8F', '#6B2CB8', '#0E6BA8', '#0A0D22'], { grain: 0.3, vignette: 0.25 }),
    smoke: X('Smoke', 'dark', 'smoke', ['#08090B', '#2B2F36', '#8D96A3', '#E5EAF0'], { amt: 0.7, grain: 0.25 }),
    contour: X('Contour lines', 'dark', 'contour', ['#0A110F', '#12332A', '#C8F135'], { amt: 0.5 }),
    spotlight: X('Spotlight', 'dark', 'studio', ['#6A6E78', '#141519', '#030304'], { amt: 0.95, detail: 0.7, grain: 0.35, vignette: 0.35 }),
    sunburst: X('Sunburst', 'bold', 'rays', ['#FF8A1F', '#FFC02E', '#FFEFA6'], { amt: 0.6 }),
    redray: X('Promo rays', 'bold', 'rays', ['#A80B1F', '#E3172F', '#FF5D54'], { amt: 0.7 }),
    halftone: X('Halftone pop', 'bold', 'halftone', ['#FFE94A', '#FF4D3D', '#C81E4A'], { amt: 0.7, grain: 0 }),
    sunset: X('Paper sunset', 'bold', 'waves', ['#FFF1DC', '#FFC46B', '#FF8552', '#E5476D', '#5B2A86'], { amt: 0.6 }),
    rose: X('Rose silk', 'bold', 'silk', ['#1B0B12', '#7A1236', '#D9446E', '#FFB9C6'], { amt: 0.65 }),
    royal: X('Royal silk', 'bold', 'silk', ['#050B24', '#0E2C8A', '#2F6BFF', '#A9C8FF'], { amt: 0.65 }),
    chrome: X('Liquid chrome', 'bold', 'chrome', ['#0E1116', '#6D7885', '#D7DEE6', '#F7FAFC'], { amt: 0.55, grain: 0.15 }),
    party: X('Party confetti', 'bold', 'liquid', ['#2B0F57', '#7C2BFF', '#FF4FA3', '#FF8A3D'], { overlay: 'confetti', overlayColor: '#FFE45C', overlayAmt: 0.8 }),
    aurora: X('Aurora', 'light fx', 'aurora', ['#04110F', '#0CA678', '#36D6C3', '#7C6BFF'], { amt: 0.65 }),
    stage: X('Stage lights', 'light fx', 'stage', ['#07060D', '#3B2BFF', '#B14BFF', '#FF5FA8'], { amt: 0.7, grain: 0.2 }),
    limestage: X('Lime stage', 'light fx', 'stage', ['#060805', '#5C8A12', '#C8F135', '#F4FFD0'], { amt: 0.7, grain: 0.2 }),
    gold: X('Gold bokeh', 'light fx', 'bokeh', ['#140A05', '#6B3410', '#F2A33A', '#FFE3A0'], { amt: 0.75 }),
    water: X('Pool water', 'light fx', 'caustic', ['#04324A', '#0A7FA5', '#7FE3F2'], { amt: 0.6 }),
    leak: X('Film leak', 'light fx', 'leak', ['#0D0B0C', '#B02A12', '#FF7A2F', '#FFD27A'], { amt: 0.65, grain: 0.35 }),
    tech: X('Night drive', 'light fx', 'grid', ['#0A0618', '#2B0F57', '#FF3D8B', '#FFC24B'], { amt: 0.7 }),
    neon: X('Lime drive', 'light fx', 'grid', ['#050805', '#1C3208', '#7FB31B', '#C8F135'], { amt: 0.7 }),
    stars: X('Star dust', 'light fx', 'dust', ['#07090D', '#1B2A3F', '#CFE3FF'], { amt: 0.6 }),
  };
  const PALETTES = [['#0B1406', '#3C6B0F', '#C8F135', '#EFFFC2'], ['#050B24', '#0E2C8A', '#2F6BFF', '#A9C8FF'], ['#1B0B12', '#7A1236', '#D9446E', '#FFB9C6'], ['#04110F', '#0CA678', '#36D6C3', '#B8FFE9'], ['#140A05', '#6B3410', '#F2A33A', '#FFE3A0'], ['#0A0618', '#4A1FA8', '#B14BFF', '#FFB3F0'], ['#08090B', '#2B2F36', '#8D96A3', '#E5EAF0'], ['#A80B1F', '#E3172F', '#FF5D54', '#FFD9C9'], ['#FFF3EA', '#FFB48F', '#FF9CC4', '#A9CDFF'], ['#FFFFFF', '#EDF0F3', '#C9CFD6', '#9AA3AE'], ['#F7F1E3', '#E7D3A9', '#C89B5A', '#6F4A24'], ['#F3FFF6', '#C9F5DA', '#8FE3BE', '#1F8F83']];
  return { draw, over, flip, isDark, TEMPLATES, PALETTES };
})();
