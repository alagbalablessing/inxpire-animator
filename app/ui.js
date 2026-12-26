// Interface pieces that know nothing about the project: menus, popovers, folding sections, sliding thumbs, short notices.
const UI = (() => {
  const phone = matchMedia('(max-width:679px),(max-width:959px) and (max-height:520px)');
  const svg = (d, s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${/^</.test(d) ? d : `<path d="${d}"/>`}</svg>`;
  const ICON = {
    edit: 'M13.5 6.5l4 4M4 20l1-4.5L16.2 4.3a1.8 1.8 0 012.5 0l1 1a1.8 1.8 0 010 2.5L8.5 19z', look: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4', play: 'M7 5v14l11-7z', copy: 'M9 9h11v11H9zM15 9V4H4v11h5', clone: '<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6.5A2.5 2.5 0 0013.5 4h-7A2.5 2.5 0 004 6.5v7A2.5 2.5 0 006.5 16H8M14 11.5v5M11.5 14h5"/>', paste: 'M9 4h6v3H9zM9 5H6v15h12V5h-3M9 12h6M9 16h4',
    name: 'M4 7V5h12v2M10 5v14M7.5 19h5M19 9v10M17 9h4M17 19h4', swap: 'M4 8h13l-3-3M20 16H7l3 3', key: 'M12 4l8 8-8 8-8-8z', here: 'M12 4v16M4 12h5M15 12h5M6.5 9.5L9 12l-2.5 2.5M17.5 9.5L15 12l2.5 2.5',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', off: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><path d="M4 20L20 4"/>', solo: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 018 0v3"/>', unlock: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 017.6-1.8"/>',
    front: 'M12 20V8M7 12.5L12 8l5 4.5M5 4h14', up: 'M12 19V6M6.5 11L12 6l5.5 5', down: 'M12 5v13M6.5 13l5.5 5 5.5-5', back: 'M12 4v12M7 11.5L12 16l5-4.5M5 20h14', bin: 'M4 7h16M10 4h4M6 7l1 13h10l1-13M10 11v5M14 11v5', save: 'M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14', none: 'M5 5l14 14M12 4l8 8-3 3M9.5 6.5L4 12l8 8 3-3', fx: 'M9.5 20c1.7 0 2.4-1.2 2.8-3.4l1.6-9C14.300 5.300 15 4 16.800 4M8.500 10.500h8M15 15l4.500 5M19.500 15L15 20', down2: 'M6 9l6 6 6-6', ban: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
    spark: '<path d="M11 3l1.9 5.6 5.6 1.9-5.6 1.9L11 18l-1.9-5.6-5.6-1.9 5.6-1.9z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>', bolt: 'M13 3L5 13.5h6L10 21l9-11h-6.5z', bulb: 'M9 18h6M10 21h4M12 3a6 6 0 00-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0012 3z', undo: 'M8 5L4 9l4 4M4 9h10a5.5 5.5 0 010 11h-3', plus: 'M12 5v14M5 12h14', stop: '<rect x="6" y="6" width="12" height="12" rx="3"/>',
    mix: 'M4 7h3.5c5 0 5 10 10 10H20M4 17h3.5c1.6 0 2.7-1 3.6-2.3M13.4 9.3C14.3 8 15.5 7 17.5 7H20M17.5 4l3 3-3 3M17.5 14l3 3-3 3', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M5.6 5.6L7 7M17 17l1.4 1.4M3 12h2M19 12h2M5.6 18.4L7 17M17 7l1.4-1.4"/>', moon: 'M20 14.5A8.5 8.5 0 019.5 4 8 8 0 1020 14.5z', up2: 'M12 16V5m0 0L7.5 9.5M12 5l4.5 4.5M5 19.5h14', drop: 'M12 3.5s6 6.3 6 10.5a6 6 0 01-12 0c0-4.2 6-10.5 6-10.5z',
    hand: 'M5 3.5l14.5 8-6.2 1.7-2.9 5.8z', gem: 'M7 4h10l4 5.5L12 20 3 9.5zM3 9.5h18M9 9.5L12 20l3-10.5M7 4l2 5.5L12 4l3 5.5L17 4', al: 'M4 6h16M4 11h10M4 16h13M4 21h7', ac: 'M4 6h16M7 11h10M5.5 16h13M8.5 21h7', ar: 'M4 6h16M10 11h10M7 16h13M13 21h7',
    slow: '<path d="M4.5 18a9 9 0 1115 0"/><path d="M12 14L7 10.5"/><circle cx="12" cy="14" r="1.3" fill="currentColor"/>', mid: '<path d="M4.5 18a9 9 0 1115 0"/><path d="M12 14V8"/><circle cx="12" cy="14" r="1.3" fill="currentColor"/>', quick: '<path d="M4.5 18a9 9 0 1115 0"/><path d="M12 14l5-3.5"/><circle cx="12" cy="14" r="1.3" fill="currentColor"/>', r45: '<rect x="5.5" y="4" width="13" height="16" rx="2.5"/>', r34: '<rect x="6" y="4" width="12" height="16" rx="2.5"/>', r11: '<rect x="5" y="5" width="14" height="14" rx="2.5"/>',
    fill: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 15.5l4.5-4.5 4 4 3-3 4.5 4.5"/><circle cx="15.5" cy="8.5" r="1.2"/>', whole: '<rect x="3.5" y="3.5" width="17" height="17" rx="3" stroke-dasharray="2.5 2.6"/><rect x="6.5" y="8" width="11" height="8" rx="1.5"/>',
    pause: '<circle cx="12" cy="12" r="8.5"/><path d="M10 9v6M14 9v6"/>', curve: 'M4 19c9 0 7-14 16-14', stack: 'M12 4l8.5 4.5L12 13 3.5 8.5zM4 13l8 4.5 8-4.5', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', gap: 'M5 5v14M19 5v14M9 12h6M10.5 10L8.5 12l2 2M13.5 10l2 2-2 2', target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>', steps: 'M4 6h7M7.5 12h7M11 18h9', size: 'M4 14v6h6M20 10V4h-6M4 20l6.5-6.5M20 4l-6.5 6.5', turn: 'M19.5 12a7.5 7.5 0 11-2.3-5.4M19.5 3.5V8H15', half: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 010 17z" fill="currentColor"/>', type: 'M3 18l4.5-12L12 18M4.5 14h6M21 11v7M21 14.5a3 3 0 11-6 0 3 3 0 016 0z', bold: 'M7 5h6a3.5 3.5 0 010 7H7zM7 12h7a3.5 3.5 0 010 7H7z',
    lh: 'M11 6h9M11 12h9M11 18h9M5.5 5v14M3.5 7l2-2 2 2M3.5 17l2 2 2-2', track: 'M8 14l4-10 4 10M9.5 11h5M4 19h16M6 17l-2 2 2 2M18 17l2 2-2 2', soft: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8.5" stroke-dasharray="1.5 3.2"/>', shade: '<rect x="4" y="4" width="12" height="12" rx="3"/><path d="M19.5 9v7.5a3 3 0 01-3 3H9"/>', corner: 'M5 20v-8a7 7 0 017-7h8', crease: 'M4 6l8-2 8 2v14l-8-2-8 2zM12 4v14', arcs: 'M3 18.5a13 13 0 0118 0M3 12a17 17 0 0118 0', tag: 'M4 4h7.5L20 12.5 12.5 20 4 11.5zM8 8h.01', loop: 'M4 12a5 5 0 015-5h9M15.5 4.5L18 7l-2.5 2.5M20 12a5 5 0 01-5 5H6M8.5 19.5L6 17l2.5-2.5', leave: 'M13 4h6v16h-6M4 12h10M10.5 8.5L14 12l-3.5 3.5', frame: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 7h8v10H8z" stroke-dasharray="2 2.2"/>',
    angle: 'M4 19h16M4 19L15 6M12 19a8 8 0 00-2.8-6', wave: 'M3 12c2.2-6 4.3-6 6 0s3.8 6 6 0 3.8-6 6 0', flake: 'M12 3.5v17M4.6 7.8l14.8 8.5M19.4 7.8L4.6 16.3M10 5l2 2 2-2M10 19l2-2 2 2', grain: '<path d="M6 6h.01M12 5h.01M18 7h.01M8 11h.01M14 10h.01M19 13h.01M5 15h.01M11 16h.01M16 18h.01M8 20h.01" stroke-width="2.6"/>', edges: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><ellipse cx="12" cy="12" rx="5" ry="4"/>', cam: 'M3.5 8.5a2 2 0 012-2H13a2 2 0 012 2v7a2 2 0 01-2 2H5.5a2 2 0 01-2-2zM15 11l5.5-3v8L15 13', film: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M8 5v14M16 5v14M3.5 12H8M16 12h4.5"/>', clear: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 12h8V4M12 20v-8h8"/>', magnet: 'M6 4v8a6 6 0 0012 0V4M6 8h4M14 8h4M10 4v8a2 2 0 004 0V4M6 4h4M14 4h4', wide: 'M3.5 12h17M7 8.5L3.5 12 7 15.5M17 8.5l3.5 3.5-3.5 3.5', tall: 'M12 3.5v17M8.5 7L12 3.5 15.5 7M8.5 17l3.5 3.5 3.5-3.5', mixed: '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>', caps: 'M3 18l4-11 4 11M4.5 14.5h5M13 18l4-11 4 11M14.5 14.5h5', ital: 'M10 5h8M6 19h8M14 5l-4 14', boxed: '<rect x="3.5" y="6" width="17" height="12" rx="3"/><path d="M8 12h8"/>', ring: '<circle cx="12" cy="12" r="8"/>', cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5',
    sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M15.500 9a4.200 4.200 0 010 6M18 6.500a8 8 0 010 11"/>', mute: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>',
    wind: 'M3 9h11a2.5 2.5 0 10-2.5-2.5M3 13h15a2.5 2.5 0 11-2.5 2.5M3 17h7', merge: 'M5 5l7 7 7-7M12 12v8M8.5 16.5L12 20l3.5-3.5', split: 'M12 20v-8M12 12L6 6M12 12l6-6M6 10V6h4M18 10V6h-4', tick: 'M5.5 12.5l4.2 4.2L18.5 7.5',
    left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6', text: 'M5 6V4h14v2M12 4v16M9 20h6', image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4', shape: '<circle cx="9" cy="9" r="5"/><path d="M13 13h7v7h-7z"/>', grid: 'M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16', go: 'M5 12h13M12 6l6 6-6 6', more: '<circle cx="6" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="18" cy="12" r="1.2" fill="currentColor"/>',
  };
  const ic = (k, s) => svg(ICON[k] || k, s);

  /* ---- one floating thing at a time ---- */
  let live = null;
  function close(keepFocus) {
    if (!live) return; const q = live; live = null; q.scrim.remove(); q.el.classList.remove('open', 'sheeted'); removeEventListener('resize', close0); removeEventListener('blur', close0); q.done(); if (!keepFocus && q.back && q.back.isConnected) q.back.focus({ preventScroll: true });
  }
  const close0 = () => close(true);
  function float(el, place, done) {
    close(true); const scrim = document.createElement('div'); scrim.className = 'scrim' + (phone.matches ? ' dim' : ''); document.body.append(scrim, el); live = { el, scrim, done, back: document.activeElement };
    scrim.addEventListener('pointerdown', e => { e.preventDefault(); if (e.button !== 2) close(); });
    scrim.addEventListener('contextmenu', e => { e.preventDefault(); close(); const n = document.elementFromPoint(e.clientX, e.clientY); if (n) n.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY, button: 2 })); });
    addEventListener('resize', close0); addEventListener('blur', close0);
    el.classList.toggle('sheeted', phone.matches); if (phone.matches) { el.style.left = el.style.top = ''; } else { const w = el.offsetWidth, h = el.offsetHeight, [x, y, ox, oy] = place(w, h), X = Math.max(8, Math.min(innerWidth - w - 8, x)), Y = Math.max(8, Math.min(innerHeight - h - 8, y)); el.style.left = X + 'px'; el.style.top = Y + 'px'; el.style.transformOrigin = `${ox === undefined ? x - X : ox}px ${oy === undefined ? y - Y : oy}px`; }
    el.offsetWidth; el.classList.add('open');
  }
  // items: { label, icon, key, run, danger, off, on } or '-' or { row: [items shown as icons], label } or { curves: [...] }
  function menu(items, at, o = {}) {
    const M = document.createElement('div'); M.className = 'menu glass'; M.tabIndex = -1; M.setAttribute('role', 'menu'); if (o.title) M.setAttribute('aria-label', o.title); const runs = [];
    if (o.title) { const h = document.createElement('div'); h.className = 'mhead'; if (o.pic) h.append(o.pic); const b = document.createElement('b'); b.textContent = o.title; h.append(b); M.append(h); }
    const btn = (q, cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls + (q.danger ? ' danger' : ''); b.setAttribute('role', q.on === undefined ? 'menuitem' : 'menuitemcheckbox'); if (q.on !== undefined) b.setAttribute('aria-checked', !!q.on); b.disabled = !!q.off; b.tabIndex = -1; b.dataset.i = runs.push(q.run) - 1; return b; };
    let sep = true; for (const q of items) {
      if (!q) continue; if (q === '-') { if (!sep) { const s = document.createElement('i'); s.className = 'msep'; M.append(s); sep = true; } continue; } sep = false;
      if (q.row) { const r = document.createElement('div'); r.className = 'mrow'; r.setAttribute('role', 'group'); r.setAttribute('aria-label', q.label); const s = document.createElement('span'); s.textContent = q.label; if (q.stack) r.classList.add('stack'); const g = document.createElement('div'); g.append(...q.row.map(z => { const b = btn(z, 'mi'); b.innerHTML = z.svg || ic(z.icon); b.title = z.label; b.setAttribute('aria-label', z.label); return b; })); r.append(s, g); M.append(r); continue; }
      const b = btn(q, 'mb'), l = document.createElement('span'); b.innerHTML = q.icon ? ic(q.icon) : ''; l.textContent = q.label; b.append(l); if (q.key && !phone.matches) { const k = document.createElement('kbd'); k.textContent = q.key; b.append(k); } M.append(b);
    }
    while (M.lastElementChild && M.lastElementChild.className === 'msep') M.lastElementChild.remove();
    M.addEventListener('contextmenu', e => e.preventDefault());
    M.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const f = runs[b.dataset.i]; close(true); if (f) f(); });
    M.addEventListener('pointermove', e => { const b = e.target.closest('button'); if (b && !b.disabled && b !== document.activeElement && e.pointerType === 'mouse') b.focus({ preventScroll: true }); });
    M.addEventListener('keydown', e => {
      e.stopPropagation(); const B = [...M.querySelectorAll('button:not(:disabled)')], i = B.indexOf(document.activeElement), go = j => { e.preventDefault(); B[(j + B.length) % B.length].focus(); };
      if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); close(); } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') go(i + 1); else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') go(i < 0 ? -1 : i - 1); else if (e.key === 'Home') go(0); else if (e.key === 'End') go(-1);
      else if (e.key.length === 1 && /\S/.test(e.key)) { const j = B.findIndex((b, k) => k > i && b.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase())); if (j >= 0) go(j); }
    });
    float(M, () => [at.x, at.y], () => { M.classList.add('bye'); setTimeout(() => M.remove(), 160); }); M.focus({ preventScroll: true }); return M;
  }
  // words on a button keep an icon in front of them
  function dress(root = document) { root.querySelectorAll('[data-ic]').forEach(b => { if (b.querySelector('.bt')) return; const s = document.createElement('span'); s.className = 'bt'; s.textContent = b.textContent; b.innerHTML = ic(b.dataset.ic); b.append(s); }); }
  const say = (b, text) => { const s = b.querySelector('.bt') || b; if (s.textContent !== text) s.textContent = text; };
  function pop(el, anchor, done, left) { // an element that already exists, hung under its button
    if (live && live.el === el) { close(); return; } const r = anchor.getBoundingClientRect(); el.hidden = false; anchor.setAttribute('aria-expanded', 'true');
    float(el, w => { const x = left ? r.left : r.right - w; return [x, r.bottom + 8, r.left + r.width / 2 - Math.max(8, x), 0]; }, () => { anchor.setAttribute('aria-expanded', 'false'); setTimeout(() => { if (!live || live.el !== el) el.hidden = true; }, 170); if (done) done(); }); el.focus({ preventScroll: true });
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && live) { e.stopPropagation(); e.preventDefault(); close(); } }, true);

  /* ---- a short notice, with an optional way back ---- */
  let note = null, timer = 0;
  function toast(text, act) {
    if (!note) { note = document.createElement('div'); note.className = 'toast glass'; note.setAttribute('role', 'status'); document.body.append(note); }
    const s = document.createElement('span'); s.textContent = text; note.replaceChildren(s); if (act) { const b = document.createElement('button'); b.type = 'button'; b.textContent = act.label; b.addEventListener('click', () => { note.classList.remove('open'); act.run(); }); note.append(b); }
    const f = document.getElementById('frame'), r = f && f.getBoundingClientRect(); note.style.left = (r && r.width ? r.left + r.width / 2 : innerWidth / 2) + 'px'; note.style.top = Math.max(70, Math.min(innerHeight - 120, r && r.width ? r.bottom - 58 : innerHeight - 140)) + 'px';
    note.offsetWidth; note.classList.add('open'); clearTimeout(timer); timer = setTimeout(() => note.classList.remove('open'), act ? 5200 : 1900);
  }

  /* ---- segmented controls: one raised thumb that slides to the chosen part ---- */
  const SEG = '.seg,.subtabs', seen = new WeakSet();
  function place(s) {
    const b = [...s.children].find(q => q.getAttribute('aria-pressed') === 'true' || q.getAttribute('aria-selected') === 'true' || q.classList.contains('on')); if (!b || !b.offsetWidth) { s.classList.remove('has', 'slide'); return; }
    const S = s.style, v = [b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight].map(q => q + 'px'); ['--tx', '--ty', '--tw', '--th'].forEach((k, i) => { if (S.getPropertyValue(k) !== v[i]) S.setProperty(k, v[i]); });
    if (!s.classList.contains('has')) { s.classList.add('has'); requestAnimationFrame(() => requestAnimationFrame(() => s.classList.contains('has') && s.classList.add('slide'))); }
  }
  const RO = 'ResizeObserver' in window ? new ResizeObserver(E => E.forEach(e => place(e.target))) : null;
  const seg = s => { if (!seen.has(s)) { seen.add(s); RO && RO.observe(s); } place(s); };
  function thumbs() {
    document.querySelectorAll(SEG).forEach(seg);
    new MutationObserver(M => { const S = new Set(); for (const m of M) { const T = m.target; if (m.type === 'attributes') { const p = T.parentElement; if (p && p.matches(SEG)) S.add(p); } else { if (T.matches && T.matches(SEG)) S.add(T); for (const n of m.addedNodes) if (n.nodeType === 1 && n.tagName !== 'SPAN') { if (n.matches(SEG)) S.add(n); n.querySelectorAll(SEG).forEach(q => S.add(q)); } } } S.forEach(seg); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-selected', 'class'] });
  }

  /* ---- sections that fold away, and remember it ---- */
  const CHEV = svg('M6 9l6 6 6-6', 14), F = [];
  function fold(card, key, get, set, changed) {
    const h = card.querySelector(':scope>h3,:scope>.hd>h3'); if (!h || h.querySelector('button')) return; const b = document.createElement('button'), s = document.createElement('span'), em = document.createElement('em'), start = !card.classList.contains('fold');
    b.type = 'button'; s.className = 'ft'; s.textContent = h.textContent; b.append(s, em); b.insertAdjacentHTML('beforeend', CHEV); h.replaceChildren(b); card.classList.add('fold');
    const q = { card, b, em, set: (on, keep) => { card.classList.toggle('open', on); b.setAttribute('aria-expanded', on); if (keep) { card.classList.toggle('roll', on); set(key, on === start ? undefined : on); changed && changed(card, on); } hint(q); } }; F.push(q);
    b.addEventListener('click', () => q.set(!card.classList.contains('open'), true)); const was = get(key); q.set(was === undefined ? start : was);
  }
  // a folded section still says what is chosen inside it
  const hint = q => { const on = q.card.classList.contains('open'), p = on ? null : q.card.querySelector('.sty.on b,.tile[aria-pressed=true] span,.bgtpl [aria-pressed=true] span'), v = p ? p.textContent : ''; if (q.em.textContent !== v) q.em.textContent = v; };
  const hints = () => { for (const q of F) if (q.card.offsetParent && !q.card.classList.contains('open')) hint(q); };
  const inside = root => F.filter(q => root.contains(q.card) && !q.card.hidden && q.card.offsetParent);
  const sections = root => inside(root).length;
  const allOpen = root => inside(root).some(q => q.card.classList.contains('open'));
  const foldAll = (root, on) => inside(root).forEach(q => q.set(on, true));
  const reveal = card => { const q = F.find(z => z.card === card); if (q && !card.classList.contains('open')) q.set(true, true); };
  const title = (h, text) => { const s = h.querySelector('.ft') || h; if (s.textContent !== text) s.textContent = text; };

  return { ic, svg, dress, say, menu, pop, close, toast, thumbs, fold, hints, sections, allOpen, foldAll, reveal, title, get open() { return !!live; } };
})();
