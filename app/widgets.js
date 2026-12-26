// Keyframe timeline under the preview, and the bezier easing graph.
const Widgets = (() => {
  const cssv = (el, v) => getComputedStyle(el).getPropertyValue(v).trim();
  const fps = 30, snap = t => Math.round(t * fps) / fps;

  const PROPS = [['x', 'Position X'], ['y', 'Position Y'], ['s', 'Scale'], ['r', 'Rotation'], ['o', 'Opacity']];
  const STEP = { x: 1, y: 1, s: 0.005, r: 0.5, o: 0.005 };
  const FMT = { x: v => Math.round(v), y: v => Math.round(v), s: v => Math.round(v * 100) + '%', r: v => Math.round(v) + '°', o: v => Math.round(v * 100) + '%' };
  const tc = t => { const m = Math.floor(t / 60), s = t - m * 60; return `${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`; };

  function timeline(cv, api) {
    const TOP = 40, FILM = 50, RH = 34, GH = 24, SH = 40, PR = 18, PL = 14; let LW = 214; // PL: room between a layer's buttons and its first keyframe
    const ctx = cv.getContext('2d');
    const open = new Set();
    let W = 0, H = 0, dpr = 1, drag = null, rows = [];
    let picked = new Set();   // selected keyframes (the key objects themselves), After Effects style
    function layoutRows() {
      rows = []; let y = TOP;
      if (!api.film || api.film()) { rows.push({ type: 'film', y, h: FILM }); y += FILM; }
      if (api.sounds && api.sounds()) { rows.push({ type: 'sfx', y, h: 30 }); y += 30; }
      for (const L of api.layers()) {
        rows.push({ type: 'layer', L, y, h: RH }); y += RH;
        if (open.has(L)) { rows.push({ type: 'group', L, y, h: GH }); y += GH; for (const [p, label] of PROPS) { rows.push({ type: 'prop', L, p, label, y, h: SH }); y += SH; } }
      }
      return y + 8;
    }
    function fit() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth || 600; LW = W < 560 ? 176 : 214; H = layoutRows();
      if (cv.style.height !== H + 'px') cv.style.height = H + 'px';
      const w = Math.round(W * dpr), h = Math.round(H * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    }
    const X = t => LW + PL + t / api.D() * (W - LW - PL - PR);
    const T = x => Math.min(api.D(), Math.max(0, (x - LW - PL) / (W - LW - PL - PR) * api.D()));
    const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); };
    function diamond(x, y, r, fill, stroke, glow) {
      const c = ctx; c.save();
      if (glow) { c.shadowColor = glow; c.shadowBlur = 12; }
      c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath();
      c.fillStyle = fill; c.fill(); c.shadowBlur = 0; c.lineWidth = 1.5; c.strokeStyle = stroke; c.stroke(); c.restore();
    }
    function short(s, room) { if (ctx.measureText(s).width <= room) return s; let n = s.length; while (n > 1 && ctx.measureText(s.slice(0, n).trimEnd() + '…').width > room) n--; return s.slice(0, n).trimEnd() + '…'; }
    function eye(x, y, on, col) {
      const c = ctx; c.save(); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(x - 8, y); c.quadraticCurveTo(x, y - 8, x + 8, y); c.quadraticCurveTo(x, y + 8, x - 8, y); c.stroke();
      if (on) { c.beginPath(); c.arc(x, y, 2.6, 0, 6.2832); c.fill(); } else { c.beginPath(); c.moveTo(x - 8, y + 6); c.lineTo(x + 8, y - 6); c.stroke(); }
      c.restore();
    }
    function keyBtn(x, y, has, col) {
      const c = ctx; c.save(); c.beginPath(); c.arc(x, y, 11, 0, 6.2832); c.fillStyle = has ? 'rgba(200,241,53,.16)' : 'rgba(255,255,255,.05)'; c.fill(); c.restore();
      diamond(x, y, 5, has ? col : 'rgba(0,0,0,0)', col, null);
    }
    function trash(x, y, col) {
      const c = ctx; c.save(); c.strokeStyle = col; c.lineWidth = 1.6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - 5, y - 4); c.lineTo(x + 5, y - 4); c.moveTo(x - 2, y - 6); c.lineTo(x + 2, y - 6);
      c.moveTo(x - 4, y - 4); c.lineTo(x - 3, y + 6); c.lineTo(x + 3, y + 6); c.lineTo(x + 4, y - 4); c.stroke(); c.restore();
    }
    function chev(x, y, down, col) {
      const c = ctx; c.save(); c.strokeStyle = col; c.lineWidth = 1.8; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
      if (down) { c.moveTo(x - 4, y - 2); c.lineTo(x, y + 2.5); c.lineTo(x + 4, y - 2); } else { c.moveTo(x - 2, y - 4); c.lineTo(x + 2.5, y); c.lineTo(x - 2, y + 4); }
      c.stroke(); c.restore();
    }
    const noHover = matchMedia('(hover:none)').matches; let hovL = null; const busyRow_ = (L, on) => on || hovL === L || noHover;
    function draw() {
      fit();
      const c = ctx, D = api.D();
      const ink = cssv(cv, '--ink'), mute = cssv(cv, '--mute'), line = cssv(cv, '--line'), acc = cssv(cv, '--acc'), mint = cssv(cv, '--mint') || acc, field = cssv(cv, '--field');
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      c.textBaseline = 'middle';
      // ruler
      const lab = D > 40 ? 10 : D > 14 ? 5 : 2;
      c.lineWidth = 1;
      for (let s = 0; s <= D + 1e-6; s += 1) {
        const x = Math.round(X(s)) + 0.5, major = s % lab === 0;
        c.strokeStyle = major ? (cssv(cv, '--tick') || 'rgba(255,255,255,.22)') : line;
        c.beginPath(); c.moveTo(x, major ? TOP - 16 : TOP - 9); c.lineTo(x, TOP - 3); c.stroke();
        if (major) { c.fillStyle = mute; c.font = '600 11px Inter, "Plus Jakarta Sans", system-ui, sans-serif'; const w = c.measureText(s + 's').width; c.fillText(s + 's', x + 4 + w > W - 6 ? W - 6 - w : x + 4, TOP - 24); }
      }
      // flyer filmstrip
      const film = rows[0] && rows[0].type === 'film' ? rows[0] : null, clips = film ? api.clips() : [], tNow = api.t();
      c.fillStyle = mute; c.font = '700 12px Inter, "Plus Jakarta Sans", system-ui, sans-serif';
      if (film) c.fillText('Flyers', 14, film.y + film.h / 2);
      for (const cl of clips) {
        const x0 = X(cl.a), x1 = X(cl.b), y = film.y + 6, h = film.h - 12, w = Math.max(4, x1 - x0);
        const on = tNow >= cl.a && tNow <= cl.b;
        c.save(); rr(x0, y, w, h, 9); c.clip();
        c.fillStyle = field; c.fillRect(x0, y, w, h);
        if (cl.img) { const tw = h * cl.img.width / cl.img.height; for (let x = x0; x < x1; x += tw + 2) c.drawImage(cl.img, x, y, tw, h); }
        const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(10,11,12,0)'); g.addColorStop(1, 'rgba(10,11,12,.55)');
        c.fillStyle = g; c.fillRect(x0, y, w, h);
        c.restore();
        c.save(); rr(x0 + 0.5, y + 0.5, w - 1, h - 1, 9); c.lineWidth = on ? 2 : 1; c.strokeStyle = on ? acc : 'rgba(255,255,255,.16)';
        c.stroke(); c.restore();
        if (w > 22) { c.fillStyle = 'rgba(10,11,12,.82)'; rr(x0 + 4, y + 4, 18, 16, 6); c.fill(); c.fillStyle = '#fff'; c.font = '800 10px Inter, "Plus Jakarta Sans", system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(String(cl.n), x0 + 13, y + 12.5); c.textAlign = 'left'; }
      }
      const sr = rows.find(r => r.type === 'sfx'); if (sr) { // one small wave for every sound
        const cy = sr.y + sr.h / 2, S = api.sounds(); if (sr.y > TOP) { c.strokeStyle = line; c.lineWidth = 1; c.beginPath(); c.moveTo(0, sr.y + 0.5); c.lineTo(W, sr.y + 0.5); c.stroke(); } c.fillStyle = mute; c.font = '700 12px Inter, "Plus Jakarta Sans", system-ui, sans-serif'; c.fillText('Sound', 14, cy); c.save(); c.globalAlpha = api.quiet() ? 0.4 : 1; const own = api.sel();
        for (const q of S) { const x = X(q.t), hot = tNow >= q.t - 0.02 && tNow < q.t + 0.22, a = q.k === 'type' ? [5] : q.k === 'hit' ? [16, 11, 6, 3] : q.k === 'pop' || q.k === 'click' ? [11, 6] : q.k === 'out' ? [9, 7, 5, 3] : [5, 10, 13, 9, 4]; c.fillStyle = hot || q.id === own ? acc : cssv(cv, '--line2'); a.forEach((h, i) => { rr(x + (i - (q.k === 'hit' || q.k === 'pop' || q.k === 'click' || q.k === 'out' || q.k === 'type' ? 0 : (a.length - 1) / 2)) * 3.5 - 1, cy - h / 2, 2, h, 1); c.fill(); }); } c.restore();
      }
      // layers
      const selL = api.sel(), selK = api.selKey(), group = new Set(api.picks && api.picks().length > 1 ? api.picks() : []);
      for (const r of rows) {
        if (r.type === 'film' || r.type === 'sfx') continue;
        const cy = r.y + r.h / 2;
        c.strokeStyle = line; c.lineWidth = 1; c.beginPath(); c.moveTo(0, r.y + 0.5); c.lineTo(W, r.y + 0.5); c.stroke();
        if (r.type === 'layer') {
          const L = r.L, vis = api.visible(L), on = L === selL || group.has(L), ks = api.keys(L);
          if (group.has(L)) { c.fillStyle = 'rgba(200,241,53,.1)'; c.fillRect(0, r.y, W, r.h); c.fillStyle = acc; c.fillRect(0, r.y, 3, r.h); }
          if (on) { const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(200,241,53,.13)'); g.addColorStop(1, 'rgba(200,241,53,0)'); c.fillStyle = g; c.fillRect(0, r.y, W, r.h); }
          c.globalAlpha = vis ? 1 : 0.4;
          chev(14, cy, open.has(L), on ? ink : mute);
          c.fillStyle = on ? ink : mute; c.font = `${on ? 700 : 600} 12.5px Inter, "Plus Jakarta Sans", system-ui, sans-serif`;
          let nm = api.label(L); const lk = api.locked && api.locked(L); if (lk) { c.save(); c.strokeStyle = c.fillStyle; c.lineWidth = 1.4; c.beginPath(); c.arc(31, cy - 2.5, 2.8, Math.PI, 0); c.stroke(); c.fillRect(27, cy - 1.5, 8, 6.5); c.restore(); } c.fillText(short(nm, (busyRow_(L, on) || api.keyAt(L) >= 0 ? LW - 94 : LW - 14) - (lk ? 41 : 26)), lk ? 41 : 26, cy);
          const busyRow = on || hovL === L || noHover, here = api.keyAt(L) >= 0;
          if (busyRow || here) keyBtn(LW - 74, cy, here, on || here ? acc : mute); if (busyRow) trash(LW - 46, cy, mute); if (busyRow || !vis) eye(LW - 18, cy, vis, on ? ink : mute);
          c.globalAlpha = 1;
          const sp = api.span(L);
          if (sp) { const a = X(sp[0]), b = Math.max(a + 6, X(sp[1])); c.save(); c.fillStyle = on ? 'rgba(200,241,53,.16)' : cssv(cv, '--raise2'); c.strokeStyle = on ? cssv(cv, '--acc') : cssv(cv, '--line2'); rr(a, cy - 9, b - a, 18, 9); c.fill(); c.lineWidth = 1; c.stroke(); c.fillStyle = on ? cssv(cv, '--acc') : mute; c.font = '700 10px Inter, "Plus Jakarta Sans", system-ui, sans-serif'; if (b - a > 40) c.fillText(sp[2], a + 8, cy + 0.5); c.restore(); }
          // segmented strip between keys, dots at keys
          if (ks.length > 1) for (let j = 0; j < ks.length - 1; j++) {
            const a = X(ks[j].t) + 8, b = X(ks[j + 1].t) - 8; if (b <= a) continue;
            c.save(); c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = on ? mint : cssv(cv, '--line2');
            c.beginPath(); c.moveTo(a, cy); c.lineTo(b, cy); c.stroke(); c.restore();
          }
          ks.forEach((k, j) => { const s = (on && j === selK) || picked.has(k); diamond(X(k.t), cy, s ? 7 : 5.5, s ? mint : cssv(cv, '--panel'), s || on ? mint : mute, null); });
        } else if (r.type === 'group') {
          c.fillStyle = ink; c.font = '800 10.5px Inter, "Plus Jakarta Sans", system-ui, sans-serif'; chev(30, cy, true, mute); c.fillText('Transform', 40, cy + 0.5);
          c.fillStyle = mute; c.font = '600 10px Inter, "Plus Jakarta Sans", system-ui, sans-serif'; if (W - LW > 260) c.fillText('drag values · ◆ adds or removes a key at the playhead', LW + 8, cy + 0.5);
        } else {
          const L = r.L, ks = api.keys(L), on = L === selL;
          c.fillStyle = mute; c.font = '600 11px Inter, "Plus Jakarta Sans", system-ui, sans-serif'; c.fillText(r.label, 40, cy);
          const v = api.value(L, tNow)[r.p], vs = String(FMT[r.p](v));
          c.font = '700 11.5px Inter, "Plus Jakarta Sans", system-ui, sans-serif'; const vw = c.measureText(vs).width;
          c.save(); c.fillStyle = 'rgba(200,241,53,.08)'; rr(LW - 40 - vw - 10, cy - 10, vw + 12, 20, 6); c.fill(); c.restore();
          c.fillStyle = acc; c.fillText(vs, LW - 40 - vw - 4, cy + 0.5);
          keyBtn(LW - 18, cy, api.keyAt(L) >= 0, acc);
          if (!ks.length) { c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(LW, cy - 1, W - LW - PR, 2); continue; }
          let lo = Infinity, hi = -Infinity;
          for (const k of ks) { lo = Math.min(lo, k[r.p]); hi = Math.max(hi, k[r.p]); }
          const flat = hi - lo < 1e-6;
          const pad = 8, yv = v => flat ? cy : r.y + r.h - pad - (v - lo) / (hi - lo) * (r.h - 2 * pad);
          const pts = [];
          for (let i = 0; i <= 160; i++) { const tt = D * i / 160; pts.push([X(tt), yv(api.value(L, tt)[r.p])]); }
          const g = c.createLinearGradient(0, r.y, 0, r.y + r.h); g.addColorStop(0, 'rgba(200,241,53,.34)'); g.addColorStop(1, 'rgba(200,241,53,0)');
          c.beginPath(); c.moveTo(pts[0][0], r.y + r.h); for (const [x, y] of pts) c.lineTo(x, y); c.lineTo(pts[pts.length - 1][0], r.y + r.h); c.closePath();
          c.fillStyle = g; c.fill();
          c.save(); c.shadowColor = acc; c.shadowBlur = 8; c.strokeStyle = flat ? 'rgba(200,241,53,.45)' : acc; c.lineWidth = 2; c.lineJoin = 'round';
          c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore();
          ks.forEach((k, j) => { const s = (on && j === selK) || picked.has(k); c.save(); c.fillStyle = s ? '#fff' : acc; c.shadowColor = s ? '#fff' : acc; c.shadowBlur = s ? 14 : 6; c.beginPath(); c.arc(X(k.t), yv(k[r.p]), s ? 5 : 3.5, 0, 6.2832); c.fill(); c.restore(); });
        }
      }
      c.strokeStyle = line; c.beginPath(); c.moveTo(LW - 0.5, TOP); c.lineTo(LW - 0.5, H); c.stroke();
      if (drag && drag.mode === 'marquee' && drag.moved) {
        const x0 = Math.min(drag.x0, drag.x1), y0 = Math.min(drag.y0, drag.y1);
        c.save(); c.fillStyle = 'rgba(200,241,53,.10)'; c.strokeStyle = acc; c.lineWidth = 1; c.setLineDash([4, 3]);
        c.fillRect(x0, y0, Math.abs(drag.x1 - drag.x0), Math.abs(drag.y1 - drag.y0)); c.strokeRect(x0 + 0.5, y0 + 0.5, Math.abs(drag.x1 - drag.x0), Math.abs(drag.y1 - drag.y0)); c.restore();
      }
      if (drag && drag.mode === 'row' && drag.moved) { // where the layers will land, and what is being carried
        c.save(); c.fillStyle = acc; rr(4, drag.lineY - 1.5, W - 8, 3, 1.5); c.fill(); c.beginPath(); c.arc(7, drag.lineY, 4, 0, 6.2832); c.fill(); const nm = drag.ids.length > 1 ? drag.ids.length + ' layers' : api.label(drag.L); c.font = '600 12px Inter, "Plus Jakarta Sans", system-ui, sans-serif'; const w = Math.min(200, c.measureText(nm).width + 24); c.globalAlpha = 0.95; c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 12; rr(drag.x + 12, drag.y - 14, w, 28, 9); c.fillStyle = cssv(cv, '--raise2'); c.fill(); c.shadowBlur = 0; c.fillStyle = ink; c.fillText(nm, drag.x + 24, drag.y); c.restore();
      }
      if (drag && drag.mode === 'slide' && drag.moved) { const v = drag.dt || 0, nm = (v >= 0 ? '+' : '') + v.toFixed(2) + ' s', r = rows.find(q => q.type === 'layer' && q.L === drag.L); if (r) { c.save(); c.font = '700 11px Inter, "Plus Jakarta Sans", system-ui, sans-serif'; const w = c.measureText(nm).width + 16, x = Math.min(W - w - 6, Math.max(LW + 4, drag.x0 + v / D * (W - LW - PL - PR) - w / 2)), y = r.y > TOP + 20 ? r.y - 9 : r.y + r.h - 9; c.fillStyle = acc; rr(x, y, w, 20, 6); c.fill(); c.fillStyle = cssv(cv, '--on-acc') || '#10130a'; c.fillText(nm, x + 8, y + 10.5); c.restore(); } }
      // playhead with time bubble
      const px = Math.round(X(tNow)) + 0.5;
      const ph = cssv(cv, '--ph') || '#ffffff', phT = cssv(cv, '--phText') || '#0a0b0c';
      c.save(); c.strokeStyle = ph; c.globalAlpha = 0.9; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(px, TOP - 6); c.lineTo(px, H - 4); c.stroke(); c.restore();
      c.save(); c.fillStyle = ph; c.beginPath(); c.arc(px, TOP - 6, 4.5, 0, 6.2832); c.fill(); c.restore();
      const label = tc(tNow); c.font = '700 11px Inter, "Plus Jakarta Sans", system-ui, sans-serif';
      const bw = c.measureText(label).width + 16, bx = Math.min(W - bw - 4, Math.max(LW, px - bw / 2));
      c.save(); c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = 8; c.fillStyle = ph; rr(bx, 2, bw, 20, 4); c.fill(); c.restore();
      c.fillStyle = phT; c.fillText(label, bx + 8, 12.5);
    }
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const rowAt = y => rows.find(r => y >= r.y && y < r.y + r.h) || null;
    function hitKey(p, r) {
      if (!r || !r.L) return null;
      const ks = api.keys(r.L); let best = -1, bd = 10;
      ks.forEach((k, j) => { const d = Math.abs(X(k.t) - p.x); if (d < bd) { bd = d; best = j; } });
      return best >= 0 ? { L: r.L, i: best } : null;
    }
    const barAt = (p, r) => { if (!r || r.type !== 'layer' || p.x < LW || Math.abs(p.y - r.y - r.h / 2) > 8) return false; const ks = api.keys(r.L), sp = api.span(r.L); return (ks.length > 1 && p.x > X(ks[0].t) && p.x < X(ks[ks.length - 1].t)) || (!!sp && p.x >= X(sp[0]) && p.x <= Math.max(X(sp[0]) + 6, X(sp[1]))); };
    // right-click, or a long press on a name: the menu for whatever is there
    function what(p) { const r = rowAt(p.y); if (!r || r.type === 'sfx') return {}; if (r.type === 'film') { const cl = p.x >= LW && api.clips().find(q => p.x >= X(q.a) && p.x <= X(q.b)); return cl ? { clip: cl.n } : {}; } const k = p.x >= LW ? hitKey(p, r) : null; return { L: r.L, key: k ? k.i : -1 }; }
    cv.addEventListener('contextmenu', e => { e.preventDefault(); const p = pos(e); if (drag && drag.timer) return; if (e.pointerType === 'touch') return; drag = null; api.menu(what(p), { x: e.clientX, y: e.clientY }); draw(); });
    let press = null; const letGo = () => { if (press) { clearTimeout(press.timer); press = null; } };
    cv.addEventListener('pointerdown', e => {
      if (e.button === 2 || (e.button === 0 && e.ctrlKey && e.pointerType === 'mouse' && /Mac/.test(navigator.platform))) return;
      const p = pos(e), r = rowAt(p.y);
      if (e.pointerType !== 'mouse' && r && ((p.x < LW - 92 && p.x >= 26 && r.L) || (r.type === 'film' && p.x >= LW))) { const at = { x: e.clientX, y: e.clientY }; letGo(); press = { x: p.x, y: p.y, timer: setTimeout(() => { press = null; drag = null; if (navigator.vibrate) navigator.vibrate(12); api.menu(what(p), at); }, 520) }; }
      if (r && r.type === 'sfx') { const S = api.sounds() || [], q = S.reduce((b, v) => (Math.abs(X(v.t) - p.x) < Math.abs(X((b || v).t) - p.x) ? v : b || v), null); if (p.x >= LW && q && Math.abs(X(q.t) - p.x) < 12) { api.sound(q); draw(); return; } }
      if (r && r.type === 'group' && p.x < LW) { open.delete(r.L); draw(); return; }
      if (r && r.type === 'prop' && p.x < LW) {
        api.select(r.L, -1);
        if (p.x >= LW - 32) { api.toggleKey(r.L, snap(api.t())); draw(); return; }
        if (p.x >= LW - 110) { cv.setPointerCapture(e.pointerId); drag = { mode: 'scrub', L: r.L, p: r.p, x0: p.x, v0: api.value(r.L, api.t())[r.p], moved: false }; cv.style.cursor = 'ew-resize'; return; }
        draw(); return;
      }
      if (r && r.type === 'layer' && p.x < LW) {
        if (p.x >= LW - 32) { api.toggle(r.L); draw(); return; }
        if (p.x >= LW - 60) { api.remove(r.L); open.delete(r.L); draw(); return; }
        if (p.x >= LW - 88) { api.select(r.L, -1); api.toggleKey(r.L, snap(api.t())); draw(); return; }
        if (p.x < 26) { open.has(r.L) ? open.delete(r.L) : open.add(r.L); api.select(r.L, -1); draw(); return; }
        const G = api.picks();
        if (e.shiftKey || e.ctrlKey || e.metaKey) { api.choose(r.L, e); draw(); return; }
        if (!(G.length > 1 && G.includes(r.L))) api.select(r.L, -1);
        if (e.pointerType !== 'touch') { cv.setPointerCapture(e.pointerId); drag = { mode: 'row', L: r.L, y0: p.y, x0: p.x, moved: false, many: G.length > 1 }; }
        draw(); return;
      }
      if (r && r.type === 'film' && p.x >= LW) {
        const cl = api.clips().find(cl => p.x >= X(cl.a) && p.x <= X(cl.b));
        if (cl) { api.seek(snap(cl.open)); draw(); return; }
      }
      const k = hitKey(p, r);
      cv.setPointerCapture(e.pointerId);
      if (k) {
        const ko = api.keys(k.L)[k.i];
        if (e.shiftKey || e.ctrlKey || e.metaKey) { picked.has(ko) ? picked.delete(ko) : picked.add(ko); if (!picked.has(ko)) { draw(); return; } }
        else if (!picked.has(ko)) { picked = new Set([ko]); }
        api.select(k.L, k.i); api.seek(ko.t);
        const all = [];   // every selected key with the layer it belongs to
        for (const L of api.layers()) for (const q of api.keys(L)) if (picked.has(q)) all.push({ L, k: q, t0: q.t });
        drag = { mode: 'keys', grab: ko, gt: ko.t, x0: p.x, all, moved: false };
      }
      else if (barAt(p, r)) { // the bar itself: slide the whole layer in time, with every other chosen one
        const G = api.picks(), ids = G.length > 1 && G.includes(r.L) ? G : [r.L]; if (e.shiftKey || e.ctrlKey || e.metaKey) { api.choose(r.L, e); draw(); return; } if (ids.length < 2) api.select(r.L, -1); const S = api.slide(ids);
        drag = { mode: 'slide', S, room: S.length ? api.room(S) : [0, 0], x0: p.x, L: r.L, many: ids.length > 1, moved: false }; cv.style.cursor = 'grabbing';
      }
      else if (r && r.L && p.x >= LW && e.pointerType === 'mouse') {   // drag a box on a track to select keyframes
        if (!(e.shiftKey || e.ctrlKey || e.metaKey)) picked = new Set();
        api.select(r.L, -1);
        drag = { mode: 'marquee', x0: p.x, y0: p.y, x1: p.x, y1: p.y, base: new Set(picked), moved: false };
      }
      else {
        if (!(e.shiftKey || e.ctrlKey || e.metaKey)) picked = new Set();
        if (r && r.L) api.select(r.L, -1); drag = { mode: 'seek', x0: p.x };
        if (r && r.L && p.x >= LW && e.pointerType !== 'mouse') {   // long-press drops a keyframe
          const L = r.L, tt = snap(T(p.x));
          drag.timer = setTimeout(() => { if (drag && drag.mode === 'seek') { api.seek(tt); api.addKey(L, tt); drag = null; draw(); if (navigator.vibrate) navigator.vibrate(12); } }, 480);
        }
        api.seek(snap(T(p.x)));
      }
      draw();
    });
    cv.addEventListener('dblclick', e => {
      const p = pos(e), r = rowAt(p.y);
      if (r && r.type === 'layer' && p.x >= 26 && p.x < LW - 92 && api.editable && api.editable(r.L)) { api.editText(r.L); return; }   // double-click a text layer's name to edit its words
      if (!r || !r.L || p.x < LW) return;
      const tt = snap(T(p.x)); api.seek(tt); api.addKey(r.L, tt); draw();
    });
    cv.addEventListener('pointerleave', () => { cv.style.cursor = ''; if (hovL) { hovL = null; draw(); } });
    cv.addEventListener('pointermove', e => {
      if (press) { const p = pos(e); if (Math.hypot(p.x - press.x, p.y - press.y) > 8) letGo(); }
      if (!drag) { const r = rowAt(pos(e).y), L = r && r.type === 'layer' ? r.L : null; if (L !== hovL && e.pointerType === 'mouse') { hovL = L; draw(); } if (e.pointerType === 'mouse') { const q = pos(e); cv.style.cursor = hitKey(q, r) && q.x >= LW ? 'pointer' : barAt(q, r) ? 'grab' : ''; } return; }
      const p = pos(e);
      if (drag.mode === 'row') {
        if (!drag.moved && Math.abs(p.y - drag.y0) > 5) drag.moved = true; if (!drag.moved) return; cv.style.cursor = 'grabbing';
        const L = rows.filter(r => r.type === 'layer'), G = api.picks(), ids = G.length > 1 && G.includes(drag.L) ? G : [drag.L]; let k = L.findIndex(r => p.y < r.y + r.h / 2); if (k < 0) k = L.length; while (k < L.length && ids.includes(L[k].L)) k++;
        drag.ids = ids; drag.before = k < L.length ? L[k].L : null; drag.lineY = k < L.length ? L[k].y : H - 8; drag.x = p.x; drag.y = p.y; const box = cv.parentElement, b = box.getBoundingClientRect(); if (e.clientY < b.top + 26) box.scrollTop -= 8; else if (e.clientY > b.bottom - 26) box.scrollTop += 8; draw(); return;
      }
      if (drag.mode === 'slide') { if (!drag.moved && Math.abs(p.x - drag.x0) > 3) drag.moved = true; if (drag.moved && drag.S.length) { drag.dt = Math.max(drag.room[0], Math.min(drag.room[1], (p.x - drag.x0) / (W - LW - PL - PR) * api.D())); api.slideTo(drag.S, drag.dt); } draw(); return; }
      if (drag.mode === 'scrub') { const dx = p.x - drag.x0; if (Math.abs(dx) > 2) drag.moved = true; if (drag.moved) { let v = drag.v0 + Math.round(dx) * STEP[drag.p] * (e.shiftKey ? 10 : 1); if (drag.p === 'o') v = Math.min(1, Math.max(0, v)); if (drag.p === 's') v = Math.max(0.01, v); api.setProp(drag.L, drag.p, v); } draw(); return; }
      if (drag.mode === 'marquee') {
        drag.x1 = p.x; drag.y1 = p.y;
        if (!drag.moved && Math.hypot(p.x - drag.x0, p.y - drag.y0) > 4) drag.moved = true;
        if (drag.moved) {
          const xa = Math.min(drag.x0, drag.x1), xb = Math.max(drag.x0, drag.x1), ya = Math.min(drag.y0, drag.y1), yb = Math.max(drag.y0, drag.y1);
          picked = new Set(drag.base);
          for (const r of rows) {
            if (!r.L || r.type === 'group' || r.y + r.h < ya || r.y > yb) continue;
            for (const q of api.keys(r.L)) { const x = X(q.t); if (x >= xa - 5 && x <= xb + 5) picked.add(q); }
          }
        }
        draw(); return;
      }
      if (drag.mode === 'keys') {
        if (!drag.moved && Math.abs(p.x - drag.x0) > 3) drag.moved = true;
        if (drag.moved) {
          let dt = snap(T(p.x)) - snap(T(drag.x0));
          const lo = Math.min(...drag.all.map(a => a.t0)), hi = Math.max(...drag.all.map(a => a.t0));
          dt = Math.max(-lo, Math.min(api.D() - hi, dt));
          for (const a of drag.all) a.k.t = snap(a.t0 + dt);
          for (const L of new Set(drag.all.map(a => a.L))) api.sortKeys(L);
          api.seek(drag.grab.t); api.reselect(drag.grab);
        }
        draw(); return;
      }
      if (drag.mode === 'seek') { if (drag.timer && Math.abs(p.x - drag.x0) > 6) { clearTimeout(drag.timer); drag.timer = null; } api.seek(snap(T(p.x))); }
      else if (drag.moved || Math.abs(p.x - drag.x0) > 3) { drag.moved = true; const t = snap(T(p.x)); drag.i = api.moveKey(drag.L, drag.i, t); api.seek(t); }
      draw();
    });
    const up = e => { letGo();
      if (drag && drag.mode === 'row') { const d = drag; drag = null; cv.style.cursor = ''; if (e.type === 'pointerup') { if (d.moved) api.restack(d.ids, d.before); else if (d.many) api.select(d.L, -1); } draw(); return; }
      if (drag && drag.mode === 'slide') { const d = drag; drag = null; cv.style.cursor = ''; if (d.moved) api.commit(); else { api.select(d.L, -1); api.seek(snap(T(d.x0))); } draw(); return; }
      if (drag && drag.timer) clearTimeout(drag.timer); if (drag && drag.mode === 'marquee' && !drag.moved) { api.seek(snap(T(drag.x0))); } if (drag && (drag.mode === 'key' || drag.mode === 'keys' || drag.mode === 'scrub') && drag.moved) api.commit(); if (drag && drag.mode === 'scrub') cv.style.cursor = ''; drag = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    return { draw, rect: L => { const r = rows.find(q => q.type === 'layer' && q.L === L); return r ? { x: 22, y: r.y + 3, w: LW - 30, h: r.h - 6 } : null; }, expand: L => { open.add(L); draw(); }, picked: () => picked, clearPicked: () => { picked = new Set(); draw(); } };
  }

  function graph(cv, api) {
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, drag = null;
    const pad = 26, lo = -0.5, hi = 1.5;
    function fit() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth || 320; H = Math.round(W * 0.72);
      if (cv.style.height !== H + 'px') cv.style.height = H + 'px';
      const w = Math.round(W * dpr), h = Math.round(H * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    }
    const gx = u => pad + u * (W - 2 * pad), gy = v => H - pad - (v - lo) / (hi - lo) * (H - 2 * pad);
    function draw() {
      fit();
      const c = ctx, e = api.get();
      const ink = cssv(cv, '--ink'), mute = cssv(cv, '--mute'), line = cssv(cv, '--line'), acc = cssv(cv, '--acc'), field = cssv(cv, '--field');
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      c.strokeStyle = line; c.lineWidth = 1;
      for (let k = 0; k <= 4; k++) { const x = gx(k / 4); c.beginPath(); c.moveTo(x, pad * 0.5); c.lineTo(x, H - pad * 0.5); c.stroke(); }
      c.setLineDash([4, 4]);
      for (const v of [0, 1]) { c.beginPath(); c.moveTo(pad * 0.5, gy(v)); c.lineTo(W - pad * 0.5, gy(v)); c.stroke(); }
      c.setLineDash([]);
      c.font = '600 11px Inter, "Plus Jakarta Sans", system-ui, sans-serif'; c.fillStyle = mute; c.textBaseline = 'middle';
      c.fillText('start', 4, gy(0) - 9); c.fillText('end', 4, gy(1) - 9); c.fillText('time →', W - pad - 34, H - 10);
      if (!e) { c.fillStyle = mute; c.textAlign = 'center'; c.fillText('Select a keyframe that has another one after it', W / 2, H / 2); c.textAlign = 'left'; return; }
      const [x1, y1, x2, y2] = e;
      c.strokeStyle = mute; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(gx(0), gy(0)); c.lineTo(gx(x1), gy(y1)); c.stroke();
      c.beginPath(); c.moveTo(gx(1), gy(1)); c.lineTo(gx(x2), gy(y2)); c.stroke();
      const pts = [];
      for (let k = 0; k <= 80; k++) {
        const t = k / 80, X = 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3, Y = 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
        pts.push([gx(X), gy(Y)]);
      }
      const gr = c.createLinearGradient(0, gy(1.2), 0, gy(0)); gr.addColorStop(0, 'rgba(200,241,53,.32)'); gr.addColorStop(1, 'rgba(200,241,53,0)');
      c.beginPath(); c.moveTo(pts[0][0], gy(0)); for (const [x, y] of pts) c.lineTo(x, y); c.lineTo(pts[80][0], gy(0)); c.closePath(); c.fillStyle = gr; c.fill();
      c.save(); c.strokeStyle = acc; c.lineWidth = 3; c.shadowColor = acc; c.shadowBlur = 12; c.lineJoin = 'round';
      c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore();
      for (const [u, v] of [[0, 0], [1, 1]]) { c.fillStyle = ink; c.beginPath(); c.arc(gx(u), gy(v), 4, 0, 6.2832); c.fill(); }
      for (const [u, v] of [[x1, y1], [x2, y2]]) { c.save(); c.fillStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 14; c.beginPath(); c.arc(gx(u), gy(v), 8, 0, 6.2832); c.fill(); c.restore(); c.fillStyle = acc; c.beginPath(); c.arc(gx(u), gy(v), 4, 0, 6.2832); c.fill(); }
    }
    const pos = ev => { const r = cv.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
    cv.addEventListener('pointerdown', ev => {
      const e = api.get(); if (!e) return;
      const p = pos(ev);
      const d1 = Math.hypot(p.x - gx(e[0]), p.y - gy(e[1])), d2 = Math.hypot(p.x - gx(e[2]), p.y - gy(e[3]));
      if (Math.min(d1, d2) > 22) return;
      drag = d1 <= d2 ? 0 : 2; cv.setPointerCapture(ev.pointerId);
    });
    cv.addEventListener('pointermove', ev => {
      if (drag === null) return;
      const e = api.get().slice(), p = pos(ev);
      e[drag] = Math.round(Math.min(1, Math.max(0, (p.x - pad) / (W - 2 * pad))) * 100) / 100;
      e[drag + 1] = Math.round(Math.min(2, Math.max(-1, lo + (H - pad - p.y) / (H - 2 * pad) * (hi - lo))) * 100) / 100;
      api.set(e, false); draw();
    });
    const up = () => { if (drag !== null) { drag = null; api.set(api.get(), true); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    return { draw };
  }

  return { timeline, graph, snap, tc };
})();
