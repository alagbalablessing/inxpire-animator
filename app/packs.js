// Presets made after the app. A preset is one file: it brings its own drawing, its movement and its own settings, and finds its section by itself.
// Only files signed by InXpire open, so a file from a stranger can never run in here.
const Packs = (() => {
  const KEY = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEwGQ0W4uskQCKRRUq4RRZYJJGRketD8ypcsOAPgQ16rEgwXVbmu9tgIlmjQnuqyvZ34Ig5F0nahepk3ye0P2gfg==';
  const on = !!(window.INXPIRE_HOSTED || window.INXPIRE_PACKS), LIST = {}, stages = new WeakMap(), logos = new WeakMap(), tex = new Map(); let dbP = null, App = null;
  const isPack = f => /\.inxpreset$/i.test(f.name || ''), key = id => 'pk-' + id, of = k => (isKey(k) ? LIST[String(k).replace(/^(m-)?pk-/, '')] : null) || null, isKey = k => /^(m-)?pk-/.test(String(k || ''));
  const open = () => dbP || (dbP = new Promise((res, rej) => { let r; try { r = indexedDB.open('inxpire-presets', 1); } catch (e) { rej(e); return; } r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onerror = () => rej(r.error); r.onsuccess = () => res(r.result); setTimeout(() => rej(new Error('storage did not answer')), 6000); }).catch(e => { dbP = null; throw e; }));
  const run = (mode, f) => open().then(db => new Promise((res, rej) => { const tx = db.transaction('p', mode), q = f(tx.objectStore('p')); tx.oncomplete = () => res(q && q.result); tx.onerror = tx.onabort = () => rej(tx.error || new Error('storage is full')); }));
  // unpacking, for older phones and browsers that cannot do it themselves
  function unsqueeze(u) {
    let at = 0, hold = 0, n = 0, out = new Uint8Array(Math.max(1 << 16, u.length * 5)), o = 0; const need = k => { if (o + k > out.length) { const b = new Uint8Array(Math.max(out.length * 2, o + k)); b.set(out.subarray(0, o)); out = b; } };
    const bits = k => { while (n < k) { if (at >= u.length) throw new Error('is damaged. Download it again'); hold |= u[at++] << n; n += 8; } const v = hold & ((1 << k) - 1); hold >>>= k; n -= k; return v; };
    const tree = L => { const c = new Uint16Array(16), s = new Uint16Array(L.length), p = new Uint16Array(16); for (const l of L) c[l]++; c[0] = 0; for (let i = 1; i < 16; i++) p[i] = p[i - 1] + c[i - 1]; L.forEach((l, i) => { if (l) s[p[l]++] = i; }); return { c, s }; };
    const pick = T => { let code = 0, first = 0, i = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = T.c[l]; if (code - c < first) return T.s[i + code - first]; i += c; first = (first + c) << 1; code <<= 1; } throw new Error('is damaged. Download it again'); };
    const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], OR = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
    for (let last = 0; !last;) {
      last = bits(1); const type = bits(2); if (type === 3) throw new Error('is damaged. Download it again');
      if (!type) { hold = n = 0; const k = u[at] | u[at + 1] << 8; at += 4; need(k); out.set(u.subarray(at, at + k), o); at += k; o += k; continue; }
      let A, B; if (type === 1) { A = tree(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8))); B = tree(Array(30).fill(5)); }
      else { const a = bits(5) + 257, b = bits(5) + 1, c = bits(4) + 4, L = Array(19).fill(0); for (let i = 0; i < c; i++) L[OR[i]] = bits(3); const T = tree(L), Q = []; while (Q.length < a + b) { const s = pick(T); if (s < 16) Q.push(s); else { const v = s === 16 ? Q[Q.length - 1] : 0; let k = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (k--) Q.push(v); } } A = tree(Q.slice(0, a)); B = tree(Q.slice(a, a + b)); }
      for (;;) { const s = pick(A); if (s < 256) { need(1); out[o++] = s; continue; } if (s === 256) break; const k = LB[s - 257] + bits(LX[s - 257]), q = pick(B), d = DB[q] + bits(q < 4 ? 0 : (q >> 1) - 1); need(k); for (let i = 0; i < k; i++, o++) out[o] = out[o - d]; }
    }
    return out.subarray(0, o);
  }
  async function unpack(u) { let d = null; try { d = new DecompressionStream('deflate-raw'); } catch (e) { return unsqueeze(u); } return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(d)).arrayBuffer()); }
  const mark = async f => String.fromCharCode(...new Uint8Array(await f.slice(0, 8).arrayBuffer())) === 'INXPRE01';
  // phones can hand a file over under another name, so what is inside counts. A zip of presets gives all the presets in it
  async function pull(files) {
    const out = [], bad = []; for (const f of files) try {
      if (isPack(f) || await mark(f)) { out.push(f); continue; } const u = f.size < 6e7 ? new Uint8Array(await f.arrayBuffer()) : []; if (u[0] !== 80 || u[1] !== 75) { bad.push(f); continue; }
      const v = new DataView(u.buffer); let e = u.length - 22, got = 0; while (e > 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e <= 0) { bad.push(f); continue; }
      for (let i = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true); i--;) { const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)), h = v.getUint32(p + 42, true); p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); if (!isPack({ name }) || /__MACOSX/.test(name)) continue; const s = h + 30 + v.getUint16(h + 26, true) + v.getUint16(h + 28, true), b = u.subarray(s, s + size); out.push(new File([how ? await unpack(b) : b], name.split('/').pop())); got++; }
      if (!got) bad.push(f);
    } catch (e) { bad.push(f); } return { out, bad };
  }
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  // "INXPRE01", the signature, then the squeezed contents
  async function read(buf) {
    const u = new Uint8Array(buf); if (u.length < 80 || String.fromCharCode(...u.subarray(0, 8)) !== 'INXPRE01') throw new Error('is not an InXpire preset');
    if (!(window.crypto && crypto.subtle)) throw new Error('needs the safe address of this site, the one that starts with https'); const k = await crypto.subtle.importKey('spki', b64(KEY), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, u.subarray(8, 72), u.subarray(72))) throw new Error('is damaged, or was not made by InXpire. Download it again');
    const p = JSON.parse(new TextDecoder().decode(await unpack(u.subarray(72)))); if (p.needs > 1) throw new Error('needs the latest copy of this app'); return p;
  }
  // puts a preset in its section
  function start(p) {
    const q = { ...p, ...new Function('K', p.code)({ ...Styles.kit, Kit, Moves, Motion, vals: () => vals(p.id) }) }, k = key(p.id); LIST[p.id] = q; q.def = {}; for (const c of q.controls || []) if (c.k) q.def[c.k] = c.d === undefined ? '' : c.d;
    if (p.kind === 'style') Styles.LIST[k] = { label: p.name, cat: p.cat || 'shape', isNew: 1, desc: p.desc, pack: p.id, make: o => q.make(o, vals(p.id)) };
    else if (p.kind === 'design') {
      const fn = typeof q.style === 'function'; Smart.STYLE[k] = { bpm: 110, w: 12, z: 0.7, head: 'blurup', body: 'blurup', gap: 0.25, hero: 'float', prod: 'float', amp: 0.8, blur: 8, ...(fn ? {} : q.style), now: () => (fn ? q.style(vals(p.id)) : {}), after: q.after ? x => q.after({ ...x, v: vals(p.id) }) : null, group: 'My presets', label: p.name, desc: p.desc, pack: p.id };
      for (const m in q.moves || {}) Moves.LIST[`${k}-${m}`] = { ...q.moves[m], id: `${k}-${m}`, label: p.name };
    }
    else if (p.kind === 'backdrop') { Backdrops.LOOKS[k] = q.look; BG.TEMPLATES[k] = { ...BG.TEMPLATES.studio, overlay: 'none', grain: 0, texture: 'none', vignette: 0, ...q.template, name: p.name, type: 'fx', look: k }; }
    else if (p.kind === 'text') Kit.LOOKS[k] = { label: p.name, o: q.o };
    else if (p.kind === 'move') Moves.LIST[k] = { ...q.move, id: k, label: p.name };
    return q;
  }
  const WHERE = { style: 'Flyer Showcase, under Presentation style', design: 'Design, under Animation style', backdrop: 'Backdrop', text: 'Text', move: 'Animate' };
  async function load() { if (!on) return; let L = []; try { L = await run('readonly', s => s.getAll()); } catch (e) { return; } for (const b of L) try { start(await read(b)); } catch (e) { console.warn('a preset was left out:', e.message); } }
  async function add(files) {
    const good = [], bad = [];
    for (const f of files) { try { const buf = await f.arrayBuffer(), p = await read(buf), again = !!LIST[p.id]; start(p); if (App) App.forget(p.id); good.push({ p, again }); try { await run('readwrite', s => s.put(buf, p.id)); } catch (e) { bad.push(`${p.name} works now, but could not be kept: the storage is full`); } } catch (e) { bad.push(`${f.name.replace(/\.inxpreset$/i, '')} ${e.message}`); } }
    return { good, bad };
  }
  async function drop(id) { const p = LIST[id]; if (!p) return; delete LIST[id]; const k = key(id); if (p.kind === 'style') delete Styles.LIST[k]; else if (p.kind === 'design') { delete Smart.STYLE[k]; for (const m in p.moves || {}) delete Moves.LIST[`${k}-${m}`]; } else if (p.kind === 'backdrop') { delete Backdrops.LOOKS[k]; delete BG.TEMPLATES[k]; } else if (p.kind === 'text') delete Kit.LOOKS[k]; else if (p.kind === 'move') delete Moves.LIST[k]; await run('readwrite', s => s.delete(id)); }
  const own = id => ((App && App.st().pre) || {})[id] || {}, vals = id => ({ ...(LIST[id] ? LIST[id].def : {}), ...own(id) });
  // a logo as the preset wants it: white, black, or in its own colours
  function tinted(src, how) { let L = logos.get(src); if (!L) logos.set(src, L = {}); if (L[how]) return L[how]; const raw = App.clean(src), c = document.createElement('canvas'); c.width = raw.width; c.height = raw.height; const x = c.getContext('2d'); x.drawImage(raw, 0, 0); if (how !== 'own') { x.globalCompositeOperation = 'source-in'; x.fillStyle = how === 'black' ? '#101114' : how[0] === '#' ? how : '#ffffff'; x.fillRect(0, 0, c.width, c.height); } return (L[how] = c); }
  // what the picture maker needs for this style, or nothing for the app's own styles
  function stage(k, R) {
    const p = of(k); if (!p || !p.stage) return null; let S = stages.get(R); if (!S) stages.set(R, S = {}); if (!S[p.id]) S[p.id] = p.stage(R.gl, R.prog);
    const v = vals(p.id), T = {}, ids = []; for (const c of p.controls) if (c.t === 'image') { const how = c.tint ? v[c.tint] : 'own', src = how === 'off' ? null : App.pic(v[c.k], c.brand), at = p.id + ':' + c.k, old = tex.get(at); if (!src) { if (old) { if (old.R === R) R.drop(old.t); tex.delete(at); } continue; } if (!old || old.src !== src || old.how !== how || old.R !== R) { if (old && old.R === R) R.drop(old.t); const q = tinted(src, how); tex.set(at, { src, how, R, t: R.texFrom(q, true, true), ar: q.width / q.height, n: Math.random() }); } T[c.k] = tex.get(at); ids.push(T[c.k].n); }
    return { ...S[p.id], v, tex: T, sig: [p.id, v, ids] };
  }
  const forget = R => { const S = stages.get(R); if (S) for (const k in S) delete S[k]; };
  return { on, LIST, isPack, pull, isKey, key, of, load, add, drop, vals, own, stage, forget, tinted, WHERE, use: a => { App = a; }, get app() { return App; } };
})();
