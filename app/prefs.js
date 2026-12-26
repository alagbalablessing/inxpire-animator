// Settings: how the app looks and runs on this computer or phone. Nothing here changes a design.
const Prefs = (() => {
  const $ = i => document.getElementById(i);
  const desk = () => window.inxpireDesktop && window.inxpireDesktop.prefs ? window.inxpireDesktop : null, phone = window.INXPIRE_APP === 'android';
  const START = { theme: 'dark', calm: false, quality: 'auto', gpu: true, start: 'home', intro: true, res: 1, fps: 30, ask: true }; let V = { ...START }, own = {}, box = null, A = null, back = null, changed = false;
  try { V = { ...START, ...JSON.parse(localStorage.getItem('inxpire-prefs') || '{}') }; const t = localStorage.getItem('inxpire-theme'); if (t) V.theme = t; } catch (e) { /* storage may be off */ }
  const keep = () => { try { localStorage.setItem('inxpire-prefs', JSON.stringify(V)); } catch (e) { /* only for now */ } }, bright = matchMedia('(prefers-color-scheme: light)'), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; if (t === 'button') e.type = 'button'; return e; };
  const theme = () => (V.theme === 'auto' ? (bright.matches ? 'light' : 'dark') : V.theme === 'light' ? 'light' : 'dark');
  function set(k, v) { V[k] = v; keep(); if (k === 'theme') { try { localStorage.setItem('inxpire-theme', v); } catch (e) { /* only for now */ } } if (k === 'calm') document.documentElement.classList.toggle('still', !!v); if (A) A.changed(k, v); }
  bright.addEventListener('change', () => { if (V.theme === 'auto' && A) A.changed('theme', 'auto'); });
  // the name of the graphics card, as the browser tells it
  let card; function gpuName() {
    if (card !== undefined) return card; card = ''; try { const c = document.createElement('canvas'), g = c.getContext('webgl'), x = g && g.getExtension('WEBGL_debug_renderer_info'); let n = g ? String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)) : ''; const m = n.match(/^ANGLE \([^,]*, ?(.+?)(?: \(0x[0-9a-f]+\))?(?: Direct3D.*| OpenGL.*|, .*)?\)$/i); if (m) n = m[1]; card = /swiftshader|llvmpipe|basic render|software/i.test(n) ? 'none' : n.replace(/\(R\)|\(TM\)|ANGLE Metal Renderer: /gi, '').trim(); const l = g && g.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); } catch (e) { card = ''; } return card;
  }

  /* ---- the window ---- */
  const seg = (k, opts, get = () => V[k], put = v => set(k, v)) => { const s = el('div', 'seg'); s.setAttribute('role', 'group'); for (const [v, n] of opts) { const b = el('button', '', n); b.setAttribute('aria-pressed', String(get() === v)); b.onclick = () => { put(v); s.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', String(q === b))); UI.thumbs(); }; s.append(b); } return s; };
  const sw = (get, put, name) => { const l = el('span', 'sw'), i = el('input'); i.type = 'checkbox'; i.checked = !!get(); i.setAttribute('aria-label', name); i.onchange = () => put(i.checked); l.append(i, el('i')); return l; };
  const row = (name, note, control) => { const r = el('div', 'prow'), t = el('div', 'pt'); t.append(el('b', '', name)); if (note) { const n = el('small', '', note); t.append(n); r.note = n; } r.append(t, control); if (control.classList.contains('sw')) { r.classList.add('tap'); r.onclick = e => { if (e.target.closest('.sw')) return; control.firstChild.click(); }; } if (control.classList.contains('seg')) control.setAttribute('aria-label', name); return r; };
  const group = (h, ...R) => { const g = el('section', 'pgrp'); g.append(el('h3', '', h)); const c = el('div', 'pcard'); c.append(...R.filter(Boolean)); g.append(c); return g; };
  const size = n => (n > 1e9 ? (n / 1e9).toFixed(1) + ' GB' : Math.max(1, Math.round(n / 1e6)) + ' MB');
  function body() {
    const D = desk(), out = [], n = gpuName(), using = n === 'none' ? 'No graphics card is in use right now.' : n ? `In use now: ${n}.` : '';
    out.push(group('Look',
      row('App colours', '', seg('theme', [['dark', 'Dark'], ['light', 'Light'], ['auto', phone ? 'Same as phone' : 'Same as computer']])),
      row('Easy view', 'Only the steps you need, in order.', sw(() => A.easy(), v => A.setEasy(v), 'Easy view')),
      row('Keep the app still', 'Stops the small pictures and menus from moving. Your designs still move.', sw(() => V.calm, v => set('calm', v), 'Keep the app still'))));
    let gpu; if (D) {
      gpu = row('Use the graphics card (GPU)', '', sw(() => own.gpu !== false, async v => { own.gpu = v; changed = true; await D.set('gpu', v); say(); }, 'Use the graphics card')); const again = el('button', 'btn sm pri', 'Restart now'); again.onclick = async () => { again.disabled = true; again.textContent = 'Saving first…'; await A.settle(); D.restart(); }; again.hidden = true; const say = () => { gpu.note.textContent = changed ? 'This starts working after a restart.' : `Smoother preview and faster videos. ${using} Turn it off if pictures go missing or the screen flickers.`; again.hidden = !changed; }; gpu.firstChild.append(el('small', '', '')); gpu.note = gpu.firstChild.lastChild; gpu.firstChild.append(again); say();
    } else gpu = row('Make videos with the graphics chip', `Faster. ${using} Turn it off if a video comes out broken.`, sw(() => V.gpu, v => set('gpu', v), 'Make videos with the graphics chip'));
    out.push(group('Speed', gpu,
      row('Preview quality', 'Your finished video is always full quality.', seg('quality', [['auto', 'Auto'], ['sharp', 'Sharp'], ['fast', 'Fast']])),
      A.canBig() ? row('Bigger AI', 'Names more of what is in your layers. Turn it off on a slow computer.', sw(() => A.big(), v => A.setBig(v), 'Bigger AI')) : null));
    out.push(group('When the app opens',
      row('Show first', '', seg('start', [['home', 'My projects'], ['last', 'My last project']])),
      row('Play the logo animation', '', sw(() => V.intro, v => set('intro', v), 'Play the logo animation'))));
    const V_ = [row('New projects export in', '', seg('res', [[1, '1080p'], [2, '4K']])), row('Frames a second', '60 is smoother and takes twice as long to make.', seg('fps', [[30, '30'], [60, '60']]))];
    if (D) { const where = el('div', 'pwhere'), p = el('button', 'btn sm', 'Choose a folder'), s = seg('ask', [[true, 'Ask me'], [false, 'One folder']], () => own.ask !== false, async v => { own.ask = v; if (!v && !own.folder) { const f = await D.folder(); if (f) own.folder = f; else { own.ask = true; paint(); return; } } await D.set('ask', own.ask); tell(); }), r = row('Save videos to', '', s), tell = () => { where.hidden = own.ask !== false; w.textContent = own.folder ? own.folder : 'No folder yet'; }, w = el('small'); p.onclick = async () => { const f = await D.folder(); if (f) { own.folder = f; tell(); } }; where.append(w, p); r.append(where); r.classList.add('wrapr'); tell(); V_.push(r); }
    out.push(group('Videos', ...V_));
    const used = row('Space your projects use', 'Counting…', el('span')), all = A.projects(); const count = navigator.storage && navigator.storage.estimate ? navigator.storage.estimate().then(e => size(e.usage || 0), () => '') : Promise.resolve(''); count.then(v => { used.note.textContent = `${all} project${all === 1 ? '' : 's'}${v ? ', ' + v : ''}, kept only on this ${phone || matchMedia('(pointer: coarse)').matches ? 'phone' : 'computer'}.`; });
    const rep = el('button', 'btn sm', 'Copy the report'); rep.onclick = async () => { let t = ''; try { t = D ? await D.report() : ''; } catch (e) { /* the page's own part is still useful */ } t = `InXpire Animator${window.INXPIRE_APP ? ' ' + window.INXPIRE_APP : ' web'}\n${navigator.userAgent}\nGraphics: ${n || 'unknown'}\nScreen: ${innerWidth} × ${innerHeight} at ${devicePixelRatio}\nMemory: ${navigator.deviceMemory || '?'} GB, ${navigator.hardwareConcurrency || '?'} cores\n${t}\n${A.log().join('\n')}`.trim(); try { if (D) await D.copy(t); else await navigator.clipboard.writeText(t); UI.toast('Copied. Paste it in a message'); } catch (e) { UI.toast('It could not be copied here'); } };
    const res = el('button', 'btn sm', 'Reset settings'); res.onclick = async () => { V = { ...START }; keep(); set('theme', V.theme); set('calm', V.calm); A.setEasy(false); if (D) { own = { ...own, ask: true }; await D.set('ask', true); if (own.gpu === false) { own.gpu = true; changed = true; await D.set('gpu', true); } } for (const k of ['quality', 'gpu', 'res', 'fps']) A.changed(k, V[k]); paint(); UI.toast('Settings are back to how they started'); };
    out.push(group('Help', used, row('If something goes wrong', 'Copies details about this device and the last errors. Your designs are not in it.', rep), row('Start over', 'Your projects stay.', res)));
    return out;
  }
  function paint() { const at = $('pfBody').scrollTop; $('pfBody').replaceChildren(...body()); $('pfBody').scrollTop = at; UI.thumbs(); }
  function hide() { if (!box || box.hidden) return false; box.classList.remove('open'); const b = box; setTimeout(() => { if (!b.classList.contains('open')) b.hidden = true; }, 170); if (back && back.focus) back.focus({ preventScroll: true }); return true; }
  async function show() {
    if (!A) return; UI.close(); back = document.activeElement; if (desk()) try { own = await desk().prefs(); } catch (e) { own = {}; }
    if (!box) { box = el('div'); box.id = 'prefs'; box.hidden = true; box.innerHTML = `<div class="pfbox glass" role="dialog" aria-modal="true" aria-labelledby="pfHd" tabindex="-1"><div class="pftop"><h2 id="pfHd">Settings</h2><button type="button" class="ib" id="pfX" aria-label="Close" title="Close">${UI.ic('M6 6l12 12M18 6L6 18', 20)}</button></div><div id="pfBody"></div></div>`; document.body.append(box);
      box.addEventListener('pointerdown', e => { if (e.target === box) hide(); }); box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); hide(); } if (e.key === 'Tab') { const F = [...box.querySelectorAll('button:not(:disabled):not([hidden]),input')].filter(q => q.offsetParent), i = F.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === F.length - 1) { e.preventDefault(); F[e.shiftKey ? F.length - 1 : 0].focus(); } } }); }
    $('pfX').onclick = hide; box.hidden = false; paint(); $('pfBody').scrollTop = 0; void box.offsetWidth; box.classList.add('open'); box.firstChild.focus({ preventScroll: true }); UI.thumbs();
  }
  document.documentElement.classList.toggle('still', !!V.calm);
  return { show, hide, set, theme, get: k => V[k], get still() { return !!V.calm; }, get open() { return !!box && !box.hidden; }, setup: a => { A = a; } };
})();
