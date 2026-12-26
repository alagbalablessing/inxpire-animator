// What this device can carry, and a guard for phones that run out of memory: when the page is closed that way,
// the next visit opens in a lighter mode instead of loading the same thing and closing again.
const Device = (() => {
  const KEY = 'inxpire-device', now = Date.now(), MIN = 60e3; let m = {}; try { m = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { /* storage may be off */ }
  const touch = matchMedia('(pointer: coarse)').matches, phone = touch && Math.min(screen.width, screen.height) < 600, ram = navigator.deviceMemory || 0;
  const died = touch && !!m.at && !m.bye && now - m.beat < 4 * MIN; // the last visit stopped without a goodbye
  const hits = (m.hits || []).filter(t => now - t < 10 * MIN); if (died) hits.push(now);
  const calm = died ? now + 3 * 24 * 60 * MIN : m.calm > now ? m.calm : 0, level = calm ? 2 : phone || (touch && ram && ram <= 4) ? 1 : 0;
  // pic: widest flyer kept, dpr: preview sharpness, samples: smooth edges in 3D, layer: pixels kept for each design pixel, steps: undo
  const P = [{ pic: 1080, small: 0, dpr: 2, samples: 4, layer: 2.4, loose: 3600, steps: 120, pool: 6 }, { pic: 864, small: 360, dpr: 1.75, samples: 2, layer: 1.2, loose: 1500, steps: 40, pool: 3 }, { pic: 600, small: 300, dpr: 1.25, samples: 1, layer: 0.85, loose: 1000, steps: 20, pool: 2 }][level];
  const put = () => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { /* storage may be off */ } };
  m = { at: now, beat: now, bye: 0, hits, calm }; if (touch) { put(); setInterval(() => { if (!m.bye) { m.beat = Date.now(); put(); } }, 4000); }
  const bye = v => { m.bye = v ? 1 : 0; m.beat = Date.now(); if (touch) put(); };
  addEventListener('pagehide', () => bye(1)); addEventListener('pageshow', () => bye(0)); document.addEventListener('visibilitychange', () => bye(document.hidden));
  // a picture made smaller in halves, so it stays clean. The canvas is handed back; the caller lets it go
  function shrink(src, k) {
    const w = Math.max(1, Math.round(src.width * k)), h = Math.max(1, Math.round(src.height * k)); let a = src, aw = src.width, ah = src.height;
    for (;;) { const last = aw <= w * 2 && ah <= h * 2, nw = last ? w : Math.max(w, aw >> 1), nh = last ? h : Math.max(h, ah >> 1), c = document.createElement('canvas'); c.width = nw; c.height = nh; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, aw, ah, 0, 0, nw, nh); if (a !== src) free(a); a = c; aw = nw; ah = nh; if (last) return c; }
  }
  const free = c => { if (!c) return; if (c.close) c.close(); else if ('width' in c) { c.width = 0; c.height = 0; } }; // phones count a canvas until it is emptied
  const fit = (c, k) => { if (k >= 0.93) return c; const o = shrink(c, k); free(c); return o; };
  return { ...P, level, lite: level > 0, phone, died, safe: hits.length > 1, shrink, free, fit, fitLayer: (c, w) => fit(c, Math.min(1, w * P.layer / c.width)), fitLoose: c => fit(c, Math.min(1, P.loose / Math.max(c.width, c.height))), calmDown: () => { m.hits = []; put(); }, full: () => { m.calm = 0; m.hits = []; put(); } };
})();
// A helper file that is fetched when it is needed. A weak network gets three more tries before anybody is told.
const getJS = async (src, what) => {
  for (let i = 0; ; i++) {
    try { return await new Promise((ok, no) => { const s = document.createElement('script'); s.src = i ? src + '?try=' + i : src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('net')); }; document.head.appendChild(s); }); }
    catch (e) { if (i > 2) { const er = new Error(`the ${what} did not download. Check your internet, then try again`); er.net = true; throw er; } await new Promise(r => setTimeout(r, [500, 1500, 3000][i])); }
  }
};
