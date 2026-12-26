{
const $ = id => document.getElementById(id);
const IC = (d, s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const UP = IC('M12 19V5M6 11l6-6 6 6'), DN = IC('M12 5v14M6 13l6 6 6-6'), XX = IC('M6 6l12 12M18 6L6 18');
const FW = 900;
const FONTS = ['Plus Jakarta Sans', 'Inter Tight', 'Inter', 'Outfit', 'Urbanist', 'Montserrat', 'Poppins', 'Sora', 'Figtree', 'Space Grotesk', 'Bricolage Grotesque', 'Anton', 'Bebas Neue', 'Oswald', 'Archivo Black', 'Instrument Serif', 'Playfair Display', 'Permanent Marker', 'Caveat'];
const customFonts = [], fontData = {};
const KEY = 'inxpire-animator', KEY_PSD = 'inxpire-animator-psd';
const XF = () => ({ s: 1, r: 0, o: 1 });
const TITLES = { sound: 'Sound effects', bgx: 'Backdrop', smart: 'Design Animator', flyers: 'Flyer Showcase', layers: 'Layers', ai: 'AI assets', anim: 'Animate', text: 'Text', brand: 'Brand', scene: 'Look', export: 'Export', more: 'More' };
const ICON_PLAY = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>';
const ICON_PAUSE = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z"/></svg>';

function DEF(fmt = '4x5') {
  const L = Comp.layout(fmt);
  return {
    v: 3, fmt, name: '', style: 'ring', sheet: '4x5', hold: 1.25, speed: 1, blur: true, pq: 'high', safe: false,
    back: { mode: 'brand', color: '#1662DA' },
    paper: { gloss: 0.55, corner: 34, creases: true },
    bg: { top: '#FBFDFD', mid: '#EEF9FE', bottom: '#D6F4FC' },
    arcs: { on: true, color: '#8CC4EE', width: 2.5 },
    snow: { on: true, amount: 46, color: '#9CC6EE', crystals: true, speed: 1, size: 1, wind: 0 },
    head: { on: true, font: 'Plus Jakarta Sans', weight: 800, size: 98, lh: 1.07, track: -0.045, align: 'center', intro: true,
      lines: [{ text: 'Social Media', c1: '#74DAEE', c2: '#0A72D8' }, { text: 'Designs for', c1: '#A8A49E', c2: '#1A1714' }, { text: 'Your Brand', c1: '#ABA8AB', c2: '#3A3532' }],
      ...L.head },
    logo: { on: true, h: 118, ...L.logo },
    handle: { on: true, name: 'InspiredDZN', s: 1, ...L.handle },
    pill: { on: true, c1: '#E80A12', c2: '#FBC8C6', s: 1, sh: 0.5, ...L.pill },
    ring: { on: true, ...L.ring },
    xf: { ring: XF(), head: XF(), pill: XF(), logo: XF(), handle: XF() },
    anim: {}, pre: {}, clear: false,
    layers: [], removed: [], locks: [], kind: '', from: '', len: 0, bgx: null, mergeOn: false, merges: [], units: [], sets: [], apart: [], loose: false, steps: [], stepOn: false, slots: [], come: [], still: [],
    order: ['ring', 'head', 'pill', 'logo', 'handle'],
    exp: { res: 1, fps: 30, layers: 'ring' },
    sfx: { on: false, pack: 'soft', vol: 0.6, enter: true, type: true, flyers: true, leave: true },
  };
}
function merge(base, add) {
  if (!add || typeof add !== 'object') return base;
  for (const k of Object.keys(base)) {
    if (!(k in add)) continue;
    const b = base[k], a = add[k];
    if (k === 'anim' || k === 'pre') { if (a && typeof a === 'object') base[k] = a; }
    else if (Array.isArray(b)) { if (Array.isArray(a)) base[k] = a; }
    else if (b && typeof b === 'object') merge(b, a);
    else if (typeof a === typeof b) base[k] = a;
  }
  return base;
}

let st = DEF();
const as = { logo: null, logoWhite: null, avatar: null, ring: null, backImg: null, assets: {} };
let flyers = [];
/* ---------- two pages that never touch each other: the flyer showcase, and animating a PSD ----------
   Each has its own canvas, layers, backdrop, timeline and undo. The one that is not open waits in `away`. */
const BUILT = ['ring', 'head', 'pill', 'logo', 'handle'], WING = { show: ['flyers', 'Showcase'], psd: ['smart', 'Design'] };
let wing = 'show'; const away = { show: null, psd: null };
const docOf = w => (w === wing ? st : (away[w] || {}).st) || null;
const alike = (a, b) => { // what both pages share. Paper belongs to the showcase, so it only travels one way
  b.name = a.name; b.pq = a.pq; b.exp.res = a.exp.res; b.exp.fps = a.exp.fps; const S = docOf('show'); if (S && b !== S) { b.sheet = S.sheet; b.back = { ...S.back }; b.paper = { ...S.paper }; } return b; };
function psdDoc(fmt) { const d = DEF(fmt); for (const k of BUILT) d[k].on = false; d.removed = BUILT.slice(); d.order = []; d.arcs.on = d.snow.on = false; d.exp.layers = 'all'; d.len = +$('smLen').value || 8; return d; }
const parked = (d, o) => ({ st: d, hist: [], hi: -1, t: 0, curL: d.order[d.order.length - 1] || 'head', bgImg: null, ...o });
function enter(w) {
  if (w === wing) return; flush(); closeTextEd(true); if (tlW) tlW.clearPicked();
  away[wing] = { st, hist, hi, t, curL, bgImg: as.bgImg || null }; const to = away[w] || parked(w === 'psd' ? psdDoc(st.fmt) : DEF(st.fmt)); alike(st, to.st); away[w] = null; wing = w;
  st = to.st; hist = to.hist; hi = to.hi; t = to.t; curL = to.curL; as.bgImg = to.bgImg; sel = hover = drag = snapOn = null; selKey = -1; ticks.clear(); flSel = -1;
  if (hist[hi]) hist[hi].s = JSON.stringify(st); if (w === 'show') { for (const f of flyers) if (f.texSheet !== st.sheet) makeTex(f); buildBack(); }
  paintWing(); refresh(); commit(); undoBtns();
}
function paintWing() {
  document.body.dataset.wing = wing; Snd.stop(); for (const w in WING) { const b = document.querySelector(`#rail [data-tab=${WING[w][0]}]`); b.classList.toggle('here', w === wing); }
  $('tlName').textContent = WING[wing][1]; $('phFor').textContent = WING[wing][1]; $('emptyShow').hidden = wing !== 'show'; $('emptyPsd').hidden = wing !== 'psd';
}
// older projects held both on one canvas: the PSD and everything made for it move to their own page
function partWays(old) {
  const isP = l => l.type === 'image' && l.psd, P = (old.layers || []).filter(isP); if (!P.length) return [old, null]; const both = old.ring.on, copy = () => JSON.parse(JSON.stringify(old)), a = copy(), b = copy(), only = (d, keep) => { const gone = new Set(d.layers.filter(l => !keep(l)).map(l => l.id)); d.layers = d.layers.filter(keep); d.order = d.order.filter(id => !gone.has(id)); gone.forEach(id => delete d.anim[id]); };
  only(b, both ? isP : () => true); for (const k of BUILT) if (k === 'ring' || both || !b[k].on) { b[k].on = false; b.order = b.order.filter(q => q !== k); if (!b.removed.includes(k)) b.removed.push(k); delete b.anim[k]; }
  only(a, both ? l => !isP(l) : () => false); a.merges = []; a.mergeOn = false; if (!both) { for (const k of BUILT) if (!a.removed.includes(k)) a[k].on = true; a.arcs.on = a.snow.on = true; a.len = 0; a.bgx = null; } return [a, b];
}
const hasWork = () => (wing === 'show' && flyers.length > 0) || st.layers.length > 0, noWork = () => (wing === 'psd' ? 'Open a design first.' : 'Add flyers first.');
let R = null, backTex = null, backWhite = 0, backGloss = 1, backFres = 0.24;
let tl = null, D = 10, order = [];
let t = 0, playing = true, last = 0, dirty = true, boxes = {}, sel = null, hover = null, drag = null;
let curL = 'head', selKey = -1, tab = 'flyers', pDur = 0.7;
let busy = false, cancel = false, lastBlob = null, lastName = '';
const pv = $('pv'), pctx = pv.getContext('2d');
const FH = () => Comp.SHEET[st.sheet];
// the coloured part of each slider follows its value
const paintRange = el => { const p = (el.value - el.min) / (el.max - el.min || 1) * 100, v = p.toFixed(1) + '%'; if (el._p !== v) { el._p = v; el.style.setProperty('--p', v); const d = el.parentElement; if (d && d.classList.contains('dial')) { d.style.setProperty('--v', (p / 100).toFixed(3)); const off = +el.min === 0 && +el.value === 0; d.classList.toggle('off', off); const b = d.querySelector('[data-mute]'); if (b) b.setAttribute('aria-pressed', String(!off)); } } };
const paintRanges = now => { if (now || !document.hidden) document.querySelectorAll('.pane:not([hidden]) input[type=range]').forEach(paintRange); };
document.addEventListener('input', e => { if (e.target.type === 'range') paintRange(e.target); }, true); setInterval(paintRanges, 220);
const sleep = ms => new Promise(r => setTimeout(r, ms));
// lets the page breathe without a timer: browsers slow timers down to one a second when the tab is not in front
const tick = (() => { const c = new MessageChannel(), q = []; c.port1.onmessage = () => { const f = q.shift(); if (f) f(); }; return () => new Promise(r => { q.push(r); c.port2.postMessage(0); }); })();
const mobile = () => window.matchMedia('(max-width: 679px), (max-width: 959px) and (max-height: 520px)').matches, wideQ = window.matchMedia('(min-width: 1240px)'), isEasy = () => document.body.classList.contains('easy'), wide = { get matches() { return wideQ.matches && !isEasy(); }, addEventListener: (...a) => wideQ.addEventListener(...a) }, midW = window.matchMedia('(min-width: 960px)'); let slimLy = false;
const animOn = () => tab === 'anim' || (wide.matches && !mobile());

/* ---------- saving and undo history ---------- */
let saveT = 0, hist = [], hi = -1;
let proj = null, frozen = false; // an earlier project is being kept: nothing here may write over it
function persist() { // the settings of the open project, on every change; pictures follow in the full save
  if (frozen || !proj) return; try { const own = localStorage.getItem('inxpire-ls') === proj.id, other = wing === 'psd' ? 'show' : 'psd', K = { show: KEY, psd: KEY_PSD }; localStorage.setItem(K[wing], JSON.stringify(st)); if (!own) { const o = docOf(other); if (o) localStorage.setItem(K[other], JSON.stringify(o)); else localStorage.removeItem(K[other]); localStorage.setItem('inxpire-ls', proj.id); } localStorage.setItem(KEY + '-page', wing); } catch (e) { /* storage may be off */ } if (typeof autoSoon === 'function') autoSoon(); }
function save() { sndSoon(); clearTimeout(saveT); saveT = setTimeout(function go() { if (drag) { saveT = setTimeout(go, 200); return; } saveT = 0; persist(); commit(); }, 350); } // never in the middle of a drag, so undo goes back in whole steps
function flush() { if (saveT) { clearTimeout(saveT); saveT = 0; persist(); commit(); } }
function commit() {
  const s = JSON.stringify(st), cur = hist[hi];
  if (cur && cur.s === s && cur.f.length === flyers.length && cur.f.every((f, i) => f === flyers[i])) return;
  hist.length = hi + 1;
  hist.push({ s, f: flyers.slice() });
  if (hist.length > Device.steps) hist.shift();
  hi = hist.length - 1;
  undoBtns();
}
function undoBtns() { $('bUndo').disabled = hi <= 0; $('bRedo').disabled = hi >= hist.length - 1; }
function restore(h) {
  if (typeof tlW !== 'undefined' && tlW) tlW.clearPicked();
  const prev = st;
  st = JSON.parse(h.s); if (wing === 'show') flyers = h.f.slice(); else alike(prev, st);
  if (prev.sheet !== st.sheet) for (const f of flyers) makeTex(f);
  if (prev.sheet !== st.sheet || JSON.stringify(prev.back) !== JSON.stringify(st.back)) buildBack();
  if (prev.head.font !== st.head.font || prev.head.weight !== st.head.weight) loadFont();
  selKey = Anim.keyAt(st, curL, t); if (sel && !st.order.includes(sel)) sel = null; ticks.clear();
  refresh(); undoBtns();
}
const refresh = () => { rebuild(); renderList(); syncUI(); renderLayers(); renderBgUI(); renderSmart(); layerOptions(); persist(); if (tab === 'bgx') paintThumbs(); if (tab === 'text') showText(); dirty = true; };
function undo() { flush(); if (hi <= 0) return; hi--; restore(hist[hi]); }
function redo() { flush(); if (hi >= hist.length - 1) return; hi++; restore(hist[hi]); }
$('bUndo').addEventListener('click', undo);
$('bRedo').addEventListener('click', redo);

/* ---------- timeline ---------- */
function rebuild() {
  tidyTex();
  order = flyers.map((_, i) => i);
  if (order.length) while (order.length < 5) order = order.concat(flyers.map((_, i) => i));
  const F = Comp.FMT[st.fmt];
  tl = Styles.make(st.style, { real: flyers.length, n: Math.max(order.length, 5), hold: st.hold, speed: st.speed, FH: FH(), fitW: F.W * 0.92 / st.ring.s, fitH: F.H * 0.55 / st.ring.s, room: Math.max(F.H * 0.4, 2 * Math.min(st.ring.y, F.H - st.ring.y)) / st.ring.s });
  D = (wing === 'psd' || !flyers.length || !st.ring.on) && st.len > 0 ? st.len : tl.D;
  if (t >= D) t = t % D;
  $('empty').hidden = hasWork() || !$('loading').hidden;
  lenNote(); sndSoon();
  dirty = true;
}
function lenNote() {
  const n = wing === 'show' ? flyers.length : 0, some = hasWork(), F = Comp.FMT[st.fmt], k = ui.make || 'mp4', gif = k === 'gif', fps = gif ? +$('gifFps').value : st.exp.fps, [ow, oh] = Comp.out(st.fmt, k === 'still' ? 2 : st.exp.res), w = gif ? +$('gifW').value : ow, h = gif ? Math.round(w * F.H / F.W) : oh, fr = k === 'still' ? 1 : Math.round(D * fps), put = (id, v) => { if ($(id).textContent !== v) $(id).textContent = v; };
  put('xLen', k === 'still' ? t.toFixed(1) + ' s' : D.toFixed(1) + ' s'); put('xSize', `${w} × ${h}`); put('xFrames', String(fr)); $('xLen').previousElementSibling.textContent = k === 'still' ? 'Taken at' : 'Length';
  const sz = k === 'mp4' ? D * (st.exp.res > 1 ? 45 : 16) * (fps > 30 ? 1.4 : 1) / 8 : 0; put('xFile', k === 'mp4' ? 'up to ' + (sz < 10 ? sz.toFixed(1) : Math.round(sz)) + ' MB' : { gif: 'GIF', png: 'ZIP', still: 'PNG' }[k]);
  put('res1', Comp.out(st.fmt, 1).join(' × ')); put('res2', Comp.out(st.fmt, 2).join(' × '));
  const per = (ui.pace || {})[k + (k === 'mp4' ? st.exp.res : '')], sec = per && k !== 'still' ? per * fr : 0;
  $('lenNote').textContent = !some ? (wing === 'psd' ? 'Open a design to set the length.' : 'Add flyers to set the length.') : k === 'still' ? '' : [st.ring.on && n ? `${n} flyer${n > 1 ? 's' : ''}, about ${tl.per.toFixed(2)} s each.` : 'It loops without a jump.', sec ? `Takes about ${sec < 90 ? Math.max(1, Math.round(sec)) + ' s' : Math.round(sec / 60) + ' min'} on this computer.` : ''].filter(Boolean).join(' ');
}
function thumbOf(bmp) {
  const c = document.createElement('canvas'); c.height = 96; c.width = Math.round(96 * FW / FH());
  const x = c.getContext('2d'), sc = Math.max(c.width / bmp.width, c.height / bmp.height);
  x.drawImage(bmp, (c.width - bmp.width * sc) / 2, (c.height - bmp.height * sc) / 2, bmp.width * sc, bmp.height * sc);
  return c;
}
// each flyer's stretch on the timeline, in video time
function clips() {
  if (!st.ring.on || !flyers.length) return [];
  if (!tl || !flyers.length) return [];
  const mod = v => ((v % D) + D) % D, out = [];
  for (const w of tl.windows) {
    const f = flyers[order[w.i]]; if (!f) continue;
    if (!f.thumb || f.thumbSheet !== st.sheet) { f.thumb = thumbOf(f.bmp); f.thumbSheet = st.sheet; }
    const a = mod(w.a - tl.start), len = Math.min(D, w.b - w.a), open = mod(w.open - tl.start), n = order[w.i] + 1;
    if (a + len <= D + 1e-6) out.push({ a, b: Math.min(D, a + len), img: f.thumb, n, open });
    else { out.push({ a, b: D, img: f.thumb, n, open }); out.push({ a: 0, b: a + len - D, img: f.thumb, n, open }); }
  }
  return out;
}
function markers() {
  if (!tl || !flyers.length) return [];
  return tl.windows.map(w => (((w.open - tl.start) % D) + D) % D).sort((a, b) => a - b);
}

/* ---------- images ---------- */
async function fetchBlob(u) { const r = await fetch(u); if (!r.ok) throw new Error('Could not load ' + u); return r.blob(); }
function flyerCanvas(bmp) {
  const fh = FH(), tw = Math.min(Device.pic, Math.max(Math.min(720, Device.pic), bmp.width)), th = Math.round(tw * fh / FW);
  const c = document.createElement('canvas'); c.width = tw; c.height = th;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  const sc = Math.max(tw / bmp.width, th / bmp.height);
  x.drawImage(bmp, (tw - bmp.width * sc) / 2, (th - bmp.height * sc) / 2, bmp.width * sc, bmp.height * sc);
  return c;
}
// Flyers are read one at a time and shrunk to what a video can show. The full-size picture is let go at once: twenty of them would fill a phone.
async function readPic(blob) { const b = await createImageBitmap(blob), w = b.width, h = b.height, k = Math.min(1, Math.max(Device.pic / w, Device.pic * 4 / 3 / h)), c = Device.shrink(b, k); Device.free(b); return { c, w, h }; }
async function flyerOf(blob, more) {
  const q = await readPic(blob), it = { ...more, blob, ow: q.w, oh: q.h }, t = Device.shrink(q.c, Math.min(1, 260 / q.c.width));
  it.url = URL.createObjectURL(await new Promise((ok, no) => t.toBlob(v => (v ? ok(v) : no(new Error('unreadable'))), 'image/jpeg', 0.86))); Device.free(t);
  if (Device.small) { const s = Device.shrink(q.c, Math.min(1, Device.small / q.c.width)); it.bmp = await createImageBitmap(s); Device.free(s); } else it.bmp = await createImageBitmap(q.c);
  makeTex(it, q.c); Device.free(q.c); return it;
}
const inUse = new Set(); let sharpQ = Promise.resolve();
function makeTex(f, sharp) {
  if (!R) return; const c = flyerCanvas(sharp || f.bmp); if (f.tex) R.drop(f.tex); f.tex = R.texFrom(c); Device.free(c); f.texSheet = st.sheet; inUse.add(f);
  if (!sharp && Device.small && f.blob) sharpQ = sharpQ.then(async () => { if (!flyers.includes(f) || !f.tex) return; const q = await readPic(f.blob); makeTex(f, q.c); Device.free(q.c); dirty = true; }).catch(e => console.warn(e)); // a phone keeps a small copy, and reads the sharp one again when it is needed
}
function tidyTex() { // graphics memory only for the flyers on show
  const show = !Device.lite || st.ring.on !== false ? flyers : [], keep = new Set(show.map(f => f.tex)); for (const f of [...inUse]) if (!show.includes(f)) { if (f.tex && R && !keep.has(f.tex)) R.drop(f.tex); f.tex = null; inUse.delete(f); }
  for (const f of show) if (!f.tex && f.bmp) makeTex(f);
}

const prePics = d => Object.entries((d && d.pre) || {}).flatMap(([id, v]) => Object.values(v).filter(a => typeof a === 'string' && /^pic:/.test(a)).map(a => a.slice(4)));
function processLogo(bmp) {
  const s = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * s)), h = Math.max(1, Math.round(bmp.height * s));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h), a = d.data;
  let minA = 255;
  for (let i = 3; i < a.length; i += 4) if (a[i] < minA) minA = a[i];
  if (minA > 250) { // opaque logo: key out the plain background
    const ch = [[], [], []], b = Math.min(4, w >> 2, h >> 2) || 1;
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
      if (y >= b && y < h - b && xx >= b && xx < w - b) continue;
      const p = (y * w + xx) * 4; ch[0].push(a[p]); ch[1].push(a[p + 1]); ch[2].push(a[p + 2]);
    }
    const bg = ch.map(v => v.sort((p, q) => p - q)[v.length >> 1]);
    for (let p = 0; p < a.length; p += 4) {
      const dd = Math.hypot(a[p] - bg[0], a[p + 1] - bg[1], a[p + 2] - bg[2]);
      a[p + 3] = Math.round(Math.min(1, Math.max(0, (dd - 14) / 30)) * 255);
    }
  }
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) if (a[(y * w + xx) * 4 + 3] > 30) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
  x.putImageData(d, 0, 0);
  const cw = x1 - x0 + 1, chh = y1 - y0 + 1;
  const col = document.createElement('canvas'); col.width = cw; col.height = chh;
  col.getContext('2d').drawImage(c, x0, y0, cw, chh, 0, 0, cw, chh);
  const wh = document.createElement('canvas'); wh.width = cw; wh.height = chh;
  const wx = wh.getContext('2d'); wx.drawImage(col, 0, 0); wx.globalCompositeOperation = 'source-in'; wx.fillStyle = '#fff'; wx.fillRect(0, 0, cw, chh);
  return { col, wh };
}
async function setLogo(blob) {
  const bmp = /svg/.test(blob.type) ? await pictureOf(blob) : await createImageBitmap(blob);
  const { col, wh } = processLogo(bmp);
  as.logo = col; as.logoWhite = wh; buildBack(); backRows(); dirty = true;
}

/* ---------- paper back ---------- */
const hexRGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
// four little rolls, printed with the project's own colour, logo and picture
function paintBacks() {
  const C = [...document.querySelectorAll('[data-back]')]; if (!C.length) return; const [r, g, b] = hexRGB(st.back.color), mix = (k, a) => `rgb(${[r, g, b].map(v => Math.round(Math.min(255, Math.max(0, v * k + a)))).join()})`;
  for (const c of C) {
    const k = c.dataset.back, x = c.getContext('2d'), w = 62, h = 96, e = 8; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 140, 140);
    x.save(); x.translate(70, 72); x.rotate(0.17); const body = () => { x.beginPath(); x.moveTo(-w / 2, -h / 2); x.lineTo(-w / 2, h / 2); x.ellipse(0, h / 2, w / 2, e, 0, Math.PI, 0, true); x.lineTo(w / 2, -h / 2); x.ellipse(0, -h / 2, w / 2, e, 0, 0, Math.PI, false); x.closePath(); };
    x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 16; x.shadowOffsetY = 7; body(); x.fillStyle = '#000'; x.fill(); x.restore(); x.save(); body(); x.clip();
    if (k === 'white') { x.fillStyle = '#f5f6f2'; x.fillRect(-40, -70, 80, 140); }
    else if (k === 'image') { if (as.backImg) { const i = as.backImg, z = Math.max(w / i.width, (h + 2 * e) / i.height); x.drawImage(i, -i.width * z / 2, -i.height * z / 2, i.width * z, i.height * z); } else { const q = x.createLinearGradient(0, -60, 0, 60); q.addColorStop(0, '#9fd8ff'); q.addColorStop(0.6, '#ffe2b8'); x.fillStyle = q; x.fillRect(-40, -70, 80, 140); x.fillStyle = '#ffb02e'; x.beginPath(); x.arc(12, -14, 10, 0, 7); x.fill(); x.fillStyle = '#5f8f3a'; x.beginPath(); x.moveTo(-40, 60); x.lineTo(-40, 24); x.lineTo(-14, 0); x.lineTo(8, 26); x.lineTo(18, 14); x.lineTo(40, 36); x.lineTo(40, 70); x.closePath(); x.fill(); } }
    else { const q = x.createLinearGradient(-30, -50, 30, 60); q.addColorStop(0, mix(1.08, 12)); q.addColorStop(1, mix(0.6, 0)); x.fillStyle = q; x.fillRect(-40, -70, 80, 140); if (k === 'brand') { const L = as.logoWhite, put = (cx, cy, s, o) => { x.globalAlpha = o; if (L) { const z = Math.min(s / L.width, s * 0.62 / L.height); x.drawImage(L, cx - L.width * z / 2, cy - L.height * z / 2, L.width * z, L.height * z); } else { x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, s * 0.2, 0, 7); x.fill(); } x.globalAlpha = 1; }; put(0, 4, 50, 1); for (const v of [-32, 38]) { put(-17, v, 24, 0.34); put(17, v, 24, 0.34); } } }
    const s = x.createLinearGradient(-w / 2, 0, w / 2, 0); [[0, 'rgba(0,0,0,.5)'], [0.16, 'rgba(0,0,0,.12)'], [0.3, 'rgba(255,255,255,.42)'], [0.42, 'rgba(255,255,255,.05)'], [0.66, 'rgba(0,0,0,.06)'], [1, 'rgba(0,0,0,.56)']].forEach(([o, q]) => s.addColorStop(o, q)); x.fillStyle = s; x.fillRect(-40, -70, 80, 140); x.restore();
    x.beginPath(); x.ellipse(0, -h / 2, w / 2, e, 0, 0, 7); x.fillStyle = '#e9ebe2'; x.fill(); x.fillStyle = '#23251f'; x.beginPath(); x.ellipse(1, -h / 2 + 0.6, w / 2 - 5, e - 2.6, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1.3; x.beginPath(); x.ellipse(2, -h / 2 + 1, w / 2 - 12, e - 4.6, 0, 0.4, 5.6); x.stroke(); x.restore();
  }
}
function buildBack() {
  paintBacks(); if (!R) return;
  const fh = FH(), c = document.createElement('canvas'); c.width = FW; c.height = fh;
  const x = c.getContext('2d', { willReadFrequently: true });
  const m = st.back.mode;
  let rnd = 7;
  const noise = () => { rnd = (rnd * 1103515245 + 12345) & 0x7fffffff; const a = rnd / 0x7fffffff; rnd = (rnd * 1103515245 + 12345) & 0x7fffffff; const b = rnd / 0x7fffffff; return (a + b - 1) * 2.45; };
  let lum;
  if (m === 'image' && as.backImg) {
    const b = as.backImg, sc = Math.max(FW / b.width, fh / b.height);
    x.drawImage(b, (FW - b.width * sc) / 2, (fh - b.height * sc) / 2, b.width * sc, b.height * sc);
    const p = document.createElement('canvas'); p.width = p.height = 1; const px = p.getContext('2d'); px.drawImage(c, 0, 0, 1, 1);
    const d = px.getImageData(0, 0, 1, 1).data; lum = (0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]) / 255;
  } else if (m === 'white') {
    const d = x.createImageData(FW, fh), a = d.data;
    for (let y = 0, p = 0; y < fh; y++) for (let xx = 0; xx < FW; xx++, p += 4) {
      const n = noise() * 1.4 - 3 * y / fh;
      a[p] = 246 + n; a[p + 1] = 247 + n; a[p + 2] = 249 + n; a[p + 3] = 255;
    }
    x.putImageData(d, 0, 0); lum = 0.97;
  } else {
    const cc = hexRGB(st.back.color), c0 = cc.map(v => Math.min(255, v * 1.08 + 12)), c1 = cc.map(v => v * 0.48);
    const d = x.createImageData(FW, fh), a = d.data;
    for (let y = 0, p = 0; y < fh; y++) for (let xx = 0; xx < FW; xx++, p += 4) {
      const tt = Math.min(1, Math.max(0, xx / FW * 0.45 + y / fh * 0.55));
      const sh = Math.pow(Math.sin((xx + y) * 0.06) * 0.5 + 0.5, 12) * 10;
      a[p] = c0[0] * (1 - tt) + c1[0] * tt + sh; a[p + 1] = c0[1] * (1 - tt) + c1[1] * tt + sh; a[p + 2] = c0[2] * (1 - tt) + c1[2] * tt + sh; a[p + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    if (m === 'brand' && as.logoWhite) {
      const L = as.logoWhite;
      const place = (h, cx, cy, op) => { const w = L.width * h / L.height; x.globalAlpha = op; x.drawImage(L, cx - w / 2, cy - h / 2, w, h); };
      for (let r = 0; 90 + r * 200 < fh + 60; r++) for (let k = 0; k < 4; k++) place(70, 120 + k * 230 + (r % 2 ? 115 : 0), 90 + r * 200, 0.16);
      place(150, FW / 2, fh * 0.22, 0.9); place(150, FW / 2, fh * 0.72, 0.9);
      x.globalAlpha = 1;
    }
    const d2 = x.getImageData(0, 0, FW, fh), b = d2.data;
    for (let p = 0; p < b.length; p += 4) { const n = noise() * 1.2; b[p] += n; b[p + 1] += n; b[p + 2] += n; }
    x.putImageData(d2, 0, 0);
    lum = (0.2126 * cc[0] + 0.7152 * cc[1] + 0.0722 * cc[2]) / 255;
  }
  backWhite = Math.min(1, Math.max(0, (lum - 0.62) / 0.25));
  backGloss = 1 - 0.45 * backWhite; backFres = 0.24 * (1 - backWhite);
  if (backTex) R.drop(backTex);
  backTex = R.texFrom(c);
  dirty = true;
}

/* ---------- flyers list ---------- */
// textures stay alive after a flyer is removed, so undo can bring it back
function clearFlyers() { flyers = []; }
let flSel = -1;
function renderList() {
  const n = flyers.length; if (flSel >= n) flSel = n - 1;
  $('flist').innerHTML = flyers.map((f, i) => `<li draggable="true" data-i="${i}"><button type="button" class="fth" aria-pressed="${i === flSel}"><img alt="" src="${f.url}"><span class="n">${i + 1}</span></button></li>`).join('');
  $('flist').querySelectorAll('.fth').forEach((el, i) => { el.title = flyers[i].name; el.setAttribute('aria-label', `Flyer ${i + 1}, ${flyers[i].name}`); });
  UI.title($('flHead'), n ? `Your flyers (${n})` : 'Your flyers'); $('bClear').hidden = !n; $('bDemo').hidden = n > 0 && flyers.every(f => f.demo); $('fops').hidden = flSel < 0; if (flSel >= 0) $('fname').textContent = flyers[flSel].name;
  if (animOn()) renderFX(); $('dropzone').classList.toggle('big', !n); if (!$('fnote').textContent) flash(n && flyers.every(f => f.demo) ? 'These are samples. Your first upload replaces them.' : '');
}
async function addFiles(list) {
  list = [...list]; await opened(); // a project still opening finishes first, so nothing added to it is missed by the save
  const files = []; for (const f of [...list].filter(f => /^image\//.test(f.type) || isDesign(f))) { const fig = /\.inxfig$/i.test(f.name); if (!PdfRead.is(f) && !fig) { files.push(f); continue; } flash('Reading ' + f.name + '…'); try { const q = await (fig ? FigRead : PdfRead).pages(f, 20), n = f.name.replace(/\.[^.]+$/, ''); for (const [i, c] of q.o.entries()) files.push(new File([await new Promise(r => c.toBlob(r, 'image/jpeg', 0.93))], q.o.length > 1 ? `${n} ${i + 1}.jpg` : n + '.jpg', { type: 'image/jpeg' })); flash(''); } catch (e) { flash(`Could not read ${f.name}: ${e.message}.`); return; } }
  if (!files.length) return;
  if (flyers.length && flyers.every(f => f.demo)) { clearFlyers(); flSel = -1; flash(''); }
  const room = 20 - flyers.length, was = playing; if (Device.lite) setPlaying(false); // a phone does one thing at a time
  for (const f of files.slice(0, room)) {
    try {
      let b = f; if (files.length > 1) flash(`Adding ${flyers.length + 1} of ${Math.min(files.length, room) + 20 - room}…`);
      if (!/^image\//.test(f.type) || DESIGN.test(f.name)) { const W = PsdRead.whole(await readPSD(f)); if (!W) throw new Error('no composite'); b = await new Promise(r => W.toBlob(r, 'image/jpeg', 0.94)); }
      flyers.push(await flyerOf(b, { name: f.name })); if (Device.lite) { rebuild(); renderList(); await tick(); }
    } catch (e) { flash('Could not read ' + f.name + '.'); }
  }
  if (/^Adding/.test($('fnote').textContent)) flash(''); if (files.length > room) flash('Up to 20 flyers fit on the ring.'); if (Device.lite && was) setPlaying(true);
  rebuild(); renderList(); save();
}
function move(i, j) { if (j < 0 || j >= flyers.length) return; const [f] = flyers.splice(i, 1); flyers.splice(j, 0, f); if (flSel === i) flSel = j; rebuild(); renderList(); save(); }
function flash(s) { $('fnote').textContent = s; }

async function loadDemo(first) {
  $('loading').hidden = false; $('empty').hidden = true;
  try {
    const [lb, ab] = await Promise.all([fetchBlob('demo/logo.png'), fetchBlob('demo/avatar.png')]);
    await setLogo(lb); as.avatar = await createImageBitmap(ab);
    let done = 0;
    const src = Array.from({ length: Device.level > 1 ? 6 : 10 }, (_, i) => `demo/f${String(i + 1).padStart(2, '0')}.webp`), one = async (p, i) => { const it = await flyerOf(await fetchBlob(p), { name: `Demo flyer ${i + 1}`, demo: true, src: p }); $('loadTxt').textContent = `${++done} of ${src.length}`; return it; };
    let items = []; if (Device.lite) for (const [i, p] of src.entries()) items.push(await one(p, i)); else items = await Promise.all(src.map(one));
    clearFlyers(); flyers.push(...items);
  } catch (e) { flash('The demo flyers did not load. Add your own flyers instead.'); }
  $('loading').hidden = true;
  rebuild(); renderList();
  if (first) { hist = []; hi = -1; commit(); } else save();
}

/* ---------- rendering ---------- */
// how far the fastest flyer moves between two moments, in design units
function travel(A, B) {
  let m = 0; const M = {}, key = q => q.i + (q.crop ? q.crop.join() : ''); A.forEach(q => { const K = key(q); (M[K] = M[K] || []).push(q); });
  for (const q of B) {
    if (q.a !== undefined && q.a < 0.05) continue; let d = 1e9; for (const p of M[key(q)] || []) { const v = f => (q[f] || 0) - (p[f] || 0), R = 560 * (q.sx || 1), c = q.cam || [0, 0, 0, 0, 0], e = p.cam || [0, 0, 0, 0, 0]; d = Math.min(d, Math.hypot(v('dx'), v('thT')) + 0.6 * Math.abs(v('lift')) + R * (Math.abs(v('thB')) + Math.abs(v('tiltX')) + Math.abs(v('tiltY'))) + 1000 * (Math.abs(c[0] - e[0]) + Math.abs(c[1] - e[1])) + 450 * Math.abs(v('sx')) + 0.5 * Math.abs(v('rollV')) + Math.abs(v('bow'))); }
    if (d < 1e9) m = Math.max(m, d / Math.max(0.35, (500 + (q.lift || 800)) / 1300));
  }
  return m;
}
function renderTo(ctx, tv, opt, q, guides) {
  if (guides) opt.guides = guides;
  const F = Comp.FMT[st.fmt], W = ctx.canvas.width, H = ctx.canvas.height, k = W / F.W;
  const T = Anim.all(st, tv);
  if (st.clear && opt.bg) opt = { ...opt, bg: false, snow: false };
  as.ring = null;
  if (opt.ring && st.ring.on && R && flyers.length && backTex && order.every(i => flyers[i] && flyers[i].tex)) {
    const tr = tv + tl.start;
    let times = q.blur && st.blur ? tl.subs(tr, q.fps || 30, q.sub || 5) : [tr];
    if (times.length > 1) { // only as many blur passes as the movement needs
      const a = times[0], b = times[times.length - 1], px = travel(tl.cards(a), tl.cards(b)) * k * st.ring.s * T.ring.s, n = px < 0.6 ? 1 : Math.min(times.length, Math.max(3, Math.ceil(px / (q.step || 4)) + 1));
      times = n === 1 ? [tr] : Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
    }
    as.ring = R.render(times.map(x => tl.cards(x)), {
      W, H, k, aa: q.aa || 1, ringX: T.ring.x, ringY: T.ring.y, ringS: st.ring.s * T.ring.s, FW, FH: FH(),
      texs: order.map(i => flyers[i].tex), backTex, corner: st.paper.corner, creases: st.paper.creases,
      backWhite, frontGloss: st.paper.gloss, backGloss, backFres, pack: Packs.stage(st.style, R),
    });
  }
  return Comp.draw(ctx, st, as, tv, D, opt, T);
}
function sizePreview() {
  const F = Comp.FMT[st.fmt], cw = pv.clientWidth || 540, q = Prefs.get('quality'), dpr = q === 'fast' ? 0.62 : q === 'sharp' ? Math.max(2, Math.min(Device.dpr, window.devicePixelRatio || 1)) : Math.min(Device.dpr, window.devicePixelRatio || 1);
  const w = Math.round(Math.min(F.W, cw * dpr) * (pvLow > 1 && playing ? 0.7 : 1)), h = Math.round(w * F.H / F.W);
  if (pv.width !== w || pv.height !== h) { pv.width = w; pv.height = h; }
}
let tlW = null, grW = null;
// While it plays, the preview keeps up with the device: if frames arrive late it drops detail, and gives it all back on pause.
let pvLow = 0, pvEma = 16, pvN = 0, pvAt = 0;
let tlTurn = 0; const pvReset = () => { pvLow = 0; pvEma = 16; pvN = 0; };
function frame(now) {
  requestAnimationFrame(frame); if (Home.on) { last = now; return; }
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
  if (busy) return;
  if (playing && hasWork()) { if (!sndClock()) t = (t + dt) % D; dirty = true; } else if (Snd.on) Snd.stop();
  if (!dirty) return;
  if (playing && now - pvAt < 13) return; // 60 pictures a second is enough on a 120 Hz screen
  if (playing && pvAt && now - pvAt < 400) { pvEma += (now - pvAt - pvEma) * 0.12; if (++pvN > 24 && pvEma > 27 && pvLow < 2) { pvLow++; pvN = 0; pvEma = 16; } }
  pvAt = now; dirty = false; const lite = st.pq !== 'high' ? 1 : playing ? pvLow : 0;
  sizePreview();
  try {
    const guides = null;
    boxes = renderTo(pctx, t, { bg: true, ring: true, text: true, snow: true, ui: true, sel: ticks.size > 1 ? null : drag ? drag.n : sel, hov: hover, guides },
      playing ? { aa: lite ? 1 : 3, blur: lite < 2 && st.pq === 'high', fps: 30, sub: lite ? 3 : 4, step: 8 } : { aa: st.pq === 'high' ? 5 : 2, blur: st.pq === 'high', fps: 30, sub: 5 }, guides);
    if (ticks.size > 1) drawGuides();
  } catch (e) { console.error(e); }
  $('tlab').innerHTML = `${t.toFixed(1)} <span>/ ${D.toFixed(1)} s</span>`; if (isEasy()) { const s = $('ezSeek'); s.value = Math.round(t / D * 1000); paintRange(s); }
  if (!playing || !(++tlTurn & 1)) tlW && tlW.draw(); if (tab === 'export' && ui.make === 'still') lenNote();
  if (animOn()) { animPanel(); grW && grW.draw(); }
}
function setPlaying(v) {
  if (!v) Snd.stop(); else sndSoon();
  if (playing !== v) pvReset(); playing = v;
  $('bPlay').innerHTML = v ? ICON_PAUSE : ICON_PLAY;
  $('bPlay').setAttribute('aria-label', v ? 'Pause' : 'Play');
  dirty = true;
}
$('bPlay').addEventListener('click', () => setPlaying(!playing));

/* ---------- arranging and animating on the canvas ---------- */
// pieces of one design move as one; hold Alt to move a single piece
const matesOf = n => { const l = layerById(n); return l && l.grp ? st.layers.filter(q => q.grp === l.grp && q.id !== n).map(q => ({ l: q, x: q.x, y: q.y, k: (st.anim[q.id] || []).map(z => [z.x, z.y]) })) : []; };
function moveMate(m, dx, dy) { m.l.x = m.x + dx; m.l.y = m.y + dy; (st.anim[m.l.id] || []).forEach((z, i) => { if (m.k[i]) { z.x = m.k[i][0] + dx; z.y = m.k[i][1] + dy; } }); }
// the easy view: a drag moves, sizes or turns the whole layer, so nothing drifts later in the video
const ezBase = (n, v) => { const K = st.anim[n]; delete st.anim[n]; const r = v ? Anim.setValue(st, n, 0, v) : Anim.at(st, n, 0); if (K) st.anim[n] = K; return r; };
function ezGrab(n) { const l = layerById(n); return { n, l, b: ezBase(n), size: l && l.size, w: l && l.w, h: l && l.h, k: Anim.keys(st, n).map(q => ({ x: q.x, y: q.y, s: q.s, r: q.r })) }; }
function ezMove(g, dx, dy) { ezBase(g.n, { x: g.b.x + dx, y: g.b.y + dy }); Anim.keys(st, g.n).forEach((q, i) => { if (g.k[i]) { q.x = g.k[i].x + dx; q.y = g.k[i].y + dy; } }); }
function ezForm(g, k, turn) {
  const l = g.l, real = !!l; if (l && l.type === 'text') l.size = Math.max(8, Math.round(g.size * k)); else if (l) { l.w = Math.max(8, Math.round(g.w * k)); if (g.h) l.h = Math.max(8, Math.round(g.h * k)); }
  ezBase(g.n, { ...(real ? {} : { s: Math.round(g.b.s * k * 1000) / 1000 }), r: Math.round((g.b.r + turn) * 10) / 10 }); Anim.keys(st, g.n).forEach((q, i) => { if (!g.k[i]) return; if (!real) q.s = g.k[i].s * k; q.r = g.k[i].r + turn; });
}
function ezRest() { // a moment when the whole design is on screen
  if (wing !== 'psd') return; let a = 0, b = D; for (const u of unitsOf()) { const v = startU(u); if (v === null) continue; a = Math.max(a, v + Math.max(...u.map(landOf))); b = Math.min(b, ...u.map(leaveOf)); } a = Math.min(a, D - 0.1); const n = b > a ? Math.min(Math.max(t, a), Math.max(a, b - 0.05)) : a; if (n !== t) { t = n; dirty = true; }
}
function toDesign(e) { const r = pv.getBoundingClientRect(), F = Comp.FMT[st.fmt]; return { x: (e.clientX - r.left) / r.width * F.W, y: (e.clientY - r.top) / r.height * F.H }; }
function hit(p) { return Anim.ids(st).find(n => { const b = boxes[n]; return b && !locked(n) && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; }) || null; }
function pick(L) { ticks.clear(); if (L) ticks.add(L); anchor = L; nameTyped = false; sel = L; if (L) { curL = L; selKey = Anim.keyAt(st, L, t); } dirty = true; paintTicks(); ezBar(); grW && grW.draw(); if ($('layerList')) { renderLayers(); const li = L && !mobile() && $('layerList').querySelector(`li[data-id="${L}"]`); if (li && li.offsetParent) li.scrollIntoView({ block: 'nearest' }); } if (tab === 'text' && L) { const q = layerById(L); if ((q && q.type === 'text') || L === 'head') showText(txTab === 'add' ? 'style' : txTab); } if (animOn()) renderFX(); }
// transform handles on the selected layer: corners/edges scale, the round knob rotates
function handleAt(p) {
  const L = sel, b = L && !locked(L) && boxes[L]; if (!b || ticks.size > 1) return null;
  const F = Comp.FMT[st.fmt], r = 18 * F.W / Math.max(200, pv.clientWidth);
  const ru = 1 / Math.max(pv.width / F.W, 0.25);
  if (Math.hypot(p.x - (b.x + b.w / 2), p.y - (b.y - 40 * ru)) < r * 1.2) return 'rot';
  const thin = [b.w > 90 * ru, b.h > 90 * ru];
  for (const [x, y] of [[0, 0], [0.5, 0], [1, 0], [0, 0.5], [1, 0.5], [0, 1], [0.5, 1], [1, 1]])
    if ((x !== 0.5 || thin[0]) && (y !== 0.5 || thin[1]) && Math.hypot(p.x - (b.x + b.w * x), p.y - (b.y + b.h * y)) < r) return 'scale';
  return null;
}
pv.addEventListener('pointerdown', e => {
  if (e.button === 2 || (e.button === 0 && e.ctrlKey)) return; const p0 = toDesign(e), h = handleAt(p0);
  if (h) {
    const b = boxes[sel], v = Anim.at(st, sel, t);
    if (Anim.animated(st, sel) && playing) setPlaying(false);
    drag = { n: sel, mode: h, cx: b.x + b.w / 2, cy: b.y + b.h / 2, px: p0.x, py: p0.y, s0: v.s, r0: v.r, moved: false, own: isEasy() ? ezGrab(sel) : null };
    pv.setPointerCapture(e.pointerId); return;
  }
});
pv.addEventListener('pointerdown', e => {
  if (drag || e.button === 2 || (e.button === 0 && e.ctrlKey)) return;
  const p = toDesign(e), n = hit(p);
  if (n && e.shiftKey) { chooseRow(n, { toggle: true }, Anim.ids(st)); return; }
  const C = chosen(), group = n && C.length > 1 && C.includes(n) ? C.filter(id => !locked(id)) : null; if (!group) pick(n);
  if (!n) return;
  if (group) { if (playing) setPlaying(false); drag = dragRoom({ n, group, px: p.x, py: p.y, vx: 0, vy: 0, gx: 0, gy: 0, moved: false }); pv.setPointerCapture(e.pointerId); pv.style.cursor = 'grabbing'; return; }
  if (isEasy() ? n !== 'ring' : Anim.animated(st, n) && playing) setPlaying(false); if (isEasy()) ezRest();
  const v = Anim.at(st, n, t);
  drag = dragRoom({ n, px: p.x, py: p.y, vx: v.x, vy: v.y, moved: false, own: isEasy() ? ezGrab(n) : null, mates: e.altKey ? [] : matesOf(n) });
  pv.setPointerCapture(e.pointerId); pv.style.cursor = 'grabbing';
});
pv.addEventListener('pointermove', e => {
  const p = toDesign(e);
  if (drag && drag.mode) {
    drag.moved = true;
    let vals;
    if (drag.mode === 'scale') {
      const d0 = Math.max(4, Math.hypot(drag.px - drag.cx, drag.py - drag.cy)), d1 = Math.hypot(p.x - drag.cx, p.y - drag.cy);
      let s = Math.max(0.02, drag.s0 * d1 / d0); if (e.shiftKey) s = Math.round(s * 20) / 20;
      vals = { s: Math.round(s * 1000) / 1000 };
    } else {
      const a0 = Math.atan2(drag.py - drag.cy, drag.px - drag.cx), a1 = Math.atan2(p.y - drag.cy, p.x - drag.cx);
      let r = drag.r0 + (a1 - a0) * 180 / Math.PI; if (e.shiftKey) r = Math.round(r / 15) * 15;
      vals = { r: Math.round(r * 10) / 10 };
    }
    if (drag.own) { ezForm(drag.own, vals.s ? vals.s / drag.s0 : 1, vals.r === undefined ? 0 : vals.r - drag.r0); dirty = true; return; }
    const i = Anim.setValue(st, drag.n, Widgets.snap(t), vals); if (i >= 0) selKey = i;
    dirty = true; return;
  }
  if (drag) {
    const dx = p.x - drag.px, dy = p.y - drag.py;
    if (!drag.moved && Math.hypot(dx, dy) < 2) return;
    drag.moved = true;
    const F = Comp.FMT[st.fmt], snapD = 10 * F.W / Math.max(200, pv.clientWidth);
    let nx = Math.round(drag.vx + dx), ny = Math.round(drag.vy + dy);
    const was = snapOn; if (e.altKey) snapOn = null; else [nx, ny] = snapMove(drag, nx, ny, snapD); if (snapOn || was) drawGuides();
    if (drag.group) { shiftAll(drag.group, nx - drag.gx, ny - drag.gy); drag.gx = nx; drag.gy = ny; dirty = true; return; }
    for (const m of drag.mates || []) moveMate(m, nx - drag.vx, ny - drag.vy);
    if (drag.own) { ezMove(drag.own, nx - drag.vx, ny - drag.vy); dirty = true; return; }
    const i = Anim.setValue(st, drag.n, Widgets.snap(t), { x: nx, y: ny });
    if (i >= 0) selKey = i;
    dirty = true; return;
  }
  const hh = handleAt(p); if (hh) { pv.style.cursor = hh === 'rot' ? 'alias' : 'nwse-resize'; return; }
  const n = hit(p); if (n !== hover) { hover = n; dirty = true; }
  pv.style.cursor = n ? 'grab' : 'default';
});
const endDrag = () => { if (snapOn) { snapOn = null; drawGuides(); } if (drag) { if (drag.moved) { save(); if (drag.own && tab === 'text') showInspector(); } else if (drag.group) pick(drag.n); drag = null; pv.style.cursor = 'grab'; dirty = true; } };
pv.addEventListener('pointerup', endDrag); pv.addEventListener('pointercancel', endDrag);
pv.addEventListener('pointerleave', () => { if (!drag && hover) { hover = null; dirty = true; } });


/* ---------- edit text in place: double-click a text layer or the headline (preview or timeline) ---------- */
let textEd = null;
const editable = L => L === 'head' || (layerById(L) || {}).type === 'text';
function editText(L) {
  if (!editable(L)) return false;
  closeTextEd(true);
  if (playing) setPlaying(false);
  const l = L === 'head' ? null : layerById(L);
  const orig = L === 'head' ? st.head.lines.map(x => x.text).join('\n') : l.text;
  const b = boxes[L] || { x: Comp.FMT[st.fmt].W * 0.2, y: Comp.FMT[st.fmt].H * 0.3, w: Comp.FMT[st.fmt].W * 0.6, h: 200 };
  const fr = $('frame').getBoundingClientRect(), pr = pv.getBoundingClientRect(), k = pr.width / Comp.FMT[st.fmt].W;
  const ta = document.createElement('textarea'); ta.className = 'texted'; ta.value = orig; ta.spellcheck = false;
  ta.setAttribute('aria-label', 'Edit text. Enter makes a new line. Click outside or press Ctrl+Enter to finish, Esc to cancel.');
  const fs = Math.max(13, Math.min(40, (L === 'head' ? st.head.size : l.size) * k * 0.55));
  Object.assign(ta.style, { left: (pr.left - fr.left + b.x * k) + 'px', top: (pr.top - fr.top + b.y * k) + 'px', width: Math.max(180, b.w * k) + 'px', minHeight: Math.max(60, b.h * k) + 'px', fontSize: fs + 'px', textAlign: L === 'head' ? st.head.align : l.align });
  $('frame').appendChild(ta);
  const apply = v => {
    if (L === 'head') {
      const parts = v.split('\n'), old = st.head.lines;
      st.head.lines = parts.map((tx, i) => Object.assign({}, old[Math.min(i, old.length - 1)] || { c1: '#ffffff', c2: '#ffffff' }, { text: tx }));
      renderLines();
    } else { l.text = v; }
    dirty = true;
  };
  ta.addEventListener('input', () => apply(ta.value));
  ta.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); apply(orig); closeTextEd(false); }
    else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); closeTextEd(true); }
  });
  ta.addEventListener('blur', () => closeTextEd(true));
  textEd = { ta, L, orig };
  sel = curL = L; dirty = true;
  setTimeout(() => { ta.focus(); ta.select(); }, 0);
  return true;
}
function closeTextEd(keep) {
  if (!textEd) return;
  const { ta, orig } = textEd; textEd = null;
  ta.remove();
  if (keep && ta.value !== orig) { save(); if (typeof showInspector === 'function') showInspector(); }
  dirty = true;
}
pv.addEventListener('dblclick', e => { const n = hit(toDesign(e)); if (n) editText(n); });

function nudge(dx, dy) {
  const C = chosen(); if (C.length > 1) { shiftAll(C.filter(id => !locked(id)), dx, dy); dirty = true; save(); return; }
  const L = sel || curL, v = Anim.at(st, L, t);
  if (Anim.animated(st, L) && playing) setPlaying(false);
  if (isEasy()) { ezMove(ezGrab(L), dx, dy); dirty = true; save(); return; }
  const i = Anim.setValue(st, L, Widgets.snap(t), { x: v.x + dx, y: v.y + dy }); if (i >= 0) selKey = i;
  dirty = true; save();
}
function addKey() {
  if (playing) setPlaying(false);
  const ex = Anim.keyAt(st, curL, Widgets.snap(t));
  if (ex >= 0) { Anim.deleteKey(st, curL, ex); selKey = -1; dirty = true; save(); return; }
  selKey = Anim.addKey(st, curL, Widgets.snap(t));
  sel = curL; dirty = true; save();
}
function delKey() {
  if (selKey < 0) return;
  Anim.deleteKey(st, curL, selKey); selKey = -1; dirty = true; save();
}
function jump(dir) {
  const ks = Anim.keys(st, curL), times = ks.length ? ks.map(k => k.t) : markers();
  if (!times.length) return;
  if (playing) setPlaying(false);
  const e = 1 / 120;
  let tt = dir < 0 ? [...times].reverse().find(x => x < t - e) : times.find(x => x > t + e);
  if (tt === undefined) tt = dir < 0 ? times[times.length - 1] : times[0];
  t = tt; selKey = ks.length ? Anim.keyAt(st, curL, t) : -1; dirty = true;
}
$('bKey').addEventListener('click', addKey);
$('tPrev').addEventListener('click', () => jump(-1));
$('tNext').addEventListener('click', () => jump(1));

/* ---------- search for any tool ---------- */
const findStyle = k => { enter('show'); showTab('flyers'); styView = 'all'; styOpen = true; renderStyles(); const b = $('styles').querySelector(`[data-style="${k}"]`); if (b) { b.click(); UI.reveal(b.closest('.card')); setTimeout(() => b.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80); } };
const findFeel = k => { showTab('smart'); if (!psdLayers().length) return UI.toast('Open a design first, then choose its motion'); $('smFeel').value = k; paintFeel(); smartAnimate(); };
const findFx = k => { const l = sel && layerById(sel); if (!l) return UI.toast('Tap a layer first, then search for the effect'); if (l.type !== 'effect' || Fx.LIST[k].all) { if (isEasy()) setEasy(false); showInspector(); if (!wide.matches) showTab('anim'); addFx(k); } };
function finderItems() {
  const go = (id, label, icon, sub, run, more, key) => ({ id, label, icon, sub, run, more, key, w: 1.5 }), P = (id, label, icon, sub, b, more, key) => go(id, label, icon, sub, () => $(b).click(), more, key), L = [
    go('new', 'New project', 'plus', 'Start screen', goHome, 'create start blank'), go('home', 'All my projects', 'grid', 'Start screen', goHome, 'saved list continue home'),
    go('open', 'Open a design', 'up2', 'PSD, PDF, Figma, SVG or PixelLab', () => { showTab('smart'); $('smPsd').click(); }, 'psd pdf figma svg plp illustrator import file'), go('fly', 'Add flyers', 'image', 'Showcase', () => { showTab('flyers'); $('fFiles').click(); }, 'images pictures upload'),
    go('play', playing ? 'Pause' : 'Play', 'play', 'Timeline', () => setPlaying(!playing), 'start stop preview', 'Space'), P('undo', 'Undo', 'undo', 'Go back one step', 'bUndo', '', 'Ctrl Z'), P('redo', 'Redo', 'M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 000 11H13', 'Go forward one step', 'bRedo', '', 'Ctrl Y'),
    go('export', 'Export the video', 'M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 20h14', 'MP4, GIF, frames or a picture', () => showTab('export'), 'download save mp4 gif png render'), P('theme', 'Light or dark app', 'sun', 'How the app looks', 'bTheme', 'theme mode'), go('prefs', 'Settings', 'look', 'Theme, GPU, quality and more', () => Prefs.show(), 'preferences options gpu graphics dark light performance speed folder', 'Ctrl ,'), P('easy', isEasy() ? 'Turn Easy view off' : 'Turn Easy view on', 'bulb', 'Only the steps you need', 'bEasy', 'beginner simple'),
    P('pack', 'Save project file', 'M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 20h14', 'Take this project to another computer', 'bProjSave', 'backup inxpire'), P('full', 'Preview', 'whole', 'See it large', 'vFull', 'full screen big watch', 'F')];
  L.push(go('font', 'Change the font', 'text', 'Text', () => { if (sel && layerById(sel) && layerById(sel).type === 'text') { showInspector(); if (!wide.matches) showTab('anim'); } else showTab('text'); }, 'typeface typography letters bold weight upload'), go('addt', 'Add text', 'text', 'New layer', () => $('bAddText').click(), 'words caption line'), go('addi', 'Add a picture', 'image', 'New layer', () => $('imgFile').click(), 'image photo png logo sticker upload'), go('adds', 'Add a shape', 'shape', 'New layer', () => $('bAddShape').click(), 'circle square rectangle box'), go('adde', 'Add an effect to a layer', 'fx', 'Properties', () => { if (!efOf()) return UI.toast('Tap a layer first'); if (isEasy()) setEasy(false); showInspector(); if (!wide.matches) showTab('anim'); setTimeout(openEf, 120); }, 'glow shadow blur light'));
  if (wing === 'psd') { L.push(go('t:smart', 'Animate my design', 'spark', 'Design', () => { showTab('smart'); $('smGo').click(); }, 'smart automatic motion'), go('sh', 'Shuffle motion', 'mix', 'Design', () => { showTab('smart'); $('smShuffle').click(); }, 'random another'), go('so', 'Shuffle order', 'mix', 'Design', () => { showTab('smart'); $('smOrder').click(); }, 'random sequence')); for (const [k, v] of Object.entries(Smart.STYLE)) L.push({ id: 'm:' + k, label: v.label, sub: 'Animation style', icon: 'spark', more: 'motion ' + (v.sub || v.note || ''), run: () => findFeel(k) }); }
  for (const k of Object.keys(Styles.LIST)) L.push({ id: 's:' + k, label: Styles.LIST[k].label, sub: 'Presentation style', icon: 'stack', more: 'flyer showcase 3d', run: () => findStyle(k) });
  for (const [k, v] of Object.entries(Fx.LIST)) L.push({ id: 'e:' + k, label: v.n, sub: 'Effect: ' + v.s, icon: 'fx', more: 'layer effect ' + Fx.GROUPS[v.g], run: () => findFx(k) });
  for (const [k, F] of Object.entries(Comp.FMT)) L.push({ id: 'z:' + k, label: `Size ${F.label}, ${F.name}`, sub: `${F.W} × ${F.H} canvas`, icon: 'whole', more: 'canvas ratio ' + F.cat, run: () => setFmt(k) });
  for (const id of Anim.ids(st)) L.push({ id: 'l:' + id, label: Anim.label(st, id), sub: 'Layer in this project', icon: 'stack', w: -0.5, run: () => { pick(id); if (!mobile() && !isEasy()) showInspector(); } });
  return L;
}
Finder.setup({ titleOf: k => titleOf(k), show: k => showTab(k), phone: mobile, items: finderItems, free: () => !busy && !Home.on && $('done').hidden, tips: () => wing === 'psd' ? ['t:smart', 'open', 'e:shadow', 'e:sweep', 'sh', 'z:9x16', 'export', 'theme'] : ['fly', 's:bracelet', 's:cube', 'z:9x16', 'open', 'export', 'theme'] });
$('bFind').addEventListener('click', () => Finder.start());
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key === ',') { e.preventDefault(); e.stopPropagation(); if (!Prefs.hide()) Prefs.show(); } }, true);
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); e.stopPropagation(); Finder.start(); } }, true);
document.addEventListener('keydown', e => {
  const a = document.activeElement;
  const typing = a && (a.tagName === 'TEXTAREA' || a.isContentEditable || (a.tagName === 'INPUT' && /^(text|number|search|email|url)$/.test(a.type)));
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (mod && k === 'z' && !typing) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && k === 'y' && !typing) { e.preventDefault(); redo(); return; }
  const C = chosen(), many = C.length > 1;
  if (mod && k === 'd' && !typing && sel) { e.preventDefault(); if (many) dupMany(C); else if (canDup(sel)) dupAny(sel); return; }
  if (mod && k === 'e' && !typing && !busy && sel) { e.preventDefault(); if (many) joinChosen(); else { const l = layerById(sel); if (l && l.psd && below(sel)) mergeNow([below(sel), sel]); } return; }
  if (mod && k === 'a' && !typing && !busy) { const L = tab === 'smart' ? psdLayers().map(l => l.id) : Anim.ids(st).filter(id => !locked(id) && layerById(id)); if (L.length) { e.preventDefault(); chooseSet(L); } return; }
  if (mod && (e.key === ']' || e.key === '[' || e.code === 'BracketRight' || e.code === 'BracketLeft') && !typing && !busy && sel) { e.preventDefault(); const up = e.key === ']' || e.key === '}' || e.code === 'BracketRight'; stackMany(C, e.shiftKey ? (up ? 'front' : 'back') : up ? 1 : -1); return; }
  if (mod && !typing && !e.shiftKey && !busy && (k === 'c' || k === 'v') && !String(getSelection())) { if (k === 'c' && sel && layerById(sel)) { e.preventDefault(); copyLayer(sel); return; } if (k === 'v' && copied && copyAt > leftAt) { e.preventDefault(); pasteLayer(); return; } }
  if (typing || mod || e.altKey || busy || UI.open) return;
  const inCtl = a && /INPUT|SELECT|TEXTAREA/.test(a.tagName);
  if (e.key === ' ' && !inCtl && a?.tagName !== 'BUTTON') { e.preventDefault(); setPlaying(!playing); return; }
  if (k === 'k' && !inCtl) { addKey(); return; }
  if (k === 'g' && !inCtl) { setGrid({ on: !ui.grid.on }); return; }
  if (!inCtl && !mobile()) { if (k === 'f') { theatre(!document.body.classList.contains('theatre')); return; } if (k === '0') { setZoom(1); return; } if (e.key === '+' || e.key === '=') { zoomStep(1); return; } if (e.key === '-') { zoomStep(-1); return; } if (k === 'l') { setLy(!lyOpen()); return; } if (e.key === '\\') { setLib(document.body.classList.contains('nolib')); return; } }
  if ((e.key === 'Delete' || e.key === 'Backspace') && !inCtl && tlW && tlW.picked().size > 1) {
    e.preventDefault(); const P = tlW.picked();
    for (const L of Object.keys(st.anim)) st.anim[L] = st.anim[L].filter(k => !P.has(k));
    tlW.clearPicked(); selKey = -1; dirty = true; save(); return;
  }
  if ((e.key === 'Delete' || e.key === 'Backspace') && !inCtl && many) { e.preventDefault(); deleteMany(C); return; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && !inCtl && selKey >= 0) { e.preventDefault(); delKey(); return; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && !inCtl && sel) { e.preventDefault(); const nm = Anim.label(st, sel); deleteLayer(sel); after('Deleted ' + nm); return; }
  if (e.key === 'Escape' && document.body.classList.contains('theatre')) { theatre(false); return; }
  if (e.key === 'Escape' && ordTap) { endTap(false); return; }
  if (e.key === 'Escape' && !busy && inExport()) { goBack(); return; }
  if (e.key === 'Escape') { pick(null); selKey = -1; closeSheet(); return; }
  const d = e.shiftKey ? 10 : 1, mv = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key];
  if (mv && sel && !inCtl) { e.preventDefault(); nudge(mv[0], mv[1]); }
});

/* ---------- animate panel ---------- */
function layerOptions() {
  const sel0 = $('aLayer'), ids = Anim.ids(st);
  sel0.innerHTML = ids.map(() => '<option></option>').join('');
  ids.forEach((L, i) => { sel0.options[i].value = L; sel0.options[i].textContent = Anim.label(st, L); });
  if (!ids.includes(curL)) curL = ids[0] || 'head';
  sel0.value = curL;
}
$('aLayer').addEventListener('change', e => { pick(e.target.value); });
function animPanel() {
  fxDup(); const L = curL, v = Anim.at(st, L, t), ks = Anim.keys(st, L), ae = document.activeElement;
  if ($('aLayer').options.length !== Anim.ids(st).length) layerOptions();
  if ($('aLayer').value !== L) $('aLayer').value = L;
  const put = (id, val) => { if (ae !== $(id)) $(id).value = val; };
  put('aX', Math.round(v.x)); put('aY', Math.round(v.y));
  put('aS', Math.round(v.s * 100)); put('aR', Math.round(v.r)); put('aO', Math.round(v.o * 100));
  $('vAS').textContent = Math.round(v.s * 100) + '%'; $('vAR').textContent = Math.round(v.r) + '°'; $('vAO').textContent = Math.round(v.o * 100) + '%';
  const onKey = Anim.keyAt(st, L, t) >= 0;
  $('aState').textContent = ks.length
    ? `${ks.length} keyframe${ks.length > 1 ? 's' : ''}. ${onKey ? 'Editing the keyframe at the playhead.' : 'Changing a value adds a keyframe here.'}`
    : 'Not animated: changes apply to the whole video. Add a keyframe to start animating.';
  $('kDel').disabled = selKey < 0; $('kClear').disabled = !ks.length;
  const e = graphEase();
  $('gNote').textContent = e ? `cubic-bezier(${e.map(x => +x.toFixed(2)).join(', ')}) from keyframe ${selKey + 1} to ${selKey + 2}` : 'Select a keyframe on the timeline (not the last one) to shape its easing.';
}
const setA = vals => {
  if (Anim.animated(st, curL) && playing) setPlaying(false);
  const i = Anim.setValue(st, curL, Widgets.snap(t), vals); if (i >= 0) selKey = i;
  dirty = true; save();
};
$('aX').addEventListener('input', e => { if (e.target.value !== '') setA({ x: +e.target.value }); });
$('aY').addEventListener('input', e => { if (e.target.value !== '') setA({ y: +e.target.value }); });
$('aS').addEventListener('input', e => setA({ s: +e.target.value / 100 }));
$('aR').addEventListener('input', e => setA({ r: +e.target.value }));
$('aO').addEventListener('input', e => setA({ o: +e.target.value / 100 }));
$('kAdd').addEventListener('click', addKey);
$('kDel').addEventListener('click', delKey);
$('kPrev').addEventListener('click', () => jump(-1));
$('kNext').addEventListener('click', () => jump(1));
$('kClear').addEventListener('click', () => { Anim.remove(st, curL, t); const own = moHost(curL) || layerById(curL); if (own) { delete own.mo; delete own.fx; } if ($('fxGrid').dataset.key) renderFX(); selKey = -1; dirty = true; save(); });

$('pDur').addEventListener('input', e => { pDur = +e.target.value; $('vPDur').textContent = pDur.toFixed(2) + ' s'; });
const EASE_LABEL = { linear: 'Linear', easy: 'Easy ease', easeOut: 'Ease out', easeIn: 'Ease in', smooth: 'Smooth', back: 'Overshoot', snap: 'Snap' };
$('eases').innerHTML = Object.keys(Anim.EASES).map(k => `<button type="button" data-e="${k}">${EASE_LABEL[k]}</button>`).join('');
function graphEase() { const ks = Anim.keys(st, curL); return selKey >= 0 && selKey < ks.length - 1 ? ks[selKey].e : null; }
$('eases').addEventListener('click', e => {
  const b = e.target.closest('[data-e]'); if (!b || !graphEase()) return;
  { const kk = Anim.keys(st, curL)[selKey]; kk.e = Anim.EASES[b.dataset.e].slice(); delete kk.sp; }
  grW.draw(); dirty = true; save();
});

/* ---------- controls ---------- */
const getP = p => p.split('.').reduce((o, k) => o[k], st);
const setP = (p, v) => { const ks = p.split('.'), l = ks.pop(); ks.reduce((o, k) => o[k], st)[l] = v; };
const fx = n => v => v.toFixed(n);
const B = [
  ['hold', 'hold', 'num', v => v.toFixed(2) + ' s', 'vHold', rebuild],
  ['speed', 'speed', 'num', null, null, rebuild],
  ['sheet', 'sheet', 'str', null, null, () => { for (const f of flyers) makeTex(f); buildBack(); rebuild(); }],
  ['blur', 'blur', 'bool'],
  ['backMode', 'back.mode', 'str', null, null, () => { backRows(); buildBack(); if (st.back.mode === 'image' && !as.backImg) $('backFile').click(); }],
  ['backColor', 'back.color', 'str', null, null, buildBack],
  ['gloss', 'paper.gloss', 'num', fx(2), 'vGloss'],
  ['corner', 'paper.corner', 'num', v => v + ' px', 'vCorner'],
  ['creases', 'paper.creases', 'bool'],
  ['headOn', 'head.on', 'bool'],
  ['font', 'head.font', 'str', null, null, loadFont],
  ['weight', 'head.weight', 'num', null, null, loadFont],
  ['size', 'head.size', 'num', v => v + ' px', 'vSize'],
  ['lh', 'head.lh', 'num', fx(2), 'vLh'],
  ['track', 'head.track', 'num', v => (v * 100).toFixed(1) + '%', 'vTrack'],
  ['align', 'head.align', 'str'],
  ['intro', 'head.intro', 'bool'],
  ['logoOn', 'logo.on', 'bool'],
  ['logoH', 'logo.h', 'num', v => v + ' px', 'vLogoH'],
  ['handleOn', 'handle.on', 'bool'],
  ['handleName', 'handle.name', 'str'],
  ['handleS', 'handle.s', 'num', fx(2), 'vHandleS'],
  ['pillOn', 'pill.on', 'bool'],
  ['pillC1', 'pill.c1', 'str'], ['pillC2', 'pill.c2', 'str'],
  ['pillS', 'pill.s', 'num', fx(2), 'vPillS'], ['pillSh', 'pill.sh', 'num', v => Math.round(v * 100) + '%', 'vPillSh'],
  ['fmt', 'fmt', 'str', null, null, () => resized()],
  ['bgTop', 'bg.top', 'str'], ['bgMid', 'bg.mid', 'str'], ['bgBottom', 'bg.bottom', 'str'],
  ['arcsOn', 'arcs.on', 'bool'], ['arcColor', 'arcs.color', 'str'],
  ['snowOn', 'snow.on', 'bool'], ['snowAmt', 'snow.amount', 'num', v => String(v), 'vSnow'], ['snowColor', 'snow.color', 'str'], ['snowCrys', 'snow.crystals', 'bool'], ['snowSpeed', 'snow.speed', 'num', v => v.toFixed(1) + '×', 'vSnowSp'], ['snowSize', 'snow.size', 'num', v => Math.round(v * 100) + '%', 'vSnowSz'], ['snowWind', 'snow.wind', 'num', v => (Math.abs(v) < 0.05 ? 'None' : (v < 0 ? 'Left ' : 'Right ') + Math.round(Math.abs(v) * 100) + '%'), 'vSnowW'],
  ['ringOn', 'ring.on', 'bool'],
  ['ringS', 'ring.s', 'num', fx(2), 'vRingS'],
  ['pq', 'pq', 'str'], ['safe', 'safe', 'bool'],
  ['res', 'exp.res', 'num'], ['fps', 'exp.fps', 'num', null, null, lenNote], ['layers', 'exp.layers', 'str'],
];
function fontOptions() {
  const all = [...FONTS, ...customFonts];
  $('font').innerHTML = all.map(() => '<option></option>').join('');
  all.forEach((f, i) => { const o = $('font').options[i]; o.value = f; o.textContent = f; });
}
// chip groups that stand in for the <select class="chips"> elements
const SEGIC = { speed: { cls: 'tall', 0.8: 'quick', 1: 'mid', 1.25: 'slow' }, sheet: { cls: 'line', '4x5': 'r45', '3x4': 'r34', '1x1': 'r11' }, pq: { cls: 'line', high: 'gem', fast: 'bolt' }, smMode: { cls: 'line', auto: 'spark', manual: 'hand' }, bgFit: { cls: 'line', cover: 'fill', contain: 'whole' }, align: { cls: 'only', left: 'al', center: 'ac', right: 'ar' } };
function chips() {
  document.querySelectorAll('select.chips').forEach(s => {
    const box = document.createElement('div'); box.className = 'seg'; box.dataset.for = s.id; box.setAttribute('role', 'group');
    if (s.getAttribute('aria-label')) box.setAttribute('aria-label', s.getAttribute('aria-label'));
    const K = SEGIC[s.id]; if (K) box.classList.add(K.cls); [...s.options].forEach(o => { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = o.value; if (K) { b.innerHTML = UI.ic(K[o.value], K.cls === 'tall' ? 20 : 16) + (K.cls === 'only' ? '' : '<span></span>'); if (K.cls === 'only') { b.title = o.textContent; b.setAttribute('aria-label', o.textContent); } else b.lastChild.textContent = o.textContent; } else b.textContent = o.textContent; if (s.id === 'weight') b.style.fontWeight = o.value; box.appendChild(b); });
    s.after(box); if (s.parentElement.classList.contains('row')) s.parentElement.classList.add('sg'); s.classList.add('sr'); s.tabIndex = -1; s.setAttribute('aria-hidden', 'true');
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || s.value === b.dataset.v) return; s.value = b.dataset.v; s.dispatchEvent(new Event('change')); paintChips(); });
  });
}
document.querySelectorAll('.picks,.arts[data-for]').forEach(box => box.addEventListener('click', e => { const b = e.target.closest('[data-v]'), s = $(box.dataset.for); if (!b || s.value === b.dataset.v) return; s.value = b.dataset.v; s.dispatchEvent(new Event('change')); paintChips(); lenNote(); }));
function paintChips() {
  document.querySelectorAll('[data-for]').forEach(box => { const s = $(box.dataset.for); [...box.children].forEach(b => { const on = b.dataset.v === s.value; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); });
}
function syncUI() {
  if ($('smKind').options.length && $('smKind').value !== (st.kind || '')) { $('smKind').value = st.kind || ''; feelView = st.kind ? 'kind' : 'all'; renderFeels(); }
  fmtOpt(st.fmt);
  for (const [id, path, type, fmt, vid] of B) {
    const el = $(id), v = getP(path);
    if (type === 'bool') el.checked = !!v; else el.value = String(v);
    if (vid) $(vid).textContent = fmt(+v);
  }
  $('pjName').value = st.name || ''; $('vGuides').setAttribute('aria-pressed', String(!!(ui.grid && ui.grid.on) || !!st.safe));
  const F = Comp.FMT[st.fmt];
  $('frame').style.setProperty('--ar', (F.W / F.H).toFixed(4));
  fmtNow = st.fmt; paintSize(); if (ui.grid) drawGuides();
  paintPack(); paintChips(); backRows(); renderLines(); paintSnd(); if (document.getElementById('styles').children.length) { if (styView === 'all' && !document.querySelector(`#styles [data-style="${st.style}"]`)) renderStyles(); else paintStyles(); }
}
function bind() {
  for (const [id, path, type, fmt, vid, after] of B) {
    const el = $(id);
    el.addEventListener(type === 'bool' || el.tagName === 'SELECT' ? 'change' : 'input', () => {
      const v = type === 'bool' ? el.checked : type === 'num' ? +el.value : el.value;
      setP(path, v); if (type === 'bool' && v && /^(ring|head|pill|logo|handle)\.on$/.test(path)) bringBack(path.split('.')[0]);
      if (vid) $(vid).textContent = fmt(v);
      if (after) after();
      dirty = true; save();
    });
  }
}
function bringBack(k) { if (st.order.includes(k)) return; st.removed = (st.removed || []).filter(q => q !== k); st.order.push(k); renderLayers(); layerOptions(); }
function backRows() {
  const m = st.back.mode;
  $('rowBackColor').hidden = m === 'white' || m === 'image';
  $('rowBackImg').hidden = m !== 'image';
  $('backNote').textContent = m === 'brand' ? (as.logoWhite ? 'Uses the logo from Brand, in white.' : 'Add a logo in Brand and it prints here.') : m === 'image' ? (as.backImg ? 'Your image is cropped to the sheet.' : 'Choose an image for the back of the paper.') : m === 'white' ? 'White paper gets deeper side shading so it reads on light backgrounds.' : 'A glossy single-colour back.';
}
function renderLines() {
  const L = st.head.lines;
  $('lines').innerHTML = L.map((l, i) => `<div class="ln"><input type="text" id="lt${i}" aria-label="Line ${i + 1}" maxlength="40"><input type="color" id="lc${i}a" aria-label="Line ${i + 1} start colour"><input type="color" id="lc${i}b" aria-label="Line ${i + 1} end colour"><button type="button" data-del="${i}" aria-label="Remove line ${i + 1}">${XX}</button></div>`).join('');
  L.forEach((l, i) => { $('lt' + i).value = l.text; $('lc' + i + 'a').value = l.c1; $('lc' + i + 'b').value = l.c2; });
  $('bAddLine').disabled = L.length >= 4;
}
$('lines').addEventListener('input', e => {
  const m = e.target.id.match(/^l([tc])(\d)([ab]?)$/); if (!m) return;
  const l = st.head.lines[+m[2]];
  if (m[1] === 't') l.text = e.target.value; else l[m[3] === 'a' ? 'c1' : 'c2'] = e.target.value;
  dirty = true; save();
});
$('lines').addEventListener('click', e => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  st.head.lines.splice(+b.dataset.del, 1); renderLines(); dirty = true; save();
});
$('bAddLine').addEventListener('click', () => {
  if (st.head.lines.length >= 4) return;
  const p = st.head.lines[st.head.lines.length - 1] || { c1: '#A8A49E', c2: '#1A1714' };
  st.head.lines.push({ text: 'New line', c1: p.c1, c2: p.c2 }); renderLines(); dirty = true; save();
});
function loadFont() {
  const spec = `${st.head.weight} 100px "${st.head.font}"`;
  if (document.fonts && document.fonts.load) document.fonts.load(spec).then(() => { dirty = true; }, () => {});
}
function fmtChanged(keep) {
  const L = Comp.layout(st.fmt), F = Comp.FMT[st.fmt], z = Comp.unit(F), was = fmtNow && Comp.FMT[fmtNow] ? Comp.unit(Comp.FMT[fmtNow]) : z;
  for (const k of ['head', 'logo', 'handle', 'pill']) Object.assign(st[k], L[k]);
  st.logo.h = Math.round((F.W >= F.H ? 104 : 118) * z); if (z !== was) for (const k of ['pill', 'handle']) st[k].s = +(st[k].s * z / was).toFixed(3);
  Object.assign(st.ring, L.ring);
  if (!keep) st.anim = {};
  packSolo(null); sel = null; selKey = -1;
  syncUI();
}
/* a new canvas size: the design moves along, centred and as large as it fits, and keeps its animation */
let fmtNow = null; // the size on screen, so a change knows where it came from
function resized() {
  const A = fmtNow && Comp.FMT[fmtNow], B = Comp.FMT[st.fmt]; if (!A || fmtNow === st.fmt) { fmtChanged(); rebuild(); return; }
  const BU = Anim.LAYERS, home = {}; for (const k of BU) home[k] = { x: st[k].x, y: st[k].y };
  const P = st.art || { x: 0, y: 0, w: A.W, h: A.H }, f = Math.min(B.W / P.w, B.H / P.h), Q = { w: P.w * f, h: P.h * f }; Q.x = (B.W - Q.w) / 2; Q.y = (B.H - Q.h) / 2;
  const to = p => ({ x: Q.x + (p.x - P.x) * f, y: Q.y + (p.y - P.y) * f });
  st.layers.forEach(l => refit(l, Anim.keys(st, l.id), { A, B, P, Q, f, to })); (st.merges || []).forEach(m => (m.parts || []).forEach(p => refit(p, [], { A, B, P, Q, f, to })));
  st.art = Q; fmtChanged(true); const r = Math.min(B.W / A.W, B.H / A.H);
  for (const k of BU) { const go = p => ({ x: st[k].x + (p.x - home[k].x) * r, y: st[k].y + (p.y - home[k].y) * r }); Anim.keys(st, k).forEach(q => Object.assign(q, go(q))); refitMotion(st[k].mo, go, r, B, st[k], st.xf[k]); }
  rebuild(); renderLayers(); layerOptions(); dirty = true;
}
function refit(l, ks, c) {
  if (l.type === 'effect') { l.x = c.B.W / 2; l.y = c.B.H / 2; l.w = c.B.W; l.h = c.B.H; ks.forEach(k => { k.x = l.x; k.y = l.y; }); return; }
  const { A, B, P, Q } = c, im = as.assets[l.asset], s = l.xf.s || 1, w0 = l.w, x0 = l.x, y0 = l.y; let f = c.f, to = c.to;
  const hOf = w => im ? w * im.height / im.width : l.h || 0, covers = (l.type === 'image' && im || l.type === 'shape') && l.w * s >= P.w * 0.97 && hOf(l.w) * s >= P.h * 0.97;
  if (covers && l.type === 'shape') { l.w = B.W / s; l.h = B.H / s; l.x = B.W / 2; l.y = B.H / 2; f = l.w / w0; to = p => ({ x: l.x + (p.x - x0) * f, y: l.y + (p.y - y0) * f }); }
  else if (covers) { // a background fills the new canvas, and goes back to its own place when the shape fits again
    const g = l.full && l.full.at.every((v, i) => Math.abs(v - [l.x, l.y, l.w][i]) < 0.5) ? l.full : { dx: (l.x - P.x) / P.w, dy: (l.y - P.y) / P.h, w: l.w / P.w };
    let x = Q.x + g.dx * Q.w, y = Q.y + g.dy * Q.h, w = g.w * Q.w; const W = w * s, H = hOf(w) * s, ok = x - W / 2 < 1.5 && x + W / 2 > B.W - 1.5 && y - H / 2 < 1.5 && y + H / 2 > B.H - 1.5;
    if (!ok) { const z = Math.max(1, B.W / W, B.H / H); w *= z; x = B.W / 2; y = B.H / 2; }
    l.x = x; l.y = y; l.w = w; l.full = { dx: g.dx, dy: g.dy, w: g.w, at: [x, y, w] }; f = w / w0; to = p => ({ x: x + (p.x - x0) * f, y: y + (p.y - y0) * f });
  } else { Object.assign(l, to(l)); if (l.w) l.w *= f; if (l.h) l.h *= f; if (l.type === 'text') l.size *= f; if (l.type === 'shape') { l.stroke *= f; l.blur *= f; if (l.shape !== 'grid') l.radius *= f; } }
  ks.forEach(k => Object.assign(k, to(k))); refitMotion(l.mo, covers ? c.to : to, f, B, l, l.xf); if (l.psd && l.psd.size) l.psd.size *= f;
}
function refitMotion(m, to, f, B, l, xf) { // the points and distances inside a layer's own movement
  if (!m) return; const pt = (o, k) => { if (o && o[k] && o[k].x !== undefined) o[k] = { ...o[k], ...to(o[k]) }; }, by = (o, ...K) => { if (o) for (const k of K) if (typeof o[k] === 'number') o[k] *= f; }, C = { x: B.W / 2, y: B.H / 2 };
  // the camera and the lights go along at the same scale, or a close shot would land beside the picture
  const rig = r => { const n = { ...r, f: r.f * f, K: r.K.map(q => ({ ...q, x: q.x * f, y: q.y * f, z: q.z * f, foc: (q.foc || 0) * f })) }; if (r.sway) { n.sway = { ...r.sway }; by(n.sway, 'x', 'y', 'z', 'keep'); } if (r.pulse) n.pulse = { ...r.pulse, a: r.pulse.a * f }; if (r.shake) n.shake = r.shake.map(q => ({ ...q, a: q.a * f })); return n; };
  if (m.rig) { m.rig = rig(m.rig); by(m, 'z'); if (m.fly) { m.fly = { ...m.fly }; by(m.fly, 'z0'); } for (const k of ['fxB', 'fxF']) if (m[k]) { const X = m[k] = { ...m[k], rig: m.rig }; for (const j of ['rays', 'glow', 'rings', 'steam', 'bloom']) if (X[j]) { X[j] = { ...X[j], ...to({ x: X[j].x || 0, y: X[j].y || 0 }) }; by(X[j], 'r', 'w'); } if (X.floor) X.floor = { ...X.floor, y: to({ x: 0, y: X.floor.y }).y }; if (X.guides) X.guides = { ...X.guides, b: X.guides.b.map(q => { const p = to({ x: q[0], y: q[1] }), u = to({ x: q[2], y: q[3] }); return [p.x, p.y, u.x, u.y]; }) }; } }
  if (m.cp) m.cp = { ...C }; for (const k of ['cp2', 'wobp']) pt(m, k); pt(m.life, 'piv'); pt(m.beat, 'piv'); pt(m.cam, 'at'); if (m.lights) Object.assign(m.lights, to(m.lights));
  by(m.life, 'x', 'y'); by(m.hang, 'y'); by(m.fly, 'x', 'y'); const I = m.in; if (!I) return; const s = (xf && xf.s) || 1, a = -((xf && xf.r) || 0) * Math.PI / 180, loc = p => { const dx = p.x - l.x, dy = p.y - l.y; return { x: (dx * Math.cos(a) - dy * Math.sin(a)) / s, y: (dx * Math.sin(a) + dy * Math.cos(a)) / s }; };
  if (I.box) I.box = I.open ? { ...loc(C), w: B.W * 1.1 / s, h: B.H * 1.1 / s } : { x: I.box.x * f, y: I.box.y * f, w: I.box.w * f, h: I.box.h * f };
  if (I.type === 'solo') { I.c = loc(C); if (I.u) I.u = { ...I.u, x: I.u.x * f, y: I.u.y * f }; I.fw = B.W / s; I.fh = B.H / s; }
}
// any size can be picked, so the hidden list gets an entry for the ones it does not start with
function fmtOpt(k) { const S = $('fmt'); if (![...S.options].some(o => o.value === k)) { const o = document.createElement('option'); o.value = k; o.textContent = Comp.FMT[k].label; o.dataset.x = 1; S.append(o); } }
function setFmt(k) { if (!Comp.FMT[k] || k === st.fmt) return; fmtOpt(k); $('fmt').value = k; $('fmt').dispatchEvent(new Event('change')); paintChips(); paintSize(); }
function paintSize() {
  const F = Comp.FMT[st.fmt], six = !![...$('fmt').options].find(o => o.value === st.fmt && !o.dataset.x), z = 15 / Math.max(F.W, F.H); $('szBtn').classList.toggle('mine', !six);
  $('szNow').textContent = F.cat === 'own' ? F.name.replace(/ × /, '×') : F.label; $('szBtn').title = `Canvas size: ${F.label === 'Custom' ? F.name : F.label + ', ' + F.name}`; $('szBtn').setAttribute('aria-label', $('szBtn').title); $('szIc').style.width = Math.max(5, F.W * z) + 'px'; $('szIc').style.height = Math.max(4, F.H * z) + 'px';
}
const SZ_CATS = [['social', 'Social posts'], ['wide', 'Wide'], ['print', 'Print and tall screens']], even = v => Math.round(v / 2) * 2;
const ownSize = () => { if (wing === 'psd') return st.src || null; const f = flyers[0]; return f && f.bmp ? [f.ow || f.bmp.width, f.oh || f.bmp.height] : null; }; // the shape of the open design, or of the first flyer
function keyFor(w, h, near = 0.004) { // a ready-made size when it is the same shape, otherwise a size of its own
  const a = w / h, hit = Object.keys(Comp.SIZES).map(k => [k, Math.abs(Math.log(Comp.SIZES[k].W / Comp.SIZES[k].H / a))]).sort((p, q) => p[1] - q[1])[0]; if (hit[1] < near) return hit[0];
  const b = Math.min(5, Math.max(0.2, a)), z = 1080 / Math.min(w, h), W = a >= 1 ? 1080 * b : 1080, H = a >= 1 ? 1080 : 1080 / b, k = Math.min(1, 1920 / Math.max(1, W), 2400 / H); return `c${even(W * k)}x${even(H * k)}`;
}
function paintSizes() {
  if (!$('szList').children.length) $('szList').innerHTML = SZ_CATS.map(([c, n]) => `<h4>${n}</h4><div class="szg" role="group" aria-label="${n}">${Object.entries(Comp.SIZES).filter(([, F]) => F.cat === c).map(([k, F]) => { const z = 26 / Math.max(F.W, F.H); return `<button type="button" data-f="${k}"><i><u style="width:${(F.W * z).toFixed(1)}px;height:${(F.H * z).toFixed(1)}px"></u></i><b>${F.label}</b><span>${F.name}</span></button>`; }).join('')}</div>`).join('');
  $('szList').querySelectorAll('[data-f]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.f === st.fmt); b.title = Comp.out(b.dataset.f).join(' × '); }); const [w, h] = Comp.out(st.fmt); $('szW').value = w; $('szH').value = h; $('szNote').textContent = 'Your design moves to fit, and keeps its animation.';
  const o = ownSize(), k = o && keyFor(o[0], o[1]); $('szMine').hidden = !k || k === st.fmt; if (k) $('szMine').dataset.f = k; UI.say($('szMine'), wing === 'psd' ? 'Same shape as my design' : 'Same shape as my flyers');
}
function openSizes(at) { paintSizes(); UI.pop($('sizePop'), at, null, true); }
$('bReset').addEventListener('click', () => { fmtChanged(); dirty = true; save(); });

// tools rail: side panel on desktop, bottom sheet on phones
const tabs = [...document.querySelectorAll('#rail [data-tab]')];
const EASY_T = { bgx: 'Background', text: 'Words', brand: 'Logo', export: 'Download' }, PRO_TABS = new Set(['sound', 'layers', 'anim', 'scene', 'ai', 'more']);
const titleOf = k => (isEasy() && EASY_T[k]) || (!mobile() && { layers: 'Elements', anim: 'Properties' }[k]) || TITLES[k];
/* ---- the way back: every jump to another panel remembers where it started, so Back always returns to that exact place ---- */
let trail = [], going = false; const ROOTS = new Set(['flyers', 'smart', 'more']), sheetUp = () => document.body.classList.contains('sheet'), libUp = () => !document.body.classList.contains('nolib');
const spot = () => ({ tab, y: document.querySelector('.pbody').scrollTop, sheet: sheetUp(), lib: libUp() }), backSpot = () => trail[trail.length - 1] || { tab: WING[wing][0], y: 0, sheet: false, lib: true };
const inExport = () => tab === 'export' && (mobile() ? sheetUp() : libUp());
function goBack(shut) { // shut: on a phone, down to the design and not to the panel before
  const q = backSpot(); trail.pop(); going = true; try { showTab(q.tab === 'anim' && wide.matches && !mobile() ? 'layers' : q.tab); } finally { going = false; }
  if (mobile()) { if (shut || !q.sheet) closeSheet(); } else { if (!q.lib) setLib(false); const b = tabs.find(z => z.dataset.tab === tab); if (b && b.offsetParent) b.focus({ preventScroll: true }); } document.querySelector('.pbody').scrollTop = q.y; paintBack();
}
let backWas = null; function paintBack() {
  const ex = tab === 'export', on = inExport(), q = ex || trail.length ? backSpot() : null, see = !!q && !ROOTS.has(tab) && (ex || !mobile() || q.sheet), n = q ? 'Back to ' + titleOf(q.tab) : '', B = $('phBack'), G = $('bGoExport');
  B.hidden = !see; B.classList.toggle('word', ex); if (see) { B.title = n + (ex && !mobile() ? ' (Esc)' : ''); B.setAttribute('aria-label', n); } $('sheetClose').hidden = ex && !!q && !q.sheet;
  if (on !== backWas) { backWas = on; G.dataset.was = G.dataset.was || G.innerHTML; G.classList.toggle('back', on); G.innerHTML = on ? UI.ic('left', 18) + 'Back' : G.dataset.was; } if (on) { G.title = B.title; G.setAttribute('aria-label', n); } else { G.removeAttribute('title'); G.removeAttribute('aria-label'); }
}
function backOnce() { // closes whatever is on top, one thing at a time; false when there is nothing to go back from
  if (Prefs.hide()) return true; if (Finder.open) { Finder.hide(); return true; } if (UI.open) { UI.close(); return true; } if (!$('done').hidden) { closeDone(); return true; } if (busy || Home.on) return false;
  if (document.body.classList.contains('theatre')) { theatre(false); return true; } if (ordTap) { endTap(false); return true; } if (inExport() || (trail.length && !ROOTS.has(tab) && (mobile() ? sheetUp() && backSpot().sheet : libUp()))) { goBack(); return true; } if (mobile() && sheetUp()) { closeSheet(); return true; } return false;
}
function showTab(name, fromRail) {
  const was = tab && !going ? spot() : null;
  if (isEasy() && PRO_TABS.has(name)) name = WING[wing][0];
  if (ordTap && name !== 'smart') endTap(false);
  if (fromRail && mobile() && name === tab && document.body.classList.contains('sheet')) { closeSheet(); return; }
  if (fromRail && name === 'export' && inExport()) { goBack(); return; }
  if (fromRail && !mobile() && name === tab) { setLib(document.body.classList.contains('nolib')); return; } // the open tool again: fold the panel away, or bring it back
  if (!mobile()) setLib(true); if (name === 'flyers') enter('show'); if (name === 'smart') enter('psd');
  if (name === 'anim' && wide.matches && !mobile()) { dock(); animPanel(); renderFX(); $('prBody').scrollTop = 0; $('aLayer').focus({ preventScroll: true }); return; } // already open on the right
  tab = name; if (isEasy() && name === 'export' && sel) pick(null);
  if (ROOTS.has(name) || (fromRail && name !== 'export')) trail = []; else if (was && was.tab !== name) { if (trail.length && backSpot().tab === name) trail.pop(); else { if (fromRail) trail = []; trail.push(was); if (trail.length > 10) trail.shift(); } }
  for (const b of tabs) b.setAttribute('aria-selected', String(b.dataset.tab === name));
  for (const b of tabs) if (b.dataset.tab !== 'anim' || !document.body.classList.contains('wide')) $('p-' + b.dataset.tab).hidden = b.dataset.tab !== name;
  $('ptitle').textContent = titleOf(name); $('phFor').hidden = name === 'flyers' || name === 'smart' || name === 'more'; if (mobile()) { const m = tabs.find(b => b.dataset.tab === 'more'), main = tabs.find(b => b.dataset.tab === name); if (main && main.classList.contains('no-phone')) m.setAttribute('aria-selected', 'true'); } document.querySelector('.pbody').scrollTop = 0; paintRanges(true);
  if (mobile()) document.body.classList.add('sheet');
  if (name === 'anim') { animPanel(); grW && grW.draw(); }
  if (name === 'export') renderVault(); if (name === 'bgx') paintThumbs(); if (name === 'sound') paintSnd(); if (name === 'text') showText(); if (name === 'anim') renderFX(); Tiles.wake(); placeList(); if (name === 'anim' || name === 'layers' || name === 'text') showInspector(); paintBack();
}
function closeSheet() { if (tab === 'export' && !going && sheetUp() && mobile()) { goBack(true); return; } document.body.classList.remove('sheet'); paintBack(); }
/* ---------- the workspace ---------- */
let ui = {}; try { ui = JSON.parse(localStorage.getItem('inxpire-ui') || '{}') || {}; } catch (e) { ui = {}; }
const uiSave = () => { try { localStorage.setItem('inxpire-ui', JSON.stringify(ui)); } catch (e) { /* storage may be off */ } };
function setLib(on) { document.body.classList.toggle('nolib', !on); const b = tabs.find(q => q.dataset.tab === tab); if (b) b.setAttribute('aria-expanded', String(on)); dirty = true; if (on) { paintRanges(true); Tiles.wake(); if (slimLy) { slimLy = false; lyShow(); } } paintBack(); }
// with room to spare, everything about the selected layer lives on the right
function dock() {
  const on = wide.matches && !mobile(), P = $('p-anim'), was = document.body.classList.contains('wide'); document.body.classList.toggle('desk', !mobile());
  { const L = $('lyPanel'), home = on ? $('props') : document.querySelector('.center'); if (L.parentElement !== home) home.append(L); lyShow(); placeList(); if (tab === 'layers' || tab === 'anim') $('ptitle').textContent = titleOf(tab); }
  if (on === was) { showInspector(); return; } document.body.classList.toggle('wide', on);
  if (on) { $('prBody').append(P); P.hidden = false; if (tab === 'anim') { tab = ''; showTab('layers'); } } else { document.querySelector('#panel .pbody').insertBefore(P, $('p-text')); P.hidden = tab !== 'anim'; }
  showInspector(); if (on) { animPanel(); renderFX(); }
}
for (const q of [wide, midW, window.matchMedia('(max-width: 679px), (max-width: 959px) and (max-height: 520px)')]) q.addEventListener('change', dock);
/* the Layers panel, on the right like Photoshop. With room to spare it sits under Properties. In a narrower window it stands
   beside the preview, and in a small one it takes turns with the tool panel on the left. */
function lyOpen() { return !mobile() && !isEasy() && (wide.matches ? !ui.lyFold : midW.matches ? !ui.lyOff : slimLy); }
function lyShow() { const on = lyOpen(), B = document.body.classList; B.toggle('lyr', on); $('lyTab').hidden = on || mobile() || wide.matches || isEasy(); $('lyFold').setAttribute('aria-expanded', String(on)); const n = wide.matches ? (on ? 'Fold the Layers panel' : 'Open the Layers panel') : 'Close the Layers panel'; $('lyFold').title = n + ' (L)'; $('lyFold').setAttribute('aria-label', n); dirty = true; }
function setLy(on) { if (mobile() || isEasy()) return; if (wide.matches) ui.lyFold = !on; else if (midW.matches) ui.lyOff = !on; else { slimLy = on; setLib(!on); } uiSave(); lyShow(); }
function placeList() { const m = mobile(), to = !m ? $('lyBody') : tab === 'smart' ? $('smSlot') : $('lySlot'), W = $('lyWrap'), bar = $('mBar'), bt = !m ? $('lyFoot') : tab === 'layers' ? $('lyDock') : $('smDock'); if (W.parentElement !== to) to.append(W); if (bar.parentElement !== bt) bt.prepend(bar); }
const toolsOn = () => { const C = chosen(); return C.length ? C : st.order.includes(curL) ? [curL] : []; };
function lyTools(C, ok) { // the row of buttons under the list works on whatever is lit up
  C = toolsOn();
  const one = C.length === 1 ? layerById(C[0]) : null, on = { merge: C.length > 1 ? ok : !!(one && one.psd && below(one.id)), clone: C.some(id => layerById(id) || canDup(id)), front: C.length > 0, lock: C.length > 0, bin: C.length > 0 }; $('lyTools').querySelectorAll('[data-t]').forEach(b => { b.disabled = !on[b.dataset.t]; });
  const L = $('lyTools').querySelector('[data-t=lock]'), lk = C.length > 0 && C.every(locked), n = lk ? 'Unlock' : 'Lock'; if (L.title !== n) { L.title = n; L.setAttribute('aria-label', n); L.innerHTML = UI.ic(lk ? 'unlock' : 'lock', 18); } L.classList.toggle('on', lk);
}
$('lyTools').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b || busy) return; const C = toolsOn(), k = b.dataset.t; if (!C.length) return;
  if (k === 'merge') { if (C.length > 1) joinChosen($('mName').value.trim()); else mergeNow([below(C[0]), C[0]]); } else if (k === 'clone') { if (C.length > 1) dupMany(C); else dupAny(C[0]); } else if (k === 'front') stackMany(C, 'front');
  else if (k === 'lock') { const lk = C.every(locked); st.locks = (st.locks || []).filter(q => !C.includes(q)); if (!lk) st.locks.push(...C); renderLayers(); after(lk ? 'Unlocked' : 'Locked'); } else if (C.length > 1) deleteMany(C); else { const nm = Anim.label(st, C[0]); deleteLayer(C[0]); renderSmart(); after('Deleted ' + nm); } });
$('lyAdd').addEventListener('click', () => { const r = $('lyAdd').getBoundingClientRect(); UI.menu([
  { label: 'Text', icon: 'text', run: () => { addKit(kitOf('basic:heading')); showTab('text'); showText('style'); } }, { label: 'Picture', icon: 'image', run: () => pickFile('image/*,.svg', f => imageFiles([f])) }, { label: 'Shape', icon: 'shape', run: () => { addLayer(shapeLayer()); showInspector(); after(); } }, { label: 'Grid lines', icon: 'grid', run: gridLayer }, { label: 'Effect layer', icon: 'fx', run: effectLayer }, '-', { label: 'More elements', icon: 'more', run: () => showTab('layers') },
], { x: r.left, y: r.top - 276 }, { title: 'Add a layer' }); });
$('lyFold').addEventListener('click', () => setLy(!lyOpen())); $('lyTab').addEventListener('click', () => setLy(true)); $('lyHead').addEventListener('dblclick', e => { if (wide.matches && !e.target.closest('button')) setLy(!lyOpen()); });
{ // how tall the list is, under Properties
  const el = $('lySize'), P = $('lyPanel'), max = () => Math.max(200, $('props').clientHeight - 170), set = (h, keep) => { if (h) P.style.setProperty('--lyh', Math.round(Math.min(max(), Math.max(170, h))) + 'px'); else P.style.removeProperty('--lyh'); if (keep) { ui.lyH = h ? P.offsetHeight : 0; uiSave(); } };
  el.addEventListener('pointerdown', e => { e.preventDefault(); const y = e.clientY, h = P.offsetHeight; el.setPointerCapture(e.pointerId); el.classList.add('on'); const mv = q => set(h + y - q.clientY), up = () => { el.removeEventListener('pointermove', mv); el.classList.remove('on'); set(P.offsetHeight, true); }; el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up, { once: true }); el.addEventListener('pointercancel', up, { once: true }); });
  el.addEventListener('dblclick', () => set(0, true)); el.addEventListener('keydown', e => { const d = { ArrowUp: 24, ArrowDown: -24 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); set(P.offsetHeight + d, true); } }); if (ui.lyH) P.style.setProperty('--lyh', ui.lyH + 'px');
}
// canvas view
const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4]; let zoom = 1;
function zoomPct() { const F = Comp.FMT[st.fmt], k = $('frame').clientWidth / F.W; $('zFit').textContent = Math.round(k * 100) + '%'; $('zFit').setAttribute('aria-label', `${Math.round(k * 100)} percent. Fit to the window`); }
function setZoom(z) { const S = document.querySelector('.stage'), cx = (S.scrollLeft + S.clientWidth / 2) / S.scrollWidth, cy = (S.scrollTop + S.clientHeight / 2) / S.scrollHeight; zoom = Math.min(4, Math.max(0.5, z)); $('frame').style.setProperty('--z', zoom); S.classList.toggle('zoomed', zoom > 1); S.scrollLeft = cx * S.scrollWidth - S.clientWidth / 2; S.scrollTop = cy * S.scrollHeight - S.clientHeight / 2; $('zOut').disabled = zoom <= 0.5; $('zIn').disabled = zoom >= 4; zoomPct(); dirty = true; }
const zoomStep = d => { const i = ZOOMS.reduce((b, v, k) => (Math.abs(v - zoom) < Math.abs(ZOOMS[b] - zoom) ? k : b), 0); setZoom(ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, i + d))]); };
$('zIn').addEventListener('click', () => zoomStep(1)); $('zOut').addEventListener('click', () => zoomStep(-1)); $('zFit').addEventListener('click', () => setZoom(1));
document.querySelector('.stage').addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY * 0.004)); }, { passive: false });
new ResizeObserver(() => { zoomPct(); dirty = true; }).observe($('frame'));
// only the video, as big as it goes
function theatre(on) {
  if (on === document.body.classList.contains('theatre')) return; document.body.classList.toggle('theatre', on); if (on) { pick(null); setZoom(1); setPlaying(true); $('vExit').focus({ preventScroll: true }); } else $('vFull').focus({ preventScroll: true });
  try { if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) { /* not allowed here: the page itself still fills the window */ } dirty = true;
}
document.querySelector('.stage').addEventListener('click', e => { if (document.body.classList.contains('theatre') && !e.target.closest('.frame')) theatre(false); }); $('vFull').addEventListener('click', () => theatre(true)); $('vExit').addEventListener('click', () => theatre(false)); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) theatre(false); });
// timeline height
const tlMax = () => Math.max(160, innerHeight * 0.62), tlNow = () => $('tlp').offsetHeight;
function setTl(h, keep) { if (h) { h = Math.round(Math.min(tlMax(), Math.max(112, h))); $('tlp').style.setProperty('--th', h + 'px'); } else $('tlp').style.removeProperty('--th'); if (keep) { ui.tl = h || 0; uiSave(); } $('tlSize').setAttribute('aria-valuenow', String(tlNow())); dirty = true; }
$('tlSize').addEventListener('pointerdown', e => { e.preventDefault(); const y = e.clientY, h = tlNow(), el = $('tlSize'); el.setPointerCapture(e.pointerId); el.classList.add('on'); const mv = q => setTl(h + y - q.clientY), up = () => { el.removeEventListener('pointermove', mv); el.classList.remove('on'); setTl(tlNow(), true); }; el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up, { once: true }); el.addEventListener('pointercancel', up, { once: true }); });
$('tlSize').addEventListener('dblclick', () => setTl(0, true)); $('tlSize').addEventListener('keydown', e => { const d = { ArrowUp: 24, ArrowDown: -24 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); setTl(tlNow() + d, true); } });
if (ui.tl) setTl(ui.tl);
// the project's own name goes on every video it makes
$('pjName').addEventListener('input', e => { st.name = e.target.value; save(); }); $('pjName').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'Escape') { e.stopPropagation(); e.target.blur(); } });
tabs.forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab, true)));
$('sheetClose').addEventListener('click', closeSheet);
document.querySelector('.morelist').addEventListener('click', e => { const q = e.target.closest('[data-go]'), k = q && q.dataset.go; if (!k) return; if (k === 'theme') $('bTheme').click(); else if (k === 'prefs') Prefs.show(); else if (k === 'redo') redo(); else if (k === 'grid') { paintGrid(); UI.pop($('gridPop'), q); } else if (k === 'size') openSizes(q); else showTab(k); });
$('szBtn').addEventListener('click', e => openSizes(e.currentTarget));
$('sizePop').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { setFmt(b.dataset.f); paintSizes(); } else if (e.target.closest('#szSwap')) { const w = $('szW').value; $('szW').value = $('szH').value; $('szH').value = w; } });
$('szForm').addEventListener('submit', e => { e.preventDefault(); const w = even(+$('szW').value), h = even(+$('szH').value), say = m => { $('szNote').textContent = m; }; if (!(w >= 64 && h >= 64 && w <= 4096 && h <= 4096)) return say('Use a width and height from 64 to 4096 pixels.'); if (w / h > 5 || h / w > 5) return say('That is too thin. One side can be up to five times the other.'); const same = Object.keys(Comp.SIZES).find(k => { const q = Comp.out(k); return q[0] === w && q[1] === h; }); setFmt(same || `c${w}x${h}`); paintSizes(); });
// sections that open and close
{ const slug = (c, h) => c.id || (c.closest('.pane') || c).id + ':' + h.textContent.trim().toLowerCase().replace(/[^a-z]+/g, '-'); ui.fold = ui.fold || {};
  document.querySelectorAll('.pane .card').forEach(c => { const h = c.querySelector(':scope>h3,:scope>.hd>h3'); if (h) UI.fold(c, slug(c, h), k => ui.fold[k], (k, v) => { if (v === undefined) delete ui.fold[k]; else ui.fold[k] = v; uiSave(); }, (q, on) => { paintRanges(true); Tiles.wake(); if (on && q.querySelector('#graph') && grW) grW.draw(); foldBtns(); }); }); }
function foldBtns() { document.querySelectorAll('[data-foldall]').forEach(b => { const R = b.closest('.panel,.props'), some = UI.sections(R) > 1; if (b.hidden === some) b.hidden = !some; const on = UI.allOpen(R), n = on ? 'Close all sections' : 'Open all sections'; if (b.title !== n) { b.title = n; b.setAttribute('aria-label', n); b.classList.toggle('shut', !on); } }); }
document.addEventListener('click', e => { const b = e.target.closest('[data-foldall]'); if (!b) return; const R = b.closest('.panel,.props'); UI.foldAll(R, !UI.allOpen(R)); foldBtns(); });
setInterval(() => { if (!document.hidden && !busy) { UI.hints(); foldBtns(); } }, 400);
document.addEventListener('click', e => { const d = document.querySelector('.help[open]'); if (d && !d.contains(e.target)) d.open = false; });
$('bGoExport').addEventListener('click', () => (inExport() ? goBack() : showTab('export'))); $('phBack').addEventListener('click', () => goBack());
{ // in Export, touching the design itself goes back to it
  let before = null; document.addEventListener('pointerdown', () => { before = sel; }, true);
  document.addEventListener('click', e => { if (!inExport() || busy || UI.open || !$('done').hidden || Home.on) return; const T = e.target; if (T.closest('#panel,#rail,.bar,.toast,.glass,.busy')) return; if (T.closest('.stage') || (sel && sel !== before)) goBack(); });
  // the back button on a mouse, and Alt with the left arrow
  document.addEventListener('mouseup', e => { if (e.button === 3 && backOnce()) e.preventDefault(); }, true); document.addEventListener('keydown', e => { if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.key === 'ArrowLeft' && backOnce()) { e.preventDefault(); e.stopPropagation(); } }, true);
  // on a phone the panel can be pulled down by its top
  const P = $('panel'); let y0 = 0, at = 0, d = 0, id = null; const top = e => mobile() && sheetUp() && e.target.closest('.grab,.ph') && !e.target.closest('button');
  P.addEventListener('pointerdown', e => { if (!top(e)) return; id = e.pointerId; y0 = e.clientY; at = performance.now(); d = 0; P.setPointerCapture(id); P.style.transition = 'none'; }); P.addEventListener('pointermove', e => { if (e.pointerId !== id) return; d = Math.max(0, e.clientY - y0); P.style.transform = `translateY(${d}px)`; });
  const up = e => { if (e.pointerId !== id) return; id = null; P.style.transition = P.style.transform = ''; if (e.type === 'pointerup' && (d > 80 || (d > 24 && d / (performance.now() - at) > 0.5))) closeSheet(); }; P.addEventListener('pointerup', up); P.addEventListener('pointercancel', up);
}

// files
const dropPics = L => (wing === 'psd' ? imageFiles([...L].filter(f => /^image\//.test(f.type))) : addFiles(L));
$('fFiles').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
for (const z of [$('dropzone'), $('frame')]) {
  z.addEventListener('dragover', e => { if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); $('dropzone').classList.add('on'); } });
  z.addEventListener('dragleave', () => $('dropzone').classList.remove('on'));
  z.addEventListener('drop', e => {
    if (!e.dataTransfer?.files?.length) return; e.preventDefault(); $('dropzone').classList.remove('on'); document.body.classList.remove('dragging');
    const psdF = z.id === 'frame' && [...e.dataTransfer.files].find(wing === 'psd' ? opensHere : isDesign);
    if (psdF) smartOpen(psdF); else dropPics(e.dataTransfer.files);
  });
}
$('flist').addEventListener('click', e => { // pick a flyer: the playhead goes to it, and its buttons appear
  const li = e.target.closest('li'); if (!li) return; const i = +li.dataset.i; flSel = flSel === i ? -1 : i; renderList(); $('flist').querySelector(`[data-i="${i}"] .fth`).focus({ preventScroll: true });
  if (flSel >= 0 && st.ring.on) { const c = clips().find(q => q.n === i + 1); if (c) { t = c.open; dirty = true; } }
});
const flDo = a => { if (flSel < 0) return; if (a === 'up') move(flSel, flSel - 1); else if (a === 'down') move(flSel, flSel + 1); else { flyers.splice(flSel, 1); rebuild(); renderList(); save(); } const b = $('flist').querySelector('[aria-pressed=true]'); if (a !== 'del' && b) b.focus({ preventScroll: true }); };
$('fops').addEventListener('click', e => { const q = e.target.closest('[data-a]'); if (q) flDo(q.dataset.a); });
$('flist').addEventListener('keydown', e => { const li = e.target.closest('li'); if (!li) return; const a = { ArrowLeft: 'up', ArrowRight: 'down', Delete: 'del', Backspace: 'del' }[e.key]; if (!a) return; e.preventDefault(); e.stopPropagation(); flSel = +li.dataset.i; flDo(a); });
let dragI = -1;
$('flist').addEventListener('dragstart', e => { const li = e.target.closest('li'); if (!li) return; dragI = +li.dataset.i; li.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(dragI)); });
$('flist').addEventListener('dragend', e => { e.target.closest('li')?.classList.remove('drag'); dragI = -1; });
$('flist').addEventListener('dragover', e => { if (dragI >= 0) e.preventDefault(); });
$('flist').addEventListener('drop', e => { if (dragI < 0) return; e.preventDefault(); const li = e.target.closest('li'); if (li) move(dragI, +li.dataset.i); dragI = -1; });
$('bDemo').addEventListener('click', () => loadDemo(false));
$('bClear').addEventListener('click', () => { clearFlyers(); flSel = -1; flash(''); rebuild(); renderList(); save(); });
$('logoFile').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { try { await setLogo(f); st.logo.on = true; syncUI(); save(); } catch (er) { flashX('That logo file could not be read.', true); } } });
$('avatarFile').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { try { as.avatar = await createImageBitmap(f); dirty = true; save(); autoSoon(); } catch (er) {} } });
$('backFile').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { try { as.backImg = await createImageBitmap(f); buildBack(); backRows(); save(); autoSoon(); } catch (er) {} } });
$('fontFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const name = f.name.replace(/\.[^.]+$/, '').replace(/[^\w -]/g, '').slice(0, 40) || 'My font';
    const buf = await f.arrayBuffer(), face = new FontFace(name, buf.slice(0)); fontData[name] = new Blob([buf]);
    await face.load(); document.fonts.add(face);
    if (!customFonts.includes(name)) customFonts.push(name);
    fontOptions(); st.head.font = name; $('font').value = name; dirty = true; save();
  } catch (er) { flashX('That font file could not be loaded.', true); }
});

/* ---------- presentation styles ---------- */
/* favourites: the ones a person loves come first, on this device */
const FAV_KEY = 'inxpire-favourites'; let favs = { styles: [], motions: [] };
try { const v = JSON.parse(localStorage.getItem(FAV_KEY) || 'null'); if (v) favs = { styles: (v.styles || []).filter(k => Styles.LIST[k] || Packs.isKey(k)), motions: (v.motions || []).filter(k => Smart.STYLE[k] || Packs.isKey(k)) }; } catch (e) { /* storage may be off */ }
const isFav = (g, k) => favs[g].includes(k);
function setFav(g, k) { favs[g] = isFav(g, k) ? favs[g].filter(v => v !== k) : [...favs[g], k]; try { localStorage.setItem(FAV_KEY, JSON.stringify(favs)); } catch (e) { /* storage may be off */ } }
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3 4.6 13a4.9 4.9 0 0 1 0-7 4.8 4.8 0 0 1 6.9 0l.5.6.5-.6a4.8 4.8 0 0 1 6.9 0 4.9 4.9 0 0 1 0 7z"/></svg>';

/* moving previews: one picture holds every still, and a style's own film loads when it is needed */
const PV = window.PREVIEWS || { still: [], n: {} }, calmUI = matchMedia('(prefers-reduced-motion: reduce)');
const pvTile = k => { const p = Packs.of(k); if (p) return `<i class="pv" data-p="${k}" style="background-image:url(${p.still || ''});background-size:100% 100%;background-position:0 0"></i>`; const i = PV.still.indexOf(k); return `<i class="pv" data-p="${k}"${i < 0 ? '' : ` style="background-position:${(i % PV.cols) / (PV.cols - 1) * 100}% ${Math.floor(i / PV.cols) / (PV.rows - 1) * 100}%"`}></i>`; };
function pvPlay(el) {
  const k = el.dataset.p, pk = Packs.of(k), m = pk ? pk.film && [pk.film.n, pk.film.secs] : PV.n[k]; if (!m || calmUI.matches || Prefs.still || el.firstChild) return; const src = pk ? pk.film.data : `previews/${k}.webp`, im = new Image(), r = document.createElement('i'); el.append(r); im.src = src;
  im.decode().then(() => { if (!r.isConnected) return; r.style.cssText = `background-image:url(${src});background-size:${m[0] * 100}% 100%;animation:film ${m[1]}s steps(${m[0]},jump-none) infinite`; }).catch(() => r.remove());
}
const pvStop = el => el.replaceChildren();
const pvSync = root => root.querySelectorAll('.pv').forEach(el => (el.closest('[aria-pressed=true]') ? pvPlay(el) : pvStop(el)));
for (const [on, off] of [['pointerover', 'pointerout'], ['focusin', 'focusout']]) {
  document.addEventListener(on, e => { if (on === 'pointerover' && e.pointerType !== 'mouse') return; const b = e.target.closest && e.target.closest('.sty'), p = b && b.querySelector('.pv'); if (p) { pvPlay(p); if (b.dataset.style) styNote(b.dataset.style); else feelNote(b.dataset.feel); } });
  document.addEventListener(off, e => { const b = e.target.closest && e.target.closest('.sty'); if (!b || (e.relatedTarget && b.contains(e.relatedTarget))) return; const p = b.querySelector('.pv'); if (p && b.getAttribute('aria-pressed') !== 'true') pvStop(p); if (b.dataset.style) styNote(); else feelNote(); });
}
const heartOf = (g, k, name) => { const on = isFav(g, k); return `<button type="button" class="hrt" data-fav="${k}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${name} ${on ? 'from' : 'to'} favourites" title="${on ? 'Remove from favourites' : 'Add to favourites'}">${HEART}</button>`; };

let styView = 'all', styOpen = false, styFind = ''; const STY_SHOWN = 12;
const styNote = k => { const S = Styles.LIST[k || st.style], n = $('styNote'); if (n && S) n.innerHTML = `<b>${S.label}</b> ${S.desc}`; };
const styMatch = () => { const q = styFind.trim().toLowerCase(); return k => { const S = Styles.LIST[k]; return !q || (S.label + ' ' + S.desc).toLowerCase().includes(q); }; };
const EASY_STY = ['ring', 'fan', 'coverflow', 'slider', 'cube', 'stack', 'wall', 'spiral', 'gallery'], EASY_FEEL = ['launch', 'film', 'word', 'bounce', 'luxe', 'flip', 'lights', 'clean'];
function renderStyles() {
  const EV = isEasy(); if (EV) { styView = 'all'; styFind = ''; }
  if (!$('styList')) { $('styles').innerHTML = '<div class="find"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="text" id="styQ" placeholder="Search styles" aria-label="Search presentation styles" autocomplete="off"></div><div class="stfilter wrap" id="styF" role="group" aria-label="Show"></div><p class="note two" id="styNote" aria-live="off"></p><button class="btn sm wide" type="button" id="pkGo" hidden>Change its colours and settings</button><div id="styList"></div>'; $('styQ').addEventListener('input', e => { styFind = e.target.value; renderStyles(); }); }
  const all = Object.keys(Styles.LIST), fav = favs.styles.filter(k => Styles.LIST[k]), own = all.filter(Packs.isKey), fresh = all.filter(k => Styles.LIST[k].isNew), rest = all.filter(k => !fav.includes(k) && !own.includes(k)), ordered = [...own.filter(k => !fav.includes(k)), ...rest.filter(k => fresh.includes(k)), ...rest.filter(k => !fresh.includes(k))], hit = styMatch();
  const card = k => { const S = Styles.LIST[k]; return `<div class="stw"><button type="button" class="sty" data-style="${k}">${pvTile(k)}<b>${S.label}</b></button>${heartOf('styles', k, S.label)}</div>`; };
  const grid = L => `<div class="stylegrid">${L.filter(k => Styles.LIST[k]).map(card).join('')}</div>`; let h = '';
  $('styF').innerHTML = [['all', `All ${all.length}`], ...Styles.CATS, ['new', 'New'], ['fav', 'Favourites'], ...(own.length ? [['own', 'My presets']] : [])].map(([k, n]) => `<button type="button" data-view="${k}" aria-pressed="${styView === k}">${n}</button>`).join('');
  if (styFind.trim()) { const L = all.filter(hit); h = L.length ? grid(L) : `<p class="note stnone">No style matches “${styFind.trim().replace(/[<>&]/g, '')}”. Try a word like ring, card or zoom.</p>`; }
  else if (styView === 'fav') h = fav.length ? grid(fav) : '<p class="note stnone">Tap the heart on any style and it stays here, and at the top of the list.</p>';
  else if (styView === 'own') h = own.length ? grid(own) : '<p class="note stnone">No presets yet.</p>';
  else if (styView === 'new') h = grid(fresh);
  else if (styView !== 'all') h = grid(all.filter(k => Styles.LIST[k].cat === styView).sort((a, b) => fav.includes(b) - fav.includes(a)));
  else {
    if (fav.length && !EV) h += `<h4 class="stlab">Your favourites</h4>${grid(fav)}<h4 class="stlab">All styles</h4>`;
    let L = ordered; if (!styOpen) { L = ordered.slice(0, STY_SHOWN); if (!fav.includes(st.style) && !L.includes(st.style)) L = [st.style, ...L.slice(0, STY_SHOWN - 1)]; if (EV) { const E_ = [...own, ...EASY_STY]; L = E_.includes(st.style) ? E_ : [st.style, ...E_.slice(0, -1)]; } }
    h += grid(L); if (ordered.length > STY_SHOWN) h += `<button type="button" class="btn sm stmore" data-more aria-expanded="${styOpen}">${styOpen ? 'Show fewer' : `Show all ${ordered.length} styles`}</button>`;
  }
  $('styList').innerHTML = h; paintStyles();
}
function paintStyles() { document.querySelectorAll('#styles .sty').forEach(b => { const on = b.dataset.style === st.style; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); pvSync($('styles')); styNote(); }
$('styles').addEventListener('click', e => {
  const q = e.target.closest('button'); if (!q) return;
  if (q.dataset.fav) { const k = q.dataset.fav; setFav('styles', k); renderStyles(); const b = $('styles').querySelector(`[data-fav="${k}"]`); if (b) b.focus({ preventScroll: true }); return; }
  if (q.dataset.view) { styView = q.dataset.view; renderStyles(); showChip($('styles').querySelector(`[data-view="${styView}"]`)); return; }
  if ('more' in q.dataset) { styOpen = !styOpen; renderStyles(); $('styles').querySelector('[data-more]').focus({ preventScroll: true }); return; }
  if (q.id === 'pkGo') { UI.reveal($('packSet')); $('packSet').scrollIntoView({ block: 'start', behavior: calmUI.matches ? 'auto' : 'smooth' }); return; }
  if (!q.dataset.style || q.dataset.style === st.style) return;
  packSolo(false); st.style = q.dataset.style; { const p = Packs.of(st.style), v = p && Packs.vals(p.id); if (v && v.solo) packSolo(true); } paintStyles(); paintPack(); syncUI(); renderLayers(); rebuild(); t = 0; setPlaying(true); dirty = true; save();
});

/* ---- presets that were added later: each one brings its own settings, shown under the styles ---- */
Packs.use({ st: () => st, clean: c => processLogo(c).col, pic: (v, brand) => (typeof v === 'string' && v.startsWith('pic:') ? as.assets[v.slice(4)] : null) || (brand ? as.logo : null), forget: () => { if (R) Packs.forget(R); } });
const pkFmt = { pct: v => Math.round(v * 100) + '%', deg: v => Math.round(v) + '°' }, pkSet = (id, v) => { st.pre[id] = { ...(st.pre[id] || {}), ...v }; };
let pkOn = '', pkOpen = null; const pkNow = () => Packs.of(wing === 'psd' ? $('smFeel').value : st.style), pkBox = () => $(wing === 'psd' ? 'packSet2' : 'packSet'), pkBoxes = [$('packSet'), $('packSet2')];
function packHTML(p) {
  const X = s => String(s).replace(/[<>&"]/g, c => `&#${c.charCodeAt(0)};`), chips = (at, L) => `<div class="${L.length < 4 ? 'seg' : 'stfilter wrap'}" role="group" ${at}>${L.join('')}</div>`; let h = `<div class="hd"><h3>${X(p.name)}</h3><button class="lk" type="button" data-pk="reset">Reset</button><button class="lk" type="button" data-pk="drop">Remove</button></div>`, open = false;
  p.controls.forEach((c, i) => {
    if (c.h) { h += `${open ? '</div></details>' : ''}<details class="pkg" data-g="${X(c.h)}"${(pkOpen ? pkOpen.has(c.h) : i < 24) ? ' open' : ''}><summary>${X(c.h)}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><div class="pkb">`; open = true; return; }
    const id = 'pk_' + (c.k || i);
    if (c.t === 'color') h += `<div class="row"><label for="${id}">${X(c.label)}</label><input type="color" id="${id}" data-k="${c.k}"></div>`;
    else if (c.t === 'range') h += `<div class="row"><label for="${id}">${X(c.label)}</label><div class="rng"><input type="range" id="${id}" data-k="${c.k}" min="${c.min}" max="${c.max}" step="${c.step}"><span class="val" data-v="${c.k}"></span></div></div>`;
    else if (c.t === 'pick') { const b = c.opts.map(([v, n]) => `<button type="button" data-k="${c.k}" data-o="${X(v)}">${X(n)}</button>`), at = `aria-label="${X(c.label)}"`; h += c.opts.length < 4 ? `<div class="row sg"><span>${X(c.label)}</span>${chips(at, b)}</div>` : `<div class="pkw"><span>${X(c.label)}</span>${chips(at, b)}</div>`; }
    else if (c.t === 'sets') h += c.look === 'dots' ? `<div class="pals" role="group" aria-label="${X(c.label)}">${c.sets.map((s, n) => `<button type="button" data-s="${i}:${n}" aria-label="${X(s.n)}" title="${X(s.n)}" style="background:linear-gradient(135deg,${s.b} 0 50%,${s.a} 50% 100%)"></button>`).join('')}</div>` : chips(`aria-label="${X(c.label)}"`, c.sets.map((s, n) => `<button type="button" data-s="${i}:${n}">${X(s.n)}</button>`));
    else if (c.t === 'image') h += `<div class="row"><span>${X(c.label)}</span><div class="pkl"><canvas width="112" height="64" data-l="${c.k}" aria-hidden="true"></canvas><button class="btn sm" type="button" data-up="${c.k}">Choose my logo</button><button class="lk" type="button" data-un="${c.k}">Remove</button></div></div>`;
    else if (c.t === 'switch') h += `<div class="row check"><label for="${id}">${X(c.label)}</label><span class="sw"><input type="checkbox" id="${id}" data-k="${c.k}"><i></i></span></div>`;
    else if (c.t === 'solo') h += `<div class="row check"><label for="${id}" title="Hides the headline, buttons and logo of the page">${X(c.label)}</label><span class="sw"><input type="checkbox" id="${id}" data-solo="1"><i></i></span></div>`;
    else if (c.t === 'back') h += `${chips('aria-label="Background"', [['clear', 'Transparent'], ['solid', 'One colour'], ['pic', 'My picture'], ['more', 'More looks']].map(([v, n]) => `<button type="button" data-bk="${v}">${n}</button>`))}<div class="row" data-bkc><label for="pk_bk">Background colour</label><input type="color" id="pk_bk"></div><p class="note" data-bkn></p>`;
  });
  return h + (open ? '</div></details>' : '');
}
function paintPack() {
  $('frame').classList.toggle('seeth', !!st.clear); const box = pkBox(), p = pkNow(), psd = wing === 'psd', lost = !p && Packs.isKey(st.style) && wing === 'show'; for (const b of pkBoxes) if (b !== box) { b.hidden = true; b.innerHTML = ''; } box.hidden = !((p && p.controls && p.controls.length) || lost); if ($('pkGo')) $('pkGo').hidden = psd || !(p && p.controls); if (box.hidden) { pkOn = ''; return; }
  if (lost) { if (pkOn !== 'lost') box.innerHTML = `<h3>This preset is not here</h3><p class="note">The project was made with a preset that this ${Packs.on ? 'device does not have. Add the preset file and it comes back as it was.' : 'version cannot open. Open it on the website or in the app.'}</p>`; pkOn = 'lost'; return; }
  if (pkOn !== p.id || !box.firstChild) { box.innerHTML = packHTML(p); pkOn = p.id; } const v = Packs.vals(p.id), q = s => [...box.querySelectorAll(s)];
  for (const e of q('input[data-k]')) { const x = v[e.dataset.k]; if (e.type === 'checkbox') e.checked = !!x; else e.value = String(x); } for (const e of q('.val[data-v]')) { const c = p.controls.find(k => k.k === e.dataset.v); e.textContent = (pkFmt[c.f] || String)(+v[c.k]); }
  const mark = (e, on) => { e.setAttribute('aria-pressed', String(!!on)); e.classList.toggle('on', !!on); }; for (const e of q('button[data-o]')) mark(e, String(v[e.dataset.k]) === e.dataset.o);
  for (const e of q('button[data-s]')) { const [i, n] = e.dataset.s.split(':'), s = p.controls[i].sets[n].v; mark(e, Object.keys(s).every(k => String(v[k]) === String(s[k]))); }
  for (const e of q('canvas[data-l]')) { const c = p.controls.find(k => k.k === e.dataset.l), src = Packs.app.pic(v[c.k], c.brand), x = e.getContext('2d'), mine = src && src !== as.logo; x.clearRect(0, 0, 112, 64); e.hidden = !src; if (src) { const g = processLogo(src).col, how = c.tint ? v[c.tint] : 'own', i = Packs.tinted(src, how === 'off' ? 'own' : how), z = Math.min(96 / g.width, 48 / g.height); x.fillStyle = v.c1 || '#444444'; x.fillRect(0, 0, 112, 64); x.drawImage(i, 56 - g.width * z / 2, 32 - g.height * z / 2, g.width * z, g.height * z); } box.querySelector(`[data-un="${c.k}"]`).hidden = !mine; box.querySelector(`[data-up="${c.k}"]`).textContent = mine ? 'Change' : 'Choose my logo'; }
  { const b = st.bgx, k = st.clear ? 'clear' : b && b.type === 'image' && as.bgImg ? 'pic' : b && b.type === 'solid' ? 'solid' : 'more'; for (const e of q('button[data-bk]')) mark(e, e.dataset.bk === k); const c = box.querySelector('[data-bkc]'); if (c) { c.hidden = k !== 'solid'; if (k === 'solid') $('pk_bk').value = b.colors[0]; box.querySelector('[data-bkn]').textContent = k === 'clear' ? 'Download it as PNG frames or a GIF and it stays see-through. An MP4 cannot be see-through.' : ''; } }
  for (const e of q('input[data-solo]')) e.checked = !!((st.pre[p.id] || {})._was); paintRanges(true);
}
// only the preset on the page: the headline, buttons and logo step aside, and come back as they were
function packSolo(on) {
  const p = Packs.of(st.style); if (!p) return; const m = st.pre[p.id] || {}, F = Comp.FMT[st.fmt], W_ = m._was, L = ['head', 'pill', 'logo', 'handle', 'arcs', 'snow'];
  if (on === null) { if (W_) { pkSet(p.id, { _was: { ...W_, x: st.ring.x, y: st.ring.y } }); st.ring.x = F.W / 2; st.ring.y = F.H / 2; } return; } // the format changed
  if (on && !W_) { const w = { x: st.ring.x, y: st.ring.y }; for (const k of L) { w[k] = st[k].on; st[k].on = false; } pkSet(p.id, { _was: w }); st.ring.x = F.W / 2; st.ring.y = F.H / 2; }
  else if (!on && W_) { for (const k of L) if (W_[k]) st[k].on = true; st.ring.x = W_.x; st.ring.y = W_.y; const n = { ...m }; delete n._was; st.pre[p.id] = n; }
}
const pkHear = (k, f, cap) => pkBoxes.forEach(b => b.addEventListener(k, f, cap));
pkHear('input', e => { const p = pkNow(), q = e.target; if (!p) return; if (q.id === 'pk_bk') { st.bgx = { ...BG.TEMPLATES.studio, type: 'solid', colors: [q.value], overlay: 'none', grain: 0, vignette: 0, texture: 'none', tpl: 'none' }; dirty = true; save(); return; } if (!q.dataset.k || q.type === 'checkbox') return; pkSet(p.id, { [q.dataset.k]: q.type === 'range' ? +q.value : q.value }); if (q.type === 'range') { const c = p.controls.find(k => k.k === q.dataset.k); pkBox().querySelector(`.val[data-v="${c.k}"]`).textContent = (pkFmt[c.f] || String)(+q.value); } packSoon(); });
let pkT = 0, pkP = 0; const packSoon = () => { if (wing === 'psd') { clearTimeout(pkP); pkP = setTimeout(() => { if (wing === 'psd' && psdLayers().some(l => l.mo)) smartAnimate(); else save(); }, 180); return; } if (!pkT) pkT = requestAnimationFrame(() => { pkT = 0; const at = t; rebuild(); t = Math.min(at, D - 0.001); dirty = true; }); save(); };
pkHear('change', e => { const p = pkNow(), q = e.target; if (!p) return; if (q.dataset.solo) { pkSet(p.id, { solo: q.checked }); packSolo(q.checked); syncUI(); renderLayers(); layerOptions(); packSoon(); } else if (q.type === 'checkbox' && q.dataset.k) { pkSet(p.id, { [q.dataset.k]: q.checked }); packSoon(); } else if (q.type === 'color') { paintPack(); if (q.id === 'pk_bk') renderBgUI(); } });
pkHear('toggle', e => { if (e.target.matches && e.target.matches('details')) pkOpen = new Set([...pkBox().querySelectorAll('details[open]')].map(d => d.dataset.g)); }, true);
pkHear('click', async e => {
  const p = pkNow(), b = e.target.closest('button'); if (!p || !b) return; const d = b.dataset;
  if (d.o !== undefined) { pkSet(p.id, { [d.k]: d.o }); paintPack(); packSoon(); }
  else if (d.s) { const [i, n] = d.s.split(':'); pkSet(p.id, p.controls[i].sets[n].v); paintPack(); packSoon(); }
  else if (d.un) { pkSet(p.id, { [d.un]: '' }); paintPack(); packSoon(); }
  else if (d.up) { const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.onchange = async () => { const q = f.files[0]; if (!q) return; try { const i = /svg/.test(q.type) ? await pictureOf(q) : await createImageBitmap(q), z = Math.min(1, 1200 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.width * z)); c.height = Math.max(1, Math.round(i.height * z)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); const v = { [d.up]: 'pic:' + newAsset(c) }, t_ = (p.controls.find(k => k.k === d.up) || {}).tint; if (t_ && Packs.vals(p.id)[t_] === 'off') v[t_] = 'white'; pkSet(p.id, v); paintPack(); packSoon(); } catch (er) { UI.toast('That picture could not be read'); } }; f.click(); }
  else if (d.bk === 'clear') { st.clear = true; $('gifClear').checked = true; syncUI(); dirty = true; save(); }
  else if (d.bk === 'solid') { st.clear = false; st.bgx = { ...BG.TEMPLATES.studio, type: 'solid', colors: [st.bgx && st.bgx.type === 'solid' ? st.bgx.colors[0] : '#0e0f0d'], overlay: 'none', grain: 0, vignette: 0, texture: 'none', tpl: 'none' }; syncUI(); renderBgUI(); dirty = true; save(); }
  else if (d.bk === 'pic') { if (as.bgImg && st.bgx && st.bgx.type !== 'image') { st.bgx.type = 'image'; st.clear = false; syncUI(); renderBgUI(); dirty = true; save(); } else if (as.bgImg && st.clear) { st.clear = false; syncUI(); dirty = true; save(); } else $('bgImgFile').click(); }
  else if (d.bk === 'more') { st.clear = false; syncUI(); showTab('bgx'); dirty = true; save(); }
  else if (d.pk === 'reset') { const w = (st.pre[p.id] || {})._was; st.pre[p.id] = w ? { _was: w } : {}; paintPack(); packSoon(); UI.toast('Back to how it came'); }
  else if (d.pk === 'drop') { if (b.dataset.sure) { dropPack(p.id); } else { b.dataset.sure = 1; b.textContent = 'Remove it?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Remove'; } }, 3500); } }
});
// anything touched in Backdrop brings the background back
for (const k of ['click', 'input', 'change']) $('p-bgx').addEventListener(k, e => { if (st.clear && (k !== 'click' || e.target.closest('[data-tpl],[data-none],[data-ov],.pals button'))) { st.clear = false; paintPack(); dirty = true; } }, true);
// takes a preset out of the app. Projects that used it keep their choices
async function dropPack(id) {
  const p = Packs.LIST[id], k = Packs.key(id); if (!p) return; if (st.style === k) { packSolo(false); st.style = 'ring'; } if ($('smFeel').value === k) $('smFeel').value = 'auto';
  await Packs.drop(id).catch(() => {}); const i = mvItems.findIndex(m => m.key === k); if (i >= 0) mvItems.splice(i, 1); pkOn = ''; pkFresh(p.kind); syncUI(); renderLayers(); rebuild(); dirty = true; save(); UI.toast(`${p.name} is removed. Add its file again any time`);
}
// every list that a preset can land in ends with a plus: it opens, takes the file, and shows the ones already added
const PK_AT = [['styles', ['style']], ['feels', ['design']], ['bgTpl', ['backdrop']], ['txLook', ['text']], ['txAnims', ['move']], ['fxGrid', ['move']]];
function pkFresh(kind) { renderStyles(); renderFeels(); if (!kind || kind === 'backdrop') renderBgLooks(); if (!kind || kind === 'text') $('txLook').innerHTML = ''; pkMine(); }
function pkMine() {
  for (const d of document.querySelectorAll('.pkadd')) { const L = Object.values(Packs.LIST).filter(p => d.dataset.kinds.split(' ').includes(p.kind)); d.querySelector('em').textContent = L.length ? `${L.length} added` : ''; const u = d.querySelector('.pkmine'); u.hidden = !L.length; u.replaceChildren(...L.map(p => { const li = document.createElement('li'), i = document.createElement('i'), b = document.createElement('b'), x = document.createElement('button'); if (p.still) i.style.backgroundImage = `url(${p.still})`; b.textContent = p.name; x.type = 'button'; x.className = 'lk'; x.textContent = 'Remove'; x.dataset.drop = p.id; x.setAttribute('aria-label', 'Remove ' + p.name); li.append(i, b, x); return li; })); }
}
const pkTouch = matchMedia('(pointer: coarse)').matches; // phones grey out files they do not know, so there every file can be picked
function pkAdders() {
  if (!Packs.on) return; for (const [id, kinds] of PK_AT) {
    const at = $(id); if (!at) continue; const d = document.createElement('details'); d.className = 'pkadd'; d.dataset.kinds = kinds.join(' ');
    d.innerHTML = `<summary><i>${UI.ic('plus', 16)}</i><span>Add preset</span><em></em></summary><div class="pkab"><label class="pkdrop"><b>Choose preset files</b><span>${pkTouch ? 'One, a few, or the zip they came in' : 'or drop them here. The zip they came in works too'}</span><input type="file"${pkTouch ? '' : ' accept=".inxpreset,.zip"'} multiple aria-label="Choose preset files"></label><ul class="pkmine" hidden></ul></div>`;
    d.querySelector('input').addEventListener('change', async e => { const L = [...e.target.files]; e.target.value = ''; if (!L.length) return; const b = d.querySelector('.pkdrop b'), was = b.textContent; b.textContent = 'Adding…'; try { const { out } = await Packs.pull(L); if (!out.length) UI.toast(L.length > 1 ? 'Those are not preset files' : 'That is not a preset file'); else await addPacks(out); } finally { b.textContent = was; } });
    d.querySelector('.pkmine').addEventListener('click', e => { const b = e.target.closest('[data-drop]'); if (!b) return; if (b.dataset.sure) { dropPack(b.dataset.drop); return; } b.dataset.sure = 1; b.textContent = 'Remove it?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Remove'; } }, 3500); });
    d.addEventListener('toggle', () => { if (d.open) setTimeout(() => d.scrollIntoView({ block: 'nearest', behavior: calmUI.matches ? 'auto' : 'smooth' }), 30); }); at.insertAdjacentElement('afterend', d);
  }
  pkMine();
}
async function addPacks(files) {
  const { good, bad } = await Packs.add(files); if (bad.length) UI.toast(bad.join('. ')); if (!good.length) return; const p = good[0].p, k = Packs.key(p.id), one = good.length === 1; pkOn = '';
  for (const g of good) if (g.p.kind === 'move' && typeof mvItems !== 'undefined' && !mvItems.some(m => m.key === Packs.key(g.p.id))) mvItems.unshift({ key: Packs.key(g.p.id), label: g.p.name, cat: Moves.LIST[Packs.key(g.p.id)].cat || 'picks' });
  pkFresh(); paintPack(); rebuild(); dirty = true;
  if (one && p.kind === 'design' && !Home.on && wing === 'psd' && !busy) { const v = $('smFeel'); if (v.value !== k) { v.value = k; v.dispatchEvent(new Event('change')); } else if (psdLayers().some(l => l.mo)) smartAnimate(); if (psdLayers().length && !psdLayers().some(l => l.mo)) $('smGo').click(); if (!bad.length) UI.toast(`${p.name} ${good[0].again ? 'is updated' : 'is added'}`); return; }
  const name = one ? `${p.name} ${good[0].again ? 'is updated' : 'is added'}` : `${good.length} presets are added`; if (one && p.kind === 'style' && !Home.on && wing === 'show' && !busy) { if (st.style !== k) findStyle(k); if (!bad.length) UI.toast(name); } else if (!bad.length) UI.toast(`${name}. Find ${one ? 'it' : 'them'} in ${[...new Set(good.map(g => Packs.WHERE[g.p.kind] || 'the app'))].join(', and in ')}`);
}
if (Packs.on) document.addEventListener('drop', async e => { const all = [...((e.dataTransfer || {}).files || [])], here = !!(e.target.closest && e.target.closest('.pkdrop')), L0 = here ? all : all.filter(Packs.isPack); if (!L0.length) return; e.preventDefault(); e.stopPropagation(); document.body.classList.remove('dragging'); $('dropzone').classList.remove('on'); const L = here ? (await Packs.pull(L0)).out : L0; if (L.length) addPacks(L); else UI.toast('That is not a preset file'); }, true);

/* the PSD motion styles, favourites on top. The hidden select holds the choice. */
let feelOpen = false, feelView = 'all'; const FEEL_SHOWN = 8;
const KINDS = { party: 'Party and club', church: 'Church', brand: 'Branding and identity', gadget: 'Gadgets and tech', fashion: 'Fashion and beauty', food: 'Food and drinks', business: 'Business and finance', info: 'Courses and tips', property: 'Property and interiors', travel: 'Travel', sport: 'Sport and gym', wedding: 'Wedding', birthday: 'Birthday', festive: 'Festive and new month', kids: 'Kids and school', luxe: 'Luxury and perfume', sale: 'Sale and promo', reveal: 'Product launch', event: 'Events' };
$('smKind').innerHTML = '<option value="">Read it for me</option>' + Object.entries(KINDS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
let feelAuto = ''; // what Auto settled on for the open design
const feelNote = k => { k = k || $('smFeel').value; const S = Smart.STYLE[k], n = $('smFeelNote'); n.innerHTML = S ? `<b>${S.label}</b> ${S.desc}` : `<b>Auto</b> Reads the words on your flyer and picks a style to suit${favs.motions.length ? ', your favourites first' : ''}. Shuffle tries the next one.`; };
function renderFeels() {
  const v = $('smFeel').value || 'auto', all = Object.keys(Smart.STYLE), fav = favs.motions.filter(k => Smart.STYLE[k]), rest = all.filter(k => !fav.includes(k)), first = [...rest.filter(Packs.isKey), ...rest.filter(k => PV_NEW.includes(k))], L0 = [...fav, ...first, ...rest.filter(k => !first.includes(k))];
  const opt = k => `<option value="${k}">${Smart.STYLE[k].label}</option>`, G = {}; rest.forEach(k => { (G[Smart.STYLE[k].group] = G[Smart.STYLE[k].group] || []).push(k); });
  $('smFeel').innerHTML = '<option value="auto">Auto (suits the flyer)</option>' + (fav.length ? `<optgroup label="Your favourites">${fav.map(opt).join('')}</optgroup>` : '') + Object.entries(G).map(([g, L]) => `<optgroup label="${g}">${L.map(opt).join('')}</optgroup>`).join(''); $('smFeel').value = v;
  const kind = $('smKind').value, view = !kind && feelView === 'kind' ? 'all' : feelView; $('feelF').innerHTML = [...(kind ? [['kind', KINDS[kind]]] : []), ['all', `All ${all.length}`], ['fav', 'Favourites']].map(([k, n]) => `<button type="button" data-view="${k}" aria-pressed="${view === k}">${n}</button>`).join('');
  const only = isEasy() ? null : view === 'fav' ? fav : view === 'kind' ? Smart.POOL[kind] : null, near = feelAuto && Object.values(Smart.POOL).find(P => P[0] === feelAuto || P.slice(0, 4).includes(feelAuto));
  let L = only || L0; if (!only && !feelOpen) { L = L0.slice(0, Math.max(FEEL_SHOWN, fav.length)); if (isEasy()) L = [...new Set([...(v === 'auto' ? [] : [v]), ...all.filter(Packs.isKey), ...(near ? near.slice(0, 4) : []), ...EASY_FEEL])].slice(0, 8); else if (v !== 'auto' && !L.includes(v)) L = [v, ...L.slice(0, -1)]; }
  const card = k => `<div class="stw"><button type="button" class="sty" data-feel="${k}">${pvTile('m-' + k)}<b>${Smart.STYLE[k].label}</b></button>${heartOf('motions', k, Smart.STYLE[k].label)}</div>`;
  $('feels').innerHTML = `<div class="stylegrid three">${view === 'fav' ? '' : `<div class="stw"><button type="button" class="sty" data-feel="auto"><i class="pv auto">${IC('M12 3l2 6.2L20 11l-6 1.8L12 19l-2-6.2L4 11l6-1.8z', 24)}</i><b>Auto</b></button></div>`}${L.map(card).join('')}</div>${only ? (L.length ? '' : '<p class="note stnone">Tap the heart on any motion style and it stays here.</p>') : `<button type="button" class="btn sm stmore" data-more aria-expanded="${feelOpen}">${feelOpen ? 'Show fewer' : `Show all ${all.length} styles`}</button>`}`;
  paintFeel();
}
const PV_NEW = Object.keys(Scene.STYLE);
$('smKind').addEventListener('change', e => { st.kind = e.target.value; feelView = st.kind ? 'kind' : 'all'; smSeed = 0; $('smFeel').value = 'auto'; renderFeels(); if (psdLayers().some(l => l.mo)) smartAnimate(); save(); });
$('feelF').addEventListener('click', e => { const q = e.target.closest('[data-view]'); if (!q) return; feelView = q.dataset.view; renderFeels(); $('feelF').querySelector(`[data-view="${feelView}"]`).focus({ preventScroll: true }); });
function paintFeel() { const v = $('smFeel').value; $('camSet').hidden = !(Smart.STYLE[v === 'auto' ? feelAuto : v] || {}).scene; $('feels').querySelectorAll('.sty').forEach(b => { const on = b.dataset.feel === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); $('feels').querySelectorAll('.pv:not(.auto)').forEach(el => (el.closest('[aria-pressed=true]') ? pvPlay(el) : pvStop(el))); feelNote(); paintPack(); }
$('feels').addEventListener('click', e => {
  const q = e.target.closest('button'); if (!q) return;
  if (q.dataset.fav) { const k = q.dataset.fav; setFav('motions', k); renderFeels(); const b = $('feels').querySelector(`[data-fav="${k}"]`); if (b) b.focus({ preventScroll: true }); return; }
  if ('more' in q.dataset) { feelOpen = !feelOpen; renderFeels(); $('feels').querySelector('[data-more]').focus({ preventScroll: true }); return; }
  if (q.dataset.feel && q.dataset.feel !== $('smFeel').value) { $('smFeel').value = q.dataset.feel; $('smFeel').dispatchEvent(new Event('change')); }
});
renderFeels();

/* ---------- layers: text, image, shape, PSD ---------- */
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const layerById = id => (st.layers || []).find(l => l.id === id) || null;
const XF1 = () => ({ s: 1, r: 0, o: 1 });
function addLayer(l, where) {
  st.layers.push(l);
  if (where === 'back') st.order.unshift(l.id); else st.order.push(l.id);
  sel = curL = l.id; selKey = -1;
  renderLayers(); layerOptions(); dirty = true; save();
  return l;
}
function deleteLayer(id) {
  if (Anim.built(id)) {
    st.removed = [...new Set([...(st.removed || []), id])]; st[id].on = false; st.order = st.order.filter(x => x !== id); delete st.anim[id];
    if (sel === id) sel = null; if (curL === id) curL = Anim.ids(st)[0] || 'head'; selKey = -1;
    syncUI(); renderLayers(); layerOptions(); dirty = true; save(); return;
  }
  if (st.merges) st.merges = st.merges.filter(m => m.id !== id); st.layers = st.layers.filter(l => l.id !== id); st.order = st.order.filter(x => x !== id); delete st.anim[id];
  if (sel === id) sel = null; if (curL === id) curL = 'head'; selKey = -1;
  renderLayers(); layerOptions(); dirty = true; save();
}
function duplicateLayer(id) {
  const l = layerById(id); if (!l) return;
  const c = JSON.parse(JSON.stringify(l)); c.id = uid('L'); c.name = l.name + ' copy'; c.x += 30; c.y += 30;
  st.layers.push(c); st.order.splice(st.order.indexOf(id) + 1, 0, c.id);
  if (st.anim[id]) st.anim[c.id] = JSON.parse(JSON.stringify(st.anim[id])).map(k => ({ ...k, x: k.x + 30, y: k.y + 30 }));
  sel = curL = c.id; renderLayers(); layerOptions(); dirty = true; save();
}
function inkFor() { const c = hexRGB(st.bgx ? st.bgx.colors[Math.min(1, st.bgx.colors.length - 1)] : (st.bg.mid || '#ffffff')); return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 > 0.5 ? '#111111' : '#f5f5f5'; }
function textLayer(o = {}) {
  const F = Comp.FMT[st.fmt], ink = inkFor();
  const base = { id: uid('L'), type: 'text', name: 'Text', on: true, x: F.W / 2, y: F.H / 2, xf: XF1(), text: 'Your text', font: 'Inter Tight', weight: 800, size: 120,
    c1: ink, c2: ink, align: 'center', lh: 1.0, track: -0.02, italic: false, upper: false, glow: false,
    box: { on: false, color: '#c8f135', pad: 0.2, radius: 0.12 },
    anim: { in: 'blurIn', start: Widgets.snap(t), dur: 0.8, stagger: 0.06, out: 'none', outAt: Math.min(D, Widgets.snap(t) + 3), loop: 'none' }, blend: 'normal' };
  const l = Object.assign(base, o, { box: Object.assign(base.box, o.box || {}), anim: Object.assign(base.anim, o.anim || {}) });
  return l;
}
function shapeLayer(o = {}) {
  const F = Comp.FMT[st.fmt];
  return Object.assign({ id: uid('L'), type: 'shape', name: 'Shape', on: true, x: F.W / 2, y: F.H / 2, xf: XF1(), shape: 'rect', w: 360, h: 360, c1: '#c8f135', c2: '#7bd13a', radius: 40, stroke: 0, blur: 0, blend: 'normal' }, o);
}
function imageLayer(asset, img, o = {}) {
  const F = Comp.FMT[st.fmt];
  return Object.assign({ id: uid('L'), type: 'image', name: 'Image', on: true, x: F.W / 2, y: F.H / 2, xf: XF1(), asset, w: Math.min(F.W * 0.6, img.width), blend: 'normal' }, o);
}
function newAsset(img) { const id = uid('a'); as.assets[id] = img; return id; }

/* ---------- live tiles: small pictures that play while they are on screen ---------- */
const Tiles = (() => {
  const T = new Map(), still0 = matchMedia('(prefers-reduced-motion: reduce)'), still = { get matches() { return still0.matches || Prefs.still; } }; let last = 0, on = false;
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(E => { for (const e of E) { const q = T.get(e.target); if (q) q.vis = e.isIntersecting; } wake(); }, { rootMargin: '40px' }) : null;
  const G = document.createElement('canvas'), g = G.getContext('2d'); let slow = 0;
  const draw = (q, u, w, h) => { if (G.width !== w || G.height !== h) { G.width = w; G.height = h; } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); try { q.f(g, u, w, h); } catch (e) { console.warn(e); } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; };
  const lay = (x, a, pic) => { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = a; x.drawImage(pic || G, 0, 0); x.globalAlpha = 1; };
  // while it plays, the place it lands on stays faintly in view, so a tile is never empty
  const paint = (c, q, u) => { const x = c.getContext('2d'), w = c.width, h = c.height; draw(q, u, w, h); clearTile(x, w, h); if (q.base) lay(x, 0.16, q.base); lay(x, 1); };
  // standing still, a tile shows the way the thing travels: lime steps of the path, then the place it ends
  const hold = (c, q) => { const x = c.getContext('2d'), w = c.width, h = c.height, T = q.trail; if (T && !q.base) { draw(q, q.rest, w, h); q.base = document.createElement('canvas'); q.base.width = w; q.base.height = h; q.base.getContext('2d').drawImage(G, 0, 0); } clearTile(x, w, h); for (const [u, a] of T || []) { draw(q, u, w, h); if (!T.plain) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#c8f135'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; } lay(x, a); } draw(q, (T && T.still) || q.rest, w, h); lay(x, 1); };
  function loop(now) {
    let any = false; const go = now - last >= 40, T0 = performance.now(); let n = 0;
    for (const [c, q] of T) {
      if (!c.isConnected) { T.delete(c); io && io.unobserve(c); continue; } if (q.vis === false || !c.offsetParent) continue; any = true; if (!go || busy) continue;
      if (!q.done) { if (performance.now() - T0 > 24) continue; hold(c, q); q.done = 1; q.t0 = now + 900; continue; } // the still comes first, a few tiles at a time
      const over = c.matches(':hover,:focus-within,button:hover>*'), calm = !over && (still.matches || slow > 5 || (playing && pvLow > 0));
      if (calm) { if (q.live) { q.live = 0; hold(c, q); } continue; } if (!q.live) { q.live = 1; q.t0 = Math.max(q.t0, over ? now : now + 60); } if (now < q.t0) continue; paint(c, q, ((now - q.t0) / 1000) % q.len); n++;
    }
    if (go) { last = now; const ms = performance.now() - T0; if (n > 3) slow = Math.max(0, Math.min(40, slow + (ms > 16 ? 1 : -0.25))); else if (slow > 0) slow -= 0.004; } on = any; if (any) requestAnimationFrame(loop);
  }
  function wake() { if (!on) { on = true; requestAnimationFrame(loop); } }
  const redo = () => { for (const q of T.values()) { q.done = 0; q.base = null; } wake(); };
  return { redo, add(c, f, len = 3, rest = 1.6, trail = null) { T.set(c, { f, len, rest, trail, t0: performance.now(), vis: io ? undefined : true }); io && io.observe(c); wake(); }, wake };
})();
const mkTile = (attr, name, w = 150, h = 106) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tile'; for (const k in attr) b.dataset[k] = attr[k]; const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; c.style.aspectRatio = `${w}/${h}`; c.setAttribute('aria-hidden', 'true'); const s = document.createElement('span'); s.textContent = name; b.append(c, s); return b; };
const clearTile = (x, w, h) => { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, w, h); };

/* ---------- text designs, elements ---------- */
const mctx = document.createElement('canvas').getContext('2d'), textW = l => TextFX.layout(mctx, l).maxW;
function fixText(l) { for (const k in Kit.PLAIN) if (l[k] === undefined) l[k] = JSON.parse(JSON.stringify(Kit.PLAIN[k])); if (l.anim.outDur === undefined) l.anim.outDur = 0.45; return l; }
function fromKit(q, start, ox, oy, z, ink) { // one described piece becomes a real layer
  const o = JSON.parse(JSON.stringify(q)), dr = o.draw; for (const k of ['x', 'y', 'ink', 'lx', 'size', 'w', 'h', 'spin', 'pulse', 'twinkle', 'breathe', 'grow', 'back', 'draw', 'anim', 'stroke', 'type']) delete o[k]; let l;
  if (q.type === 'text') { const I = TextFX.inOf((q.anim || {}).in || 'none'); l = fixText(textLayer({ ...o, size: Math.round(q.size * z), stroke: q.stroke, anim: { dur: I.d || 0.8, stagger: I.g || 0, ...q.anim, start: +(start + ((q.anim || {}).start || 0)).toFixed(3) } })); if (q.ink) l.c1 = l.c2 = ink; if (!l.c2) l.c2 = l.c1; if (q.hollow) l.c1 = l.c2 = ink; l.x = ox + (q.lx !== undefined ? q.lx * z + textW(l) / 2 : q.x * z); }
  else { l = shapeLayer({ ...o, w: q.w * z, h: q.h * z, stroke: (q.stroke || 0) * z }); l.x = ox + q.x * z; if (dr) l.draw = { t0: +(start + dr.t0).toFixed(3), dur: dr.dur }; if (q.xf) l.xf = { ...q.xf }; }
  l.y = oy + q.y * z; return l;
}
function addKit(list, at, where) {
  const F = Comp.FMT[st.fmt], z = Math.min(F.W, F.H) / 1080, start = Math.min(Widgets.snap(t), Math.max(0, D - 1.6)), ink = inkFor(), grp = list.length > 1 ? uid('G') : null, made = [];
  for (const q of list) {
    const l = fromKit(q, start, at ? at.x : F.W / 2, at ? at.y : F.H / 2, z, ink); if (grp) l.grp = grp; if (q.type === 'text' && !/^#/.test(l.c1)) l.c1 = ink;
    st.layers.push(l); where === 'back' || q.back ? st.order.unshift(l.id) : st.order.push(l.id); made.push(l);
    const loop = q.spin ? 'spin' : q.pulse ? 'beat' : q.twinkle || q.breathe ? 'breathe' : null; if (loop) st.anim[l.id] = Kit.LOOP[loop].build({ x: l.x, y: l.y, s: l.xf.s, r: l.xf.r, o: l.xf.o }, D);
    if (l.type === 'text' && document.fonts) document.fonts.load(`${l.italic ? 'italic ' : ''}${l.weight} 80px "${l.font}"`, l.text).then(() => { dirty = true; }, () => {});
  }
  const main = made.find(l => l.type === 'text') || made[0]; sel = curL = main.id; selKey = -1; renderLayers(); layerOptions(); t = Math.max(0, start - 0.05); setPlaying(true); dirty = true; save(); return main;
}
const kitOf = k => { const [g, n] = k.split(':'); return g === 'tpl' ? Kit.TEXT[n].make() : g === 'basic' ? Kit.BASIC[n].make() : [Kit.EL[n].make()]; };
function tileKit(list, H = 760) { let LS = null; return (x, tt, w, h) => { if (!LS) LS = list().map(q => { const l = fromKit(q, 0, 540, H / 2, 1, '#F3F4F2'); if (q.spin) l._k = 'spin'; if (q.pulse) l._k = 'beat'; if (q.twinkle || q.breathe) l._k = 'breathe'; return l; }); clearTile(x, w, h); const k = w / 1080; x.setTransform(k, 0, 0, k, 0, 0); for (const l of LS) { let s = l.xf.s, r = l.xf.r; if (l._k === 'spin') r += tt * 30; if (l._k === 'beat') s *= 1 + 0.07 * Math.max(0, Math.sin(tt * 6.28 * 0.9)); if (l._k === 'breathe') s *= 1 + 0.06 * Math.sin(tt * 2.1); Comp.one(x, l, { x: l.x, y: l.y, s, r, o: l.xf.o }, tt, k, as, 3.4, { W: 1080, H }, null, null); } }; }

let txCat = 'all', txTab = 'add', txKind = 'in', fxKind = 'in';
let kitFonts = false;
function renderTextAdd() {
  if (!kitFonts && document.fonts) { kitFonts = true; const need = new Set(['900 40px "Inter Tight"']); for (const v of Object.values(Kit.TEXT)) for (const q of v.make()) if (q.type === 'text') need.add(`${q.italic ? 'italic ' : ''}${q.weight} 40px "${q.font}"`); Promise.allSettled([...need].map(f => document.fonts.load(f, 'Aa1₦'))).then(() => { Tiles.redo(); dirty = true; }); }
  if (!$('txBasic').children.length) { for (const [k, v] of Object.entries(Kit.BASIC)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'basic ' + k; b.dataset.kit = 'basic:' + k; b.draggable = true; b.textContent = 'Add ' + (k === 'sub' ? 'a subheading' : k === 'heading' ? 'a heading' : 'body text'); $('txBasic').append(b); } }
  $('txCat').innerHTML = Kit.TEXT_CATS.map(([k, n]) => `<button type="button" data-cat="${k}" aria-pressed="${txCat === k}">${n}</button>`).join('');
  $('txTpl').replaceChildren(...Object.entries(Kit.TEXT).filter(([, v]) => txCat === 'all' || v.cat === txCat).map(([k, v]) => { const b = mkTile({ kit: 'tpl:' + k }, v.name); b.draggable = true; Tiles.add(b.firstChild, tileKit(v.make), 3.4, 2.2); return b; }));
}
function renderElements() { if ($('elGrid').children.length) return; for (const [k, v] of Object.entries(Kit.EL)) { const b = mkTile({ kit: 'el:' + k }, v.name, 104, 84); b.draggable = true; Tiles.add(b.firstChild, tileKit(() => [v.make()], 872), 2.6, 1.4); $('elGrid').append(b); } }
$('txCat').addEventListener('click', e => { const q = e.target.closest('[data-cat]'); if (!q) return; txCat = q.dataset.cat; renderTextAdd(); $('txCat').querySelector(`[data-cat="${txCat}"]`).focus({ preventScroll: true }); });
for (const id of ['p-text', 'p-layers']) {
  $(id).addEventListener('click', e => { const q = e.target.closest('[data-kit]'); if (!q) return; const g = q.dataset.kit.split(':')[0]; addKit(kitOf(q.dataset.kit)); if (g === 'basic') { showText('style'); const a = $('inspBody').querySelector('textarea'); if (a) { a.focus(); a.select(); } } });
  $(id).addEventListener('dragstart', e => { const q = e.target.closest && e.target.closest('[data-kit]'); if (!q) return; e.dataTransfer.setData('text/x-inxpire', q.dataset.kit); e.dataTransfer.effectAllowed = 'copy'; });
}
$('frame').addEventListener('dragover', e => { if (e.dataTransfer?.types?.includes('text/x-inxpire')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; $('frame').classList.add('drop-here'); } });
$('frame').addEventListener('dragleave', () => $('frame').classList.remove('drop-here'));
$('frame').addEventListener('drop', e => { $('frame').classList.remove('drop-here'); const k = e.dataTransfer?.getData('text/x-inxpire'); if (!k) return; e.preventDefault(); e.stopPropagation(); addKit(kitOf(k), toDesign(e)); });

// which text is being edited: a text layer, or the built-in headline
const textLayers = () => (st.layers || []).filter(l => l.type === 'text');
let txCur = null; // the text the panel is on, also while something else is selected
function textNow() { const l = layerById(curL); if (l && l.type === 'text') { txCur = l.id; return l; } if (curL === 'head' && st.head.on) { txCur = 'head'; return 'head'; } const k = layerById(txCur); if (k && k.type === 'text') return k; if (txCur === 'head' && st.head.on) return 'head'; const L = textLayers(); return L.length ? L[L.length - 1] : st.head.on ? 'head' : null; }
function showText(which) {
  txTab = which || txTab; const cur = textNow(), l = cur && cur !== 'head' ? cur : null, ed = txTab !== 'add';
  if (ed && l && curL !== l.id) { curL = sel = l.id; dirty = true; }
  document.querySelectorAll('#txTabs [data-tx]').forEach(b => b.setAttribute('aria-selected', b.dataset.tx === txTab));
  $('txAdd').hidden = ed; $('txNone').hidden = !(ed && !cur); $('txWhich').hidden = !(ed && cur); $('txStyle').hidden = !(txTab === 'style' && cur); $('txMove').hidden = !(txTab === 'move' && l); $('txHead').hidden = !(txTab === 'style' && cur === 'head'); $('txLooks').hidden = $('txSlot').hidden = !l;
  if (!ed) { if (!$('txTpl').children.length) renderTextAdd(); Tiles.wake(); return; } if (!cur) return;
  const P = $('txPick'); P.innerHTML = ''; for (const q of [...(st.head.on ? ['head'] : []), ...textLayers().reverse()]) { const o = document.createElement('option'); o.value = q === 'head' ? 'head' : q.id; o.textContent = q === 'head' ? 'Headline' : (q.text || 'Text').replace(/\n/g, ' ').slice(0, 42); P.append(o); } P.value = l ? l.id : 'head';
  if (txTab === 'move' && !l) { $('txHead').hidden = false; $('txStyle').hidden = false; $('txLooks').hidden = $('txSlot').hidden = true; return; }
  if (txTab === 'style' && l) { fixText(l); renderLookTiles(l); showInspector(); } if (txTab === 'move' && l) { fixText(l); renderTextAnims(l); }
}
$('txTabs').addEventListener('click', e => { const q = e.target.closest('[data-tx]'); if (q) showText(q.dataset.tx); });
$('txGoAdd').addEventListener('click', () => showText('add'));
$('txPick').addEventListener('change', e => { curL = sel = e.target.value; selKey = -1; dirty = true; renderLayers(); showText(); });
const lookOf = l => { const on = k => l[k] && l[k].on; return on('extrude') ? 'depth' : l.glow ? 'neon' : l.hollow ? 'outline' : on('stroke') ? (l.stroke.color === '#0b0c0e' ? 'edge' : 'sticker') : on('shadow') ? (l.shadow.blur < 0.01 ? 'hard' : 'shadow') : l.box.on ? (l.box.radius > 0.5 ? 'pill' : 'box') : 'plain'; };
function setLook(l, k) { const P = JSON.parse(JSON.stringify(Kit.PLAIN)); Object.assign(l, P); l.box.on = false; const o = JSON.parse(JSON.stringify(Kit.LOOKS[k].o)); for (const q in o) l[q] = typeof o[q] === 'object' ? { ...(l[q] || {}), ...o[q] } : o[q]; if (l.box.on && lum(l.c1) > 0.6) l.c1 = l.c2 = '#0b0c0e'; else if (!l.box.on && lum(l.c1) < 0.2 && lum(inkFor()) > 0.5) l.c1 = l.c2 = inkFor(); }
const lum = c => { const q = hexRGB(c || '#ffffff'); return (0.2126 * q[0] + 0.7152 * q[1] + 0.0722 * q[2]) / 255; };
function renderLookTiles(l) {
  const G = $('txLook'); if (!G.children.length) for (const [k, v] of Object.entries(Kit.LOOKS)) { const b = mkTile({ look: k }, v.label, 74, 56), c = b.firstChild, x = c.getContext('2d'); G.append(b); const q = fixText(textLayer({ text: 'Aa', font: 'Inter Tight', weight: 900, size: 62, c1: '#f3f4f2', c2: '#f3f4f2', anim: { in: 'none', start: 0 } })); setLook(q, k); if (k === 'neon') { q.c1 = '#ffe3f4'; q.c2 = '#ff3da5'; } x.setTransform(1, 0, 0, 1, 0, 0); x.translate(c.width / 2, c.height / 2); TextFX.draw(x, q, 1, 1, 2); }
  const n = lookOf(l); G.querySelectorAll('[data-look]').forEach(b => b.setAttribute('aria-pressed', b.dataset.look === n));
}
$('txLook').addEventListener('click', e => { const q = e.target.closest('[data-look]'), l = textNow(); if (!q || !l || l === 'head') return; setLook(l, q.dataset.look); showText(); dirty = true; save(); });
/* ---------- the preset library: one browser for text and for layers ---------- */
const LIB = { tx: { cat: 'all', q: '', by: 'c', ord: 'fwd', max: 24 }, fx: { cat: 'picks', q: '', by: 'whole', ord: 'fwd', max: 24 } }, LIB_PAGE = 24;
const mvItems = Object.values(Moves.LIST).map(m => ({ key: m.id, label: m.label, cat: m.cat })), rvItems = Object.entries(Motion.REVEAL).map(([k, v]) => ({ key: 'rv:' + k, label: v.label, cat: 'reveal' }));
const moHost = L => (L === 'logo' ? st.logo : (l => (l && l.type === 'image' ? l : null))(layerById(L))), moPic = L => { const l = layerById(L); return L === 'logo' ? as.logo : l && l.type === 'image' ? as.assets[l.asset] : null; };
const PX = { tx: 'ta', fx: 'fx' };
function libItems(side, kind) { // everything this side can play, in the order it is shown
  if (side === 'tx') { const S = { in: TextFX.IN, loop: TextFX.LOOP, out: TextFX.OUT }[kind], own = Object.entries(S).filter(([, v]) => !v.hide).map(([k, v]) => ({ key: k, label: v.label || v, cat: 'picks' })); return kind === 'loop' ? own : [...own, ...mvItems]; }
  const pic = !!moPic(curL), S = { in: Kit.IN, loop: Kit.LOOP, out: Kit.OUT }[kind], own = Object.entries(S).filter(([, v]) => !v.pic || pic).map(([k, v]) => ({ key: 'k:' + k, label: v.label, cat: 'picks' })); if (!pic) return own;
  return kind === 'loop' ? [...own, ...Object.entries(Motion.PLOOP).map(([k, n]) => ({ key: 'lp:' + k, label: n, cat: 'picks' }))] : [...own, ...rvItems, ...mvItems.map(q => ({ ...q, key: 'mv:' + q.key }))];
}
// how many there really are: one per tile, never the same movement counted again for words and lines
const libCount = a => a.filter(v => !['none', 'k:none'].includes(v.key)).length, txCount = () => ['in', 'loop', 'out'].map(k => libCount(libItems('tx', k)));
function libBrowse(side, kind, tile, stamp) { // side: tx or fx
  const S = LIB[side], all = libItems(side, kind), many = all.length > 60, G = $(side === 'tx' ? 'txAnims' : 'fxGrid'), cats = [['all', 'All'], ['picks', 'Picks'], ...(side === 'fx' ? [['reveal', 'Reveals']] : []), ...Moves.CATS], q = many ? S.q.trim().toLowerCase() : '', list = q ? all.filter(v => (v.label + ' ' + (cats.find(c => c[0] === v.cat) || ['', ''])[1]).toLowerCase().includes(q)) : many && S.cat !== 'all' ? all.filter(v => v.cat === S.cat) : all;
  $(PX[side] + 'Find').hidden = $(PX[side] + 'Cat').hidden = !many; const lib = many && list.some(v => v.cat !== 'picks' && v.cat !== 'reveal'); $(PX[side] + 'How').hidden = !lib; if (many) $(PX[side] + 'Q').placeholder = `Search ${libCount(all)} animations`;
  $(PX[side] + 'Cat').innerHTML = cats.map(([k, n]) => `<button type="button" data-cat="${k}" aria-pressed="${!q && S.cat === k}">${n}</button>`).join('');
  document.querySelectorAll(`#${PX[side]}How [data-by]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.by === S.by)); $(PX[side] + 'Ord').value = S.ord; $(PX[side] + 'Ord').disabled = side === 'fx' && S.by === 'whole';
  const key = [side, kind, S.cat, q, S.by, S.ord, S.max, all.length, stamp].join(); if (G.dataset.key !== key) { G.dataset.key = key; G.replaceChildren(...list.slice(0, S.max).map(tile)); if (!list.length) { const p = document.createElement('p'); p.className = 'note'; p.textContent = 'Nothing by that name. Try a shorter word, like “spin” or “drop”.'; G.append(p); } const more = $(PX[side] + 'More'); more.hidden = list.length <= S.max; more.textContent = `Show ${Math.min(LIB_PAGE * 2, list.length - S.max)} more of ${list.length}`; }
  Tiles.wake();
}
const showChip = n => { n.focus({ preventScroll: true }); const p = n.parentElement; if (p.scrollWidth > p.clientWidth) p.scrollLeft = n.offsetLeft - p.offsetLeft - (p.clientWidth - n.offsetWidth) / 2; }; // on phones the chips scroll sideways: keep the chosen one in view
function libWire(side, redraw, changed) {
  const S = LIB[side]; $(PX[side] + 'Q').addEventListener('input', e => { S.q = e.target.value; S.max = LIB_PAGE; redraw(); }); $(PX[side] + 'Cat').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; S.cat = b.dataset.cat; S.q = $(PX[side] + 'Q').value = ''; S.max = LIB_PAGE; redraw(); const n = $(PX[side] + 'Cat').querySelector(`[data-cat="${S.cat}"]`); n && showChip(n); });
  $(PX[side] + 'More').addEventListener('click', () => { S.max += LIB_PAGE * 2; redraw(); }); $(PX[side] + 'How').addEventListener('click', e => { const b = e.target.closest('[data-by]'); if (!b) return; S.by = b.dataset.by; redraw(); changed(); }); $(PX[side] + 'Ord').addEventListener('change', e => { S.ord = e.target.value; redraw(); changed(); });
}
const txKey = id => (Moves.LIST[id] ? `${id}|${LIB.tx.by}|${LIB.tx.ord}` : id), txBare = k => String(k || '').split('|')[0];
function renderTextAnims(l) {
  { const c = txCount(); document.querySelectorAll('#txKind [data-kind]').forEach((b, i) => { b.setAttribute('aria-selected', b.dataset.kind === txKind); b.innerHTML = `${{ in: 'In', loop: 'Loop', out: 'Out' }[b.dataset.kind]} <i class="n">${c[i]}</i>`; }); UI.title($('txLib').querySelector('h3'), `Text animations (${c[0] + c[1] + c[2]})`); }
  const word = ((l.text || 'Text').split(/\s+/).find(w => w.length > 2) || 'Text').slice(0, 7), two = LIB.tx.by !== 'c';
  libBrowse('tx', txKind, v => {
    const k = v.key, id = txKey(k), lib = !!Moves.LIST[k], b = mkTile({ v: k }, v.label, 104, 66), I = TextFX.inOf(id), text = k === 'countUp' ? '1,250' : lib && LIB.tx.by === 'w' ? 'One two' : lib && LIB.tx.by === 'l' ? 'Line one\nLine two' : word, size = lib && LIB.tx.by === 'l' ? 42 : Math.min(lib ? 62 : 76, 300 / Math.max(3, text.length)), base = { text, font: l.font, weight: l.weight, size, lh: 1.05, c1: '#f3f4f2', c2: k === 'flow' ? '#c8f135' : '#f3f4f2', box: k === 'wipe' || k === 'marker' ? { on: true, color: '#c8f135', pad: 0.2, radius: 0.12 } : {} };
    const q = fixText(textLayer({ ...base, anim: txKind === 'in' ? { in: id, start: 0.15, dur: I.d || 0.8, stagger: I.g || 0 } : txKind === 'loop' ? { in: 'none', start: 0, loop: k } : { in: 'none', start: 0, out: id, outAt: 0.7, stagger: 0.04, dur: 0.6, outDur: 0.6 } })); if (q.box.on) q.c1 = q.c2 = '#0b0c0e'; if (k === 'flicker') { q.glow = true; q.c2 = '#ff3da5'; }
    Tiles.add(b.firstChild, (x, tt, w, h) => { clearTile(x, w, h); x.translate(w / 2, h / 2); TextFX.draw(x, q, tt, 1, 2.6); }, 2.6, txKind === 'out' ? 0.3 : 1.7, TRAIL(txKind, txKind === 'out' ? 0.7 : 0.15, txKind === 'out' ? 0.6 : (I.d || 0.8) + (I.g || 0) * 3)); return b;
  }, [l.id, word, l.font, l.weight].join());
  const now = txBare(txKind === 'in' ? l.anim.in : txKind === 'loop' ? l.anim.loop : l.anim.out); $('txAnims').querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === now));
  const F = txKind === 'in' ? [['anim.start', 'Starts at', 0, Math.max(1, D), 0.05], ['anim.dur', 'Length', 0.1, 3, 0.05], ['anim.stagger', 'Gap', 0, 0.3, 0.005], ['anim.amt', 'Strength', 0.2, 2.5, 0.05]] : txKind === 'out' ? [['anim.outAt', 'Leaves at', 0, Math.max(1, D), 0.05], ['anim.outDur', 'Length', 0.15, 2, 0.05], ['anim.amt', 'Strength', 0.2, 2.5, 0.05]] : [], show = (k, v) => (k === 'anim.amt' ? Math.round(v * 100) + '%' : v.toFixed(k === 'anim.stagger' ? 3 : 2) + ' s'); if (l.anim.amt === undefined) l.anim.amt = 1;
  $('txTimeCard').hidden = !F.length || (txKind === 'out' && l.anim.out === 'none'); $('txTime').innerHTML = F.map(([k, n, a, z, s], i) => `<div class="row"><label for="tt${i}">${LI({ k, label: n })}</label><div class="rng"><input type="range" id="tt${i}" data-a="${k}" min="${a}" max="${z}" step="${s}" value="${gp(l, k)}"><span class="val">${show(k, gp(l, k))}</span></div></div>`).join('') + (txKind === 'in' ? '<p class="note">Gap is the wait between one piece and the next.</p>' : '');
}
$('txKind').addEventListener('click', e => { const q = e.target.closest('[data-kind]'), l = textNow(); if (!q || !l || l === 'head') return; txKind = q.dataset.kind; LIB.tx.max = LIB_PAGE; renderTextAnims(l); });
function setTextFX(l, k, keep) { const A = l.anim; if (txKind === 'in') { A.in = k; const I = TextFX.inOf(k); if (!keep) { A.dur = I.d; } A.stagger = I.g; t = Math.max(0, A.start - 0.1); } else if (txKind === 'loop') A.loop = k; else { if (k !== 'none' && (A.out === 'none' || A.outAt <= A.start + 0.4)) A.outAt = +Math.max(A.start + 0.8, D - 0.9).toFixed(2); A.out = k; t = Math.max(0, A.outAt - 0.5); } setPlaying(true); renderTextAnims(l); dirty = true; save(); }
$('txAnims').addEventListener('click', e => { const q = e.target.closest('[data-v]'), l = textNow(); if (!q || !l || l === 'head') return; setTextFX(l, txKind === 'loop' ? q.dataset.v : txKey(q.dataset.v)); });
libWire('tx', () => { const l = textNow(); if (l && l !== 'head') renderTextAnims(l); }, () => { const l = textNow(); if (!l || l === 'head' || txKind === 'loop') return; const b = txBare(txKind === 'in' ? l.anim.in : l.anim.out); if (Moves.LIST[b]) setTextFX(l, txKey(b), true); });
$('txTime').addEventListener('input', e => { const k = e.target.dataset.a, l = textNow(); if (!k || !l || l === 'head') return; spP(l, k, +e.target.value); e.target.nextElementSibling.textContent = k === 'anim.amt' ? Math.round(e.target.value * 100) + '%' : (+e.target.value).toFixed(k === 'anim.stagger' ? 3 : 2) + ' s'; dirty = true; });
$('txTime').addEventListener('change', () => { const l = textNow(); if (l && l !== 'head') { t = Math.max(0, (txKind === 'out' ? l.anim.outAt : l.anim.start) - 0.2); setPlaying(true); } save(); });
$('bHeadConv').addEventListener('click', () => { if (!headToText()) return; t = 0; setPlaying(true); showText('move'); });

/* ---------- animation presets for any layer, and the logo ---------- */
const fxSet = { amt: 1, gap: 0.05, all: false, step: 0.12 };
const TRAIL = (kind, t0, d) => (kind === 'loop' ? [[0.25, 0.4], [0.75, 0.6]] : kind === 'out' ? [[t0 + d * 0.86, 0.32], [t0 + d * 0.68, 0.5], [t0 + d * 0.45, 0.7]] : [[t0 + d * 0.05, 0.3], [t0 + d * 0.13, 0.5], [t0 + d * 0.28, 0.7]]);
// is there anything to recognise in it? plain boxes, soft backgrounds and hairlines are not a useful preview
function tells(c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, s = 0, q = 0, on = 0; for (let i = 0; i < d.length; i += 16) { n++; if (d[i + 3] < 60) continue; on++; const v = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; s += v; q += v * v; } if (on < n * 0.04) return false; const m = s / on; return Math.sqrt(Math.max(0, q / on - m * m)) > 36 || on < n * 0.72; }
function fxSample() { // the layer's own words or picture; when that says nothing, a clear stand-in for that kind of layer
  const l = layerById(curL), a = moPic(curL), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), RR = (X, Y, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w, h, r) : x.rect(X, Y, w, h); };
  const say = l && (l.type === 'text' ? l.text : l.psd && l.role !== 'bg' ? l.psd.text : '') || (curL === 'head' ? st.head.lines.map(q => q.text).join(' ') : ''), word = ((say || '').split(/\s+/).map(w => w.replace(/[^\p{L}\p{N}₦$%&@#!?'-]/gu, '')).find(w => w.length > 2) || '').slice(0, 7);
  if (word) { const f = `${l && l.type === 'text' ? l.weight : curL === 'head' ? st.head.weight : 900} 120px "${l && l.type === 'text' ? l.font : curL === 'head' ? st.head.font : 'Inter Tight'}", "Inter Tight", sans-serif`; x.font = f; const w = Math.ceil(x.measureText(word).width) + 16; c.width = Math.max(150, w); c.height = 150; x.font = f; x.fillStyle = '#f3f4f2'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(word, c.width / 2, 80); c.word = 1; return c; }
  if (a && a.width) { const cw = Math.min(a.width, a.height * 3), ch = Math.min(a.height, a.width * 2.2), k = Math.min(300 / cw, 190 / ch); c.width = Math.max(2, Math.round(cw * k)); c.height = Math.max(2, Math.round(ch * k)); x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, cw, ch, 0, 0, c.width, c.height); if (curL === 'logo' || (Math.min(c.width, c.height) > 40 && tells(c))) return c; x.clearRect(0, 0, c.width, c.height); }
  c.width = 210; c.height = 168; c.made = 1;
  if (curL === 'handle') { x.fillStyle = '#f3f4f2'; RR(0, 50, 210, 68, 34); x.fill(); x.fillStyle = '#c8f135'; x.beginPath(); x.arc(36, 84, 22, 0, 7); x.fill(); x.fillStyle = '#2b2e27'; RR(72, 76, 104, 16, 8); x.fill(); }
  else if (curL === 'pill') { const g = x.createLinearGradient(0, 0, 210, 0); g.addColorStop(0, st.pill.c1); g.addColorStop(1, st.pill.c2); x.fillStyle = g; RR(0, 50, 210, 68, 34); x.fill(); x.fillStyle = '#fff'; [42, 84, 126, 168].forEach(q => { x.beginPath(); x.arc(q, 84, 11, 0, 7); x.fill(); }); }
  else if (l && l.type === 'shape') { const z = Math.min(200 / Math.max(l.w, 1), 160 / Math.max(l.h, 1)); x.setTransform(z, 0, 0, z, 105, 84); try { Comp.one(x, { ...l, xf: { s: 1, r: 0, o: 1 }, draw: null, x: 0, y: 0 }, { x: 0, y: 0, s: 1, r: 0, o: 1 }, 2, z, as, 3, Comp.FMT[st.fmt], null, null); } catch (e) { /* drawn as a card below */ } x.setTransform(1, 0, 0, 1, 0, 0); if (!inkBox(c)) card(); }
  else card(); return c;
  function card() { const g = x.createLinearGradient(0, 0, 60, 168); g.addColorStop(0, '#d9f76a'); g.addColorStop(1, '#a9d11f'); x.fillStyle = g; RR(0, 0, 210, 168, 24); x.fill(); x.fillStyle = 'rgba(16,19,10,.82)'; x.beginPath(); x.arc(150, 52, 17, 0, 7); x.fill(); x.beginPath(); x.moveTo(22, 144); x.lineTo(80, 66); x.lineTo(118, 112); x.lineTo(140, 90); x.lineTo(188, 144); x.closePath(); x.fill(); }
}
const fxSpec = key => { const [g, n] = key.split(/:(.*)/s), S = LIB.fx; return g === 'rv' ? { type: 'mv', rv: n } : { type: 'mv', mv: n, by: S.by, ord: S.ord, a: fxSet.amt }; }, fxLen = key => { const [g, n] = key.split(/:(.*)/s); return g === 'rv' ? 1.15 * (Motion.REVEAL[n].len || 1) : g === 'mv' ? 1.15 * (Moves.LIST[n].len || Moves.LIST[n].E.len) : (Kit.IN[n] || Kit.OUT[n] || {}).len || 1; };
const isDark = c => { const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data; let s = 0, n = 0, k = 0; for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 120) { const v = d[i] * 0.21 + d[i + 1] * 0.72 + d[i + 2] * 0.07; n++; s += v; if (v < 60) k++; } return n > 0 && n * 4 < d.length / 4 * 0.9 && (s / n < 80 || k / n > 0.16); }; // a dark cut-out needs a light tile behind it
const HALF = u => Object.assign([[1.7, 0.2]], { still: u, plain: 1 }), LOOPT = [[0.25, 0.4], [1, 0.6]], // a reveal is shown half-way through
  stampOf = L => { const l = layerById(L); return !l ? (L === 'head' ? st.head.lines.map(q => q.text).join() + st.head.font : L === 'pill' ? st.pill.c1 + st.pill.c2 : '') : l.type === 'text' ? (l.text || '').slice(0, 30) + l.font + l.weight : l.type === 'shape' ? l.shape + l.c1 + l.w + l.h : ''; };
// the text library is already open on the left, so the right side does not repeat it
let fxAt = '';
const fxDup = () => { if (fxAt !== curL && !$('fxCard').hidden && $('fxGrid').dataset.key) { renderFX(); return; } const l = layerById(curL), v = tab === 'text' && txTab === 'move' && !!l && l.type === 'text' && document.body.classList.contains('wide'); if ($('fxCard').hidden !== v) $('fxCard').hidden = v; };
$('fxTxt').addEventListener('click', () => { showTab('text'); showText('move'); });
function renderFX() {
  fxAt = curL;
  document.querySelectorAll('#fxKind [data-kind]').forEach(b => b.setAttribute('aria-selected', b.dataset.kind === fxKind)); const pic = moPic(curL), logo = curL === 'logo' || (layerById(curL) || {}).role === 'logo', W = 1080, H = 685, v = { x: W / 2, y: H / 2, s: 1, r: 0, o: 1 }; let P = null, w = 440, lite = false;
  UI.title($('fxTitle'), logo ? 'Logo animations' : 'Animation presets'); $('fxGapRow').hidden = LIB.fx.by !== 'part'; $('fxStepRow').hidden = !fxSet.all; const host = moHost(curL) || layerById(curL), now = host && host.fx && host.fx[fxKind];
  libBrowse('fx', fxKind, it => {
    if (!P) { P = fxSample(); lite = !P.word && !P.made && pic && isDark(P); w = Math.min(P.word ? 640 : 700, (P.word ? 300 : P.made ? 330 : 430) * P.width / P.height); } const [g, n] = it.key.split(/:(.*)/s), b = mkTile({ fx: it.key }, it.label, 104, 66), bgc = lite && (b.firstChild.style.background = '#e4e7e0'), E = z => ({ e: [0.37, 0, 0.63, 1], ...z }); let ks, mo = { mb: 0 }, LEN = 2.6;
    if (g === 'k') { const q = { in: Kit.IN, loop: Kit.LOOP, out: Kit.OUT }[fxKind][n], d = (q.len || 1) * 0.75; ks = q.mo ? [{ t: 0.2, ...v }, { t: 0.2 + d, ...v }] : fxKind === 'loop' ? q.build(v, 4) : fxKind === 'in' ? q.build(v, 0.2, d) : q.build(v, 1.6, d); if (q.mo) mo = { in: { ...q.mo, t0: 0.2, dur: d } }; }
    else { ks = [{ t: 0, ...v }, { t: 4, ...v }]; if (g === 'lp') mo = { mb: 0, lp: { type: n } }; else { const d = 0.8 * fxLen(it.key), sp = LIB.fx.by === 'part' && g === 'mv' ? 0.5 : 0, q = { ...fxSpec(it.key), dur: d, span: sp }; mo = { mb: 0, [fxKind]: { ...q, t0: fxKind === 'in' ? 0.15 : 0.55 } }; } }
    const L = { type: 'image', w, mo }, S = { anim: { z: ks.map(E) }, layers: [{ id: 'z', x: v.x, y: v.y, xf: { s: 1, r: 0, o: 1 } }] }; Tiles.add(b.firstChild, (x, tt, cw, ch) => { clearTile(x, cw, ch); const kk = cw / W; x.setTransform(kk, 0, 0, kk, 0, 0); Motion.draw(x, L, P, tt, 4, { W, H }, kk, u => Anim.at(S, 'z', Math.min(4, u)), S.anim.z); }, fxKind === 'loop' ? 4 : LEN, fxKind === 'out' ? 0.4 : 1.7, fxKind === 'loop' ? LOOPT : g === 'rv' ? HALF(fxKind === 'in' ? 0.15 + 0.8 * fxLen(it.key) * 0.42 : 0.55 + 0.8 * fxLen(it.key) * 0.55) : mo.in && g === 'k' ? HALF(0.2 + mo.in.dur * 0.36) : g === 'k' ? (fxKind === 'in' ? TRAIL('in', 0.2, 0.75) : TRAIL('out', 0.85, 0.75)) : fxKind === 'in' ? TRAIL('in', 0.15, 0.95) : TRAIL('out', 0.55, 0.95)); return b;
  }, [curL, pic ? pic.width + 'x' + pic.height : '', stampOf(curL)].join());
  { const l = layerById(curL), tx = !!(l && l.type === 'text'); $('fxTxt').hidden = !tx; if (tx) UI.say($('fxTxt'), `All ${txCount().reduce((a, b) => a + b)} text animations`); } fxDup();
  $('fxGrid').querySelectorAll('[data-fx]').forEach(b => b.setAttribute('aria-pressed', b.dataset.fx === now));
}
$('fxKind').addEventListener('click', e => { const q = e.target.closest('[data-kind]'); if (q) { fxKind = q.dataset.kind; LIB.fx.max = LIB_PAGE; renderFX(); } });
$('fxGrid').addEventListener('click', e => { const q = e.target.closest('[data-fx]'); if (q) applyFX(fxKind, q.dataset.fx); });
const fxAgain = () => { const h = moHost(curL), k = h && h.fx && h.fx[fxKind]; if (k && /^(mv|rv)/.test(k)) applyFX(fxKind, k, true); };
libWire('fx', renderFX, fxAgain);
for (const [id, k, f] of [['fxAmt', 'amt', v => Math.round(v * 100) + '%'], ['fxGap', 'gap', v => v.toFixed(2) + ' s'], ['fxStep', 'step', v => v.toFixed(2) + ' s']]) { const e = $(id); e.addEventListener('input', () => { fxSet[k] = +e.value; e.nextElementSibling.textContent = f(+e.value); }); e.addEventListener('change', () => { if (k !== 'step') fxAgain(); }); }
$('pDur').addEventListener('change', () => fxAgain());
$('fxTo').addEventListener('click', e => { const b = e.target.closest('[data-to]'); if (!b) return; fxSet.all = b.dataset.to === 'all'; $('fxTo').querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); $('fxStepRow').hidden = !fxSet.all; });
// puts one preset on one layer; at: when it begins (in) or null for the usual place. Returns the moment to look at.
function putFX(L, kind, key, at) {
  const [g, n] = key.split(/:(.*)/s), l = layerById(L), host = moHost(L), ks = Anim.keys(st, L), E = z => ({ e: [0.37, 0, 0.63, 1], ...z }), old = (host && host.mo) || {}; let t0 = 0;
  if (l && l.type === 'text' && g !== 'k') { const A = l.anim, id = Moves.LIST[n] ? `${n}|w|fwd` : kind === 'in' ? 'blurIn' : 'blur'; if (kind === 'in') { const I = TextFX.inOf(id); A.in = id; A.dur = I.d; A.stagger = I.g; A.start = +at.toFixed(2); return at; } if (kind === 'out') { A.out = id; A.outDur = 0.6; A.outAt = +(D - 0.9).toFixed(2); return A.outAt; } A.loop = 'float'; return 0; }
  if (!host && g !== 'k') { key = kind === 'in' ? 'k:pop' : kind === 'out' ? 'k:shrink' : 'k:breathe'; return putFX(L, kind, key, at); }
  const own = host || l; if (own) { own.fx = { ...(own.fx || {}), [kind]: key }; if (kind === 'loop' && g === 'k') own.fx = { loop: key }; }
  if (g === 'k') {
    const q = { in: Kit.IN, loop: Kit.LOOP, out: Kit.OUT }[kind][n], d = Math.min(D * 0.8, (q.len || 1) * pDur);
    if (kind === 'loop') { const v = Anim.at(st, L, Math.min(D, Math.max(t, D * 0.4))); if (host) delete host.mo; st.anim[L] = q.build(v, D).map(E); return 0; }
    if (kind === 'in') { t0 = Math.max(0, Math.min(at, D - d)); const v = Anim.at(st, L, Math.min(D, t0 + d + 0.02)), keep = ks.filter(z => z.fo && z.t > t0 + d), a = q.mo ? [{ t: t0, ...v, o: v.o < 0.05 ? 1 : v.o }, { t: t0 + d, ...v, o: v.o < 0.05 ? 1 : v.o }] : q.build({ ...v, o: v.o < 0.05 ? 1 : v.o }, t0, d); st.anim[L] = [...a.map(E), ...keep]; if (host) { delete host.mo; const m = { ...(q.mo ? { in: { ...q.mo, t0, dur: d } } : {}), ...(old.out && keep.length ? { out: old.out } : {}), ...(old.lp ? { lp: old.lp } : {}) }; if (Object.keys(m).length) host.mo = Motion.stamp(m, st.anim[L]); } return t0; }
    t0 = D - d; const v = Anim.at(st, L, Math.max(0, t0 - 0.02)), before = ks.filter(z => !z.fo && z.t < t0 - 0.02); st.anim[L] = [...before, ...q.build(v, D, d).map(z => ({ ...E(z), fo: 1 }))]; if (host && host.mo && old.out) { const m = { ...old }; delete m.out; if (m.in || m.lp) host.mo = Motion.stamp(m, st.anim[L]); else delete host.mo; } return t0;
  }
  if (g === 'lp') { if (old.lp && old.lp.type === n) { const m = { ...old }; delete m.lp; delete host.fx.loop; if (m.in || m.out) host.mo = m; else delete host.mo; return 0; } if (!ks.length) { const v = Anim.at(st, L, 0); st.anim[L] = [E({ t: 0, ...v }), E({ t: D, ...v })]; } host.mo = Motion.stamp({ ...old, lp: { type: n, a: fxSet.amt } }, st.anim[L]); return 0; }
  const d = Math.min(D * 0.7, fxLen(key) * pDur), Q = { ...fxSpec(key), dur: d }, np = Q.by === 'part' ? Motion.pieces(moPic(L)).length : 1; Q.span = Math.min(D * 0.3, Math.max(0, Moves.last(np, Q.ord)) * fxSet.gap);
  if (kind === 'in') { const v = Anim.at(st, L, Math.min(D, at + d + 0.05)); if (v.o < 0.05) v.o = 1; t0 = Math.max(0, Math.min(at, D - d - Q.span)); const keep = ks.filter(z => z.fo && z.t > t0 + d); st.anim[L] = [{ t: t0, ...v }, { t: t0 + d, ...v }, ...keep].map(E); host.mo = Motion.stamp({ in: { ...Q, t0 }, ...(old.out && keep.length ? { out: old.out } : {}), ...(old.lp ? { lp: old.lp } : {}) }, st.anim[L]); return t0; }
  t0 = D - d - Q.span; const v = Anim.at(st, L, Math.max(0, t0 - 0.02)), before = ks.filter(z => !z.fo && z.t < t0 - 0.02); st.anim[L] = [...before, { t: t0, ...v, fo: 1 }, { t: D, ...v, fo: 1 }].map(E); host.mo = Motion.stamp({ ...(old.in ? { in: old.in } : {}), ...(old.lp ? { lp: old.lp } : {}), out: { ...Q, t0 } }, st.anim[L]); return t0;
}
function applyFX(kind, key, again) {
  if (!/:/.test(key)) key = 'k:' + key; const L = curL, h = moHost(L), at0 = kind === 'in' && (again || playing) ? ((h || layerById(L) || {}).fx || {}).in ? ((h && h.mo && h.mo.in ? Anim.keys(st, L)[h.mo.ki || 0] : Anim.keys(st, L).find(z => !z.fo)) || {}).t || 0 : 0 : Math.max(0, Math.min(Widgets.snap(t), D - 0.3)); // while it plays the playhead is nowhere in particular, so the start is kept
  let look = at0;
  if (fxSet.all && !again) { const ids = (st.order || []).filter(id => (id === 'logo' ? st.logo.on && as.logo : (l => l && l.on !== false && (l.role || '') !== 'bg')(layerById(id)))); ids.forEach((id, i) => { const v = putFX(id, kind, key, Math.min(D * 0.6, i * fxSet.step)); look = i ? Math.min(look, v) : v; }); if (!ids.length) look = putFX(L, kind, key, at0); }
  else look = putFX(L, kind, key, at0);
  selKey = 0; t = kind === 'loop' ? 0 : Math.max(0, look - 0.35); setPlaying(true); dirty = true; save(); renderFX(); animPanel(); grW && grW.draw();
}
$('bLogoAnim').addEventListener('click', () => { if (!as.logo) { $('logoFile').click(); return; } st.logo.on = true; $('logoOn').checked = true; curL = sel = 'logo'; selKey = -1; fxKind = 'in'; layerOptions(); renderLayers(); animPanel(); showTab('anim'); renderFX(); $('fxTitle').scrollIntoView({ block: 'start', behavior: 'smooth' }); dirty = true; });
/* ---------- how a PSD comes in: each tile plays a small design the same way ---------- */
const ENT = [['pop', 'Pop'], ['fadeUp', 'Fade up'], ['springUp', 'Spring'], ['drop', 'Drop'], ['left', 'Left'], ['right', 'Right'], ['zoom', 'Zoom'], ['stomp', 'Stomp'], ['blur', 'Blur'], ['wipe', 'Wipe'], ['flip', 'Flip'], ['swing', 'Swing']];
const ENTSTILL = Object.assign([[2, 0.2]], { still: 0.5, plain: 1 }); // caught half-way: the photo is in, the words are on their way
const MINI = (() => { let P = null; const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }, rr = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w, h, r) : x.rect(X, Y, w, h); x.fill(); };
  return () => P || (P = [ // a photo, two lines of words, a button
    { x: 540, y: 450, w: 640, c: mk(320, 230, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#5d6a34'); g.addColorStop(1, '#2f361c'); x.fillStyle = g; rr(x, 0, 0, w, h, 34); x.fillStyle = '#c8f135'; x.beginPath(); x.arc(w * 0.72, h * 0.34, 30, 0, 7); x.fill(); x.beginPath(); x.moveTo(30, h - 28); x.lineTo(w * 0.36, h * 0.42); x.lineTo(w * 0.56, h * 0.7); x.lineTo(w * 0.66, h * 0.58); x.lineTo(w - 30, h - 28); x.closePath(); x.fill(); }) },
    { x: 540, y: 850, w: 640, c: mk(320, 82, (x, w) => { x.fillStyle = '#f3f4f2'; rr(x, 0, 0, w, 34, 17); x.globalAlpha = 0.6; rr(x, 50, 52, w - 100, 24, 12); }) },
    { x: 540, y: 1090, w: 330, c: mk(170, 62, (x, w, h) => { x.fillStyle = '#c8f135'; rr(x, 0, 0, w, h, 31); x.fillStyle = '#10130a'; rr(x, 44, 25, w - 88, 12, 6); }) }]); })();
function entTile(k) { const q = Kit.IN[k], W = 1080, H = 1300, d = (q.len || 1) * 0.7, V = MINI().map((m, i) => { const v = { x: m.x, y: m.y, s: 1, r: 0, o: 1 }, t0 = 0.15 + i * 0.2, ks = (q.mo ? [{ t: t0, ...v }, { t: t0 + d, ...v }] : q.build(v, t0, d)).map(z => ({ e: [0.37, 0, 0.63, 1], ...z })); return { L: { type: 'image', w: m.w, mo: q.mo ? { in: { ...q.mo, t0, dur: d } } : { mb: 0 } }, c: m.c, S: { anim: { z: ks }, layers: [{ id: 'z', x: v.x, y: v.y, xf: { s: 1, r: 0, o: 1 } }] } }; });
  return (x, tt, w, h) => { clearTile(x, w, h); const kk = Math.min(w / W, h / H); for (const m of V) { x.setTransform(kk, 0, 0, kk, (w - W * kk) / 2, (h - H * kk) / 2); Motion.draw(x, m.L, m.c, tt, 4, { W, H }, kk, u => Anim.at(m.S, 'z', Math.min(4, u)), m.S.anim.z); } }; }
function paintEnt() { const v = $('psdStyle').value; $('entGrid').querySelectorAll('[data-ent]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ent === v)); }
function renderEnt() { if ($('entGrid').children.length) return; $('psdStyle').innerHTML = ENT.map(([k, n]) => `<option value="${k}">${n}</option>`).join(''); if (ENT.some(q => q[0] === ui.ent)) $('psdStyle').value = ui.ent; for (const [k, n] of ENT) { const b = mkTile({ ent: k }, n, 66, 80); Tiles.add(b.firstChild, entTile(k), 2.6, 2, ENTSTILL); $('entGrid').append(b); } paintEnt(); }
function playEnt() { const L = psdLayers(); if (!L.length) return; const k = $('psdStyle').value, gap = $('psdAnim').checked ? +$('psdStep').value : 0, room = Math.max(0.1, D * 0.55); let j = 0; for (const l of L) { delete l.reveal; if (l.role === 'bg') { delete l.mo; delete l.fx; delete st.anim[l.id]; continue; } putFX(l.id, 'in', 'k:' + k, Math.min(room, 0.15 + j++ * gap)); } selKey = -1; t = 0; setPlaying(true); renderLayers(); layerOptions(); dirty = true; save(); }
$('entGrid').addEventListener('click', e => { const b = e.target.closest('[data-ent]'); if (!b) return; $('psdStyle').value = ui.ent = b.dataset.ent; uiSave(); paintEnt(); });
$('psdStep').addEventListener('input', e => { e.target.nextElementSibling.textContent = (+e.target.value).toFixed(2) + ' s'; });
$('entGo').addEventListener('click', () => { playEnt(); UI.toast('Playing it on your design', { label: 'Undo', run: undo }); });
function renderPresetsUI() { renderElements(); renderEnt(); }
$('bAddText').addEventListener('click', () => { showTab('text'); showText('add'); });
$('bAddShape').addEventListener('click', () => { addLayer(shapeLayer()); showInspector(); });
const loadImg = url => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('unreadable')); i.src = url; });
async function svgBitmap(text, side = 1600) { // drawn as a picture, so nothing inside it can run
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml'), s = doc.documentElement; if (s.nodeName.toLowerCase() !== 'svg') throw new Error('not an svg'); const vb = (s.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number); let w = parseFloat(s.getAttribute('width')), h = parseFloat(s.getAttribute('height')); if (vb.length === 4 && vb[2] > 0) { w = vb[2]; h = vb[3]; } else { w = w || 300; h = h || 150; s.setAttribute('viewBox', `0 0 ${w} ${h}`); }
  const k = side / Math.max(w, h), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)); s.setAttribute('width', W); s.setAttribute('height', H); s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); return { s, W, H };
}
async function svgDraw(node, W, H) { const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(node)], { type: 'image/svg+xml' })); try { const i = await loadImg(url), c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d', { willReadFrequently: true }).drawImage(i, 0, 0, W, H); return c; } finally { URL.revokeObjectURL(url); } }
function inkBox(c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, W = c.width; let x0 = W, y0 = c.height, x1 = -1, y1 = -1; for (let y = 0, i = 3; y < c.height; y++) for (let x = 0; x < W; x++, i += 4) if (d[i] > 6) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? null : [x0, y0, x1 - x0 + 1, y1 - y0 + 1]; }
async function pictureOf(f) { if (!/svg/.test(f.type) && !/\.svg$/i.test(f.name)) return Device.fitLoose(await createImageBitmap(f)); const { s, W, H } = await svgBitmap(await f.text()); return createImageBitmap(await svgDraw(s, W, H)); }
async function importSVG(f) { // every group or shape at the top of the drawing becomes a layer in its own place
  const { s, W, H } = await svgBitmap(await f.text()), DEF = /^(defs|style|title|desc|metadata|lineargradient|radialgradient|clippath|mask|filter|symbol|pattern|script|sodipodi:namedview)$/i; let host = s; const kids = n => [...n.children].filter(c => !DEF.test(c.nodeName) && c.getAttribute('display') !== 'none'); while (kids(host).length === 1 && kids(host)[0].nodeName.toLowerCase() === 'g') host = kids(host)[0]; const K = kids(host); if (K.length < 2 || K.length > 60) return false;
  const F = Comp.FMT[st.fmt], z = Math.min(F.W * 0.8 / W, F.H * 0.8 / H), grp = uid('G'), made = []; for (const [i, c] of K.entries()) { K.forEach(q => { q.style.display = q === c ? '' : 'none'; }); const cv = await svgDraw(s, W, H), b = inkBox(cv); if (!b) continue; const bmp = await createImageBitmap(cv, ...b), l = imageLayer(newAsset(bmp), bmp, { name: (c.getAttribute('id') || c.getAttribute('inkscape:label') || 'Part ' + (i + 1)).slice(0, 40) }); l.w = b[2] * z; l.x = F.W / 2 + (b[0] + b[2] / 2 - W / 2) * z; l.y = F.H / 2 + (b[1] + b[3] / 2 - H / 2) * z; l.grp = grp; st.layers.push(l); st.order.push(l.id); made.push(l); }
  if (made.length < 2) { made.forEach(l => deleteLayer(l.id)); return false; } sel = curL = made[0].id; selKey = -1; renderLayers(); layerOptions(); dirty = true; save(); layerMsg(`${f.name} came in as ${made.length} layers. In Animate, choose Every layer to bring them in one after another.`); return true;
}
async function imageFiles(list) {
  for (const f of [...list]) {
    if (isDesign(f)) { await importPSD(f); continue; }
    if (!/^image\//.test(f.type) && !/\.svg$/i.test(f.name)) continue;
    try { if (/svg/.test(f.type) || /\.svg$/i.test(f.name)) { if (await importSVG(f)) continue; } const bmp = await pictureOf(f); addLayer(imageLayer(newAsset(bmp), bmp, { name: f.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Image' })); } catch (er) { layerMsg('Could not read ' + f.name + '.'); }
  }
  showInspector();
}
$('imgFile').addEventListener('change', e => { imageFiles(e.target.files); e.target.value = ''; });
$('psdFile').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importPSD(f); });
function layerMsg(s) { $('layerMsg').textContent = s; }

// Photoshop files: each visible layer becomes an image layer, in the same place and stacking order
let psdLib = null;
function loadPsdLib() {
  if (window.agPsd) return Promise.resolve(window.agPsd);
  if (psdLib) return psdLib;
  psdLib = getJS('https://cdn.jsdelivr.net/npm/ag-psd@34.2.4/dist/bundle.js', 'PSD reader').then(() => { if (!window.agPsd) throw new Error('the PSD reader is missing'); return window.agPsd; }).catch(e => { psdLib = null; throw e; });
  return psdLib;
}
const DESIGN = /\.(psd|psb|pdf|ai|plp|inxfig|svg)$/i, isDesign = f => (DESIGN.test(f.name) && !/\.svg$/i.test(f.name)) || f.type === 'application/pdf' || /photoshop/.test(f.type) || (!/^(image|video|audio|text|font)\//.test(f.type) && !/\.(svg|inxpire|ttf|otf|woff2?|json)$/i.test(f.name)), opensHere = f => isDesign(f) || /\.svg$/i.test(f.name) || f.type === 'image/svg+xml'; // files that open as layers; an SVG does so on the Design page
async function readPSD(file) {
  const b = new Uint8Array(await file.slice(0, 1024).arrayBuffer()), sign = String.fromCharCode(...b.subarray(0, 4)), text = String.fromCharCode(...b);
  if (text.includes('%PDF')) return PdfRead.read(file); if (sign.startsWith('PK')) return PlpRead.read(file); if (await FigRead.kind(file)) return FigRead.read(file);
  if (sign !== '8BPS') throw new Error(/\.ai$/i.test(file.name) ? 'save it from Illustrator with "Create PDF Compatible File" ticked, or as a PDF' : 'it is not a PSD, PDF, Figma, SVG or PixelLab file');
  const lib = await loadPsdLib();
  return lib.readPsd(await file.arrayBuffer(), lib.getLayerCanvas ? { useRawData: true, skipThumbnail: true, skipLinkedFilesData: true } : { skipThumbnail: true });
}
let lastPsd = null; // the open PSD, kept so another artboard can be chosen
const B0 = psd => PsdRead.boards(psd).length;
async function importPSD(file, smart, board = -1) {
  layerMsg('Reading ' + file.name + '…');
  try {
    const psd = lastPsd && lastPsd.file === file && lastPsd.psd ? lastPsd.psd : await readPSD(file);
    if (board < 0) board = Math.max(0, PsdRead.boards(psd).findIndex(b => { const a = (b.r.right - b.r.left) / (b.r.bottom - b.r.top); return a > 0.4 && a < 2.2; })); // the first artboard shaped like a post
    if (psd.fill) { layerMsg(`Reading page ${board + 1}…`); await psd.fill(board); }
    lastPsd = smart ? { file, psd, board, pics: lastPsd && lastPsd.file === file ? lastPsd.pics : null, on: lastPsd && lastPsd.file === file ? lastPsd.on : null } : null;
    const R = PsdRead.flatten(psd, board);
    const flat = R.layers.length ? null : PsdRead.whole(psd); if (flat) R.layers.push({ name: file.name, group: '', path: [], canvas: flat, left: 0, top: 0, opacity: 1, blend: 'normal', clips: [] });
    if (smart) { st.from = file.name; // use the canvas size closest to the design's own shape
      const best = keyFor(R.W, R.H, 0.02); st.src = [Math.round(R.W), Math.round(R.H)]; delete st.art;
      if (best !== st.fmt) { st.fmt = best; fmtChanged(true); rebuild(); }
    }
    const F = Comp.FMT[st.fmt], f = Math.min(F.W / R.W, F.H / R.H), ox = (F.W - R.W * f) / 2, oy = (F.H - R.H * f) / 2; if (smart) st.art = { x: ox, y: oy, w: R.W * f, h: R.H * f };
    const anim = $('psdAnim').checked, styleP = $('psdStyle').value, gapP = +$('psdStep').value, made = [];
    for (const L of R.layers) {
      const w = L.canvas.width * f, x0 = ox + (L.left + L.canvas.width / 2) * f, y0 = oy + (L.top + L.canvas.height / 2) * f, tx = L.text, many = Device.lite && B0(psd) > 1, c = many ? (w * Device.layer < L.canvas.width * 0.93 ? Device.shrink(L.canvas, w * Device.layer / L.canvas.width) : L.canvas) : Device.fitLayer(L.canvas, w);
      const tsz = tx ? ((tx.style && tx.style.fontSize) || 24) * Math.abs((tx.transform && tx.transform[3]) || 1) * f : 0;
      const l = imageLayer(newAsset(c), c, { name: (L.name || 'Layer').slice(0, 40), x: x0, y: y0, w, xf: { s: 1, r: 0, o: L.opacity }, psd: { name: L.name || '', group: L.group || '', text: tx ? String(tx.text || '').slice(0, 200) : null, size: Math.round(tsz), vector: !!L.vector, smart: !!L.smart, clips: (L.clips || []).length } });
      if (L.blend && L.blend !== 'normal') l.blend = L.blend;
      st.layers.push(l); st.order.push(l.id); made.push(l);
    }
    if (psd.pdf && psd.simple) made.note = 'This page is one flat picture, so there are no separate layers in it.'; if (psd.note) made.note = psd.note; if (psd.more) made.note = `Only the first ${B0(psd)} pages are here.`; if (R.skip.adj) made.note = `${R.skip.adj} adjustment layer${R.skip.adj > 1 ? 's' : ''} (curves, hue…) can't be read, so colours may differ a little from Photoshop.`;
    if ($('psdOnly').checked || smart) for (const k of ['ring', 'head', 'pill', 'logo', 'handle']) st[k].on = false;
    if (smart) { st.arcs.on = false; st.snow.on = false; paintBoards(psd, board); if (B0(psd) < 2) lastPsd.psd = null; /* one design: its layers are ours now */ rebuild(); syncUI(); renderLayers(); layerOptions(); dirty = true; layerMsg(`Imported ${made.length} layers from ${file.name}.`); return made; }
    if (anim) made.forEach((l, j) => putFX(l.id, 'in', 'k:' + styleP, Math.min(D - 0.9, 0.15 + j * gapP)));
    sel = curL = made.length ? made[made.length - 1].id : curL;
    syncUI(); renderLayers(); layerOptions(); dirty = true; save();
    t = 0; setPlaying(true);
    layerMsg(`Imported ${made.length} layer${made.length === 1 ? '' : 's'} from ${file.name}.`);
  } catch (er) { console.error(er); layerMsg((er && er.net ? 'That file did not open: ' : 'That file could not be read: ') + (er && er.message ? er.message : er)); retry = er && er.net ? file : null; }
}
function paintBoards(psd, board) {
  const B = PsdRead.boards(psd), row = $('smBoardRow'); row.hidden = true; $('boardsCard').hidden = B.length < 2; $('boardHint').hidden = B.length < 2; if (B.length < 2) return;
  $('smBoard').innerHTML = ''; B.forEach((b, i) => { const o = document.createElement('option'); o.value = i; o.textContent = b.name.slice(0, 40); $('smBoard').appendChild(o); }); $('smBoard').value = board;
  if (!lastPsd.pics) lastPsd.pics = PsdRead.previews(psd); if (psd.thumbs && !psd.asked) { psd.asked = true; psd.thumbs().then(p => { if (lastPsd && lastPsd.psd === psd) { lastPsd.pics = p; paintBoards(psd, lastPsd.board); } }, e => console.warn(e)); } if (!lastPsd.on) lastPsd.on = new Set(B.map((b, i) => i).filter(i => { const a = (B[i].r.right - B[i].r.left) / (B[i].r.bottom - B[i].r.top); return a > 0.3 && a < 3.4; }));
  $('boardHint').textContent = `This renders "${B[board].name}" only. To render all ${B.length} designs at once, use Artboards in the Design section.`;
  $('boards').replaceChildren(...B.map((b, i) => { const d = document.createElement('div'); d.className = 'tile board'; d.dataset.b = i; const p = document.createElement('button'); p.type = 'button'; p.className = 'bpic'; p.setAttribute('aria-pressed', i === board); p.setAttribute('aria-label', 'Open ' + b.name); if (lastPsd.pics[i]) p.append(lastPsd.pics[i]); else { const s = document.createElement('i'); s.textContent = i + 1; p.append(s); } const l = document.createElement('label'), c = document.createElement('input'); c.type = 'checkbox'; c.checked = lastPsd.on.has(i); l.append(c, document.createTextNode(b.name.slice(0, 30))); d.append(p, l); return d; })); boardCount();
}
function boardCount() { const n = lastPsd && lastPsd.on ? lastPsd.on.size : 0; $('bdGo').disabled = !n; $('bdGo').textContent = n ? `Animate and export ${n} design${n > 1 ? 's' : ''}` : 'Tick a design first'; }
$('boards').addEventListener('click', e => { const p = e.target.closest('.bpic'); if (p && lastPsd && !busy) smartOpen(lastPsd.file, +p.parentElement.dataset.b); });
$('boards').addEventListener('change', e => { const i = +e.target.closest('[data-b]').dataset.b; e.target.checked ? lastPsd.on.add(i) : lastPsd.on.delete(i); boardCount(); autoSoon(); });
for (const [id, all] of [['bdAll', true], ['bdNone', false]]) $(id).addEventListener('click', () => { if (!lastPsd) return; const C = [...$('boards').querySelectorAll('input')]; lastPsd.on = new Set(all ? C.map((c, i) => i) : []); C.forEach(c => { c.checked = all; }); boardCount(); });
// one design at a time: open it, find its layers, animate, render, keep the video, let its pictures go
$('bdGo').addEventListener('click', async () => {
  if (busy || !lastPsd || !lastPsd.on.size) return; flush(); const src = lastPsd, B = PsdRead.boards(src.psd), todo = [...src.on].sort((a, b) => a - b), made = [], bad = [], base = src.file.name.replace(DESIGN, ''), set = await videoSetup(true); if (!set) return;
  begin('Animating your designs'); $('pstep').hidden = false;
  for (const [n, i] of todo.entries()) {
    if (cancel) break; const name = B[i].name; $('pstep').textContent = `Design ${n + 1} of ${todo.length}: ${name}`; setRing(0, 1); $('ptxt').textContent = 'Reading its layers'; await tick();
    try { const old = psdLayers().map(l => l.asset); await openDesign(src.file, i); for (const a of old) if (!psdLayers().some(l => l.asset === a)) delete as.assets[a]; if (cancel) break; if (!psdLayers().length) throw new Error('no visible layers'); setPlaying(false); startedAt = performance.now(); const conf = await videoSetup(true), blob = await encodeVideo(conf); if (!blob) break; made.push(await keepVideo(blob, `${base} - ${name}`, conf)); }
    catch (e) { console.warn(e); bad.push(name); }
  }
  $('pstep').hidden = true; end(); hist = []; hi = -1; commit(); t = D * 0.45; await renderVault(); const note = bad.length ? ` Could not do: ${bad.join(', ')}.` : '';
  if (!made.length) { flashX(cancel ? 'Stopped.' : 'Nothing was rendered.' + note, !cancel); showTab('export'); return; }
  showDone(made, note);
});

const TYPE_ICON = { text: IC('M5 6V4h14v2M12 4v16M9 20h6'), image: IC('M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01'), shape: IC('M12 3l9 9-9 9-9-9z'), effect: UI.svg ? UI.ic('fx', 18) : '' };
const EYE_ON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>';
const EYE_OFF = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><path d="M4 20L20 4"/></svg>';
function renderLayers() {
  const ids = Anim.ids(st);
  $('layerList').classList.toggle('roles', wing === 'psd');
  $('layerList').innerHTML = ids.map(id => {
    const bi = Anim.built(id), l = bi ? null : layerById(id), on = isOn(id), im = l && l.type === 'image' && as.assets[l.asset], m = l && mergeOf(id), sub = wing !== 'psd' || !l ? '' : l.psd ? `<select class="rl" aria-label="Role"><option value="" hidden>Pick a role</option>${Object.entries(ROLES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>${m ? '<button type="button" class="lk" data-op="split">Split</button>' : ''}` : `<span>${{ text: 'Added text', shape: 'Added shape', image: 'Added picture', effect: 'Changes what is under it' }[l.type]}</span>`;
    return `<li data-id="${id}" role="option"${m ? ' class="joined"' : ''}><button type="button" class="eye${on ? '' : ' off'}" data-op="eye" aria-label="Show or hide">${on ? EYE_ON : EYE_OFF}</button><button type="button" class="pc" data-op="tick" title="Tap to pick more than one, drag to move">${im ? '<canvas width="80" height="80"></canvas>' : `<span class="ty">${bi ? IC('M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z') : TYPE_ICON[l.type] || ''}</span>`}${m ? `<b>${m.parts.length}</b>` : ''}<i>${UI.ic('tick', 14)}</i></button><span class="nm"></span>${sub ? `<span class="sub">${sub}</span>` : ''}${locked(id) ? `<em class="lk1" title="Locked">${UI.ic('lock', 13)}</em>` : ''}<button type="button" class="ib dots3" data-op="more" aria-label="More for this layer" title="More">${UI.ic('more', 18)}</button></li>`;
  }).join('') || `<li class="none">${wing === 'psd' ? 'No layers yet. Open a design and they show up here.' : 'No layers yet. Press Add to make one.'}</li>`;
  $('layerList').querySelectorAll('li[data-id]').forEach(li => { const id = li.dataset.id, nm = Anim.label(st, id), c = li.querySelector('canvas'), l = layerById(id), q = li.querySelector('.nm'), rl = li.querySelector('select'); q.textContent = q.title = nm; li.querySelector('.pc').setAttribute('aria-label', 'Add ' + nm + ' to the selection'); if (c) c.getContext('2d').drawImage(miniOf(as.assets[l.asset]), 0, 0); if (rl) { rl.value = l.role || ''; rl.title = l.roleWhy ? 'Why: ' + l.roleWhy : ''; roleSize(rl); } });
  $('lyN').textContent = ids.length; $('lyN').hidden = !ids.length; $('lyTabN').textContent = ids.length || '';
  const rm = st.removed || []; $('bRestore').hidden = !rm.length || wing === 'psd'; $('bRestore').textContent = `Bring back ${rm.length} removed layer${rm.length === 1 ? '' : 's'}`;
  document.body.classList.toggle('bare', !ids.length); if (tab === 'sound') paintSnd(); showInspector(); paintTicks(); if (wing === 'psd') renderOrder(); else { $('ordCard').hidden = true; ordTap = null; }
}
$('bRestore').addEventListener('click', () => { for (const k of st.removed || []) { st[k].on = true; st.order.push(k); } st.removed = []; syncUI(); renderLayers(); layerOptions(); dirty = true; save(); });
const minis = new WeakMap(), miniOf = img => { let c = minis.get(img); if (!c) { c = document.createElement('canvas'); c.width = c.height = 80; const k = Math.min(80 / img.width, 80 / img.height), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, (80 - img.width * k) / 2, (80 - img.height * k) / 2, img.width * k, img.height * k); minis.set(img, c); } return c; };
$('layerList').setAttribute('role', 'listbox'); $('layerList').setAttribute('aria-multiselectable', 'true'); rowClicks($('layerList')); rowDrag($('layerList'));
/* rows in either list: click, Ctrl-click, Shift-click, double-click to rename, drag to move one or many */
const rowIds = ol => [...ol.querySelectorAll('li[data-id]')].map(li => li.dataset.id);
function rowClicks(ol) {
  ol.addEventListener('click', e => {
    const li = e.target.closest('li[data-id]'); if (!li || /^(SELECT|INPUT)$/.test(e.target.tagName) || ol._moved) return; const id = li.dataset.id, op = (e.target.closest('[data-op]') || { dataset: {} }).dataset.op;
    if (op === 'eye') { const on = !isOn(id), C = chosen(); (C.length > 1 && C.includes(id) ? C : [id]).forEach(q => { (Anim.built(q) ? st[q] : layerById(q)).on = on; }); syncUI(); renderLayers(); renderSmart(); dirty = true; save(); return; }
    if (op === 'more') { const r = e.target.closest('button').getBoundingClientRect(); return layerMenu(id, { x: r.right - 236, y: r.bottom + 6 }); }
    if (op === 'split') { const n = mergeOf(id).parts.length; splitLayer(id); mergeDone(`Split back into ${n} layers`); return; }
    if (e.detail === 2 && !e.shiftKey && !e.ctrlKey && !e.metaKey && e.target.classList.contains('nm') && layerById(id)) { renameLayer(id); return; } // the row is drawn afresh by the first click, so a double-click is counted here
    chooseRow(id, op === 'tick' && !e.shiftKey && !e.ctrlKey && !e.metaKey ? { toggle: true } : e, rowIds(ol));
  });
}
// ids go in front of (above) the row `before`, or to the very back when it is null; only the listed layers change places with each other
function restack(ids, before, list) {
  const rest = list.filter(id => !ids.includes(id)), at = before ? rest.indexOf(before) : rest.length, next = [...rest.slice(0, at), ...list.filter(id => ids.includes(id)), ...rest.slice(at)]; if (next.join() === list.join()) return false;
  const back = next.slice().reverse(), slots = st.order.map((id, i) => (list.includes(id) ? i : -1)).filter(i => i >= 0); slots.forEach((i, n) => { st.order[i] = back[n]; }); inOrder(); renderSmart(); renderLayers(); layerOptions(); after(ids.length > 1 ? `Moved ${ids.length} layers` : 'Moved ' + Anim.label(st, ids[0])); return true;
}
function rowDrag(ol, own) { // own: { drop, off } for a list that is not the layer stack
  ol.addEventListener('pointerdown', e => {
    const li = e.target.closest('li[data-id]'); ol._moved = false; if (!li || e.button || (own && own.off()) || e.target.closest('select,input,[data-o],[data-op]:not([data-op=tick])') || (e.pointerType !== 'mouse' && !e.target.closest('.pc'))) return;
    const id = li.dataset.id, x0 = e.clientX, y0 = e.clientY; let ghost = null, line = null, ids = [], before = null, over = false, roll = 0, py = y0;
    const scroller = ol.closest('.lyb,.pbody');
    const begin = () => {
      const C = own ? [] : chosen(); if (!own && !(C.length > 1 && C.includes(id)) && sel !== id) pick(id); ids = C.length > 1 && C.includes(id) ? C.filter(q => rowIds(ol).includes(q)) : [id]; ol._moved = true; document.body.classList.add('lifting');
      const row = ol.querySelector(`li[data-id="${id}"]`), src = row.querySelector('.pc'), g = ghost = document.createElement('div'); g.className = 'ghost glass'; const pic = document.createElement('span'); pic.className = 'pc'; const c0 = src.querySelector('canvas'); if (c0) { const c = document.createElement('canvas'); c.width = c.height = 80; c.getContext('2d').drawImage(c0, 0, 0); pic.append(c); } else pic.append(src.querySelector('.ty').cloneNode(true)); const nm = document.createElement('b'); nm.textContent = ids.length > 1 ? `${ids.length} layers` : Anim.label(st, id); g.append(pic, nm); if (ids.length > 1) g.classList.add('stack'); document.body.append(g);
      line = document.createElement('i'); line.className = 'dropline'; ol.append(line); ol.querySelectorAll('li[data-id]').forEach(q => q.classList.toggle('lift', ids.includes(q.dataset.id)));
    };
    const place = () => { const R = [...ol.querySelectorAll('li[data-id]')], b = ol.getBoundingClientRect(); let k = R.findIndex(q => { const r = q.getBoundingClientRect(); return py < r.top + r.height / 2; }); if (k < 0) k = R.length; while (k < R.length && ids.includes(R[k].dataset.id)) k++; before = k < R.length ? R[k].dataset.id : null; const y = k < R.length ? R[k].getBoundingClientRect().top - 1 : R[R.length - 1].getBoundingClientRect().bottom + 1; line.style.top = y - b.top + ol.scrollTop + 'px'; };
    const mv = q => { if (!ghost) { if (Math.hypot(q.clientX - x0, q.clientY - y0) < 5) return; begin(); } q.preventDefault(); py = q.clientY; ghost.style.transform = `translate(${q.clientX + 12}px,${q.clientY - 22}px)`; const b = scroller.getBoundingClientRect(); over = q.clientX > b.left - 60 && q.clientX < b.right + 60; line.hidden = !over; place(); const s0 = py < b.top + 22 ? -1 : py > b.bottom - 22 ? 1 : 0; if (s0 && !roll) { const go = () => { const b2 = scroller.getBoundingClientRect(), d = py < b2.top + 22 ? -1 : py > b2.bottom - 22 ? 1 : 0; if (!d || !ghost) { roll = 0; return; } scroller.scrollTop += d * 7; place(); roll = requestAnimationFrame(go); }; roll = requestAnimationFrame(go); } };
    const stop = drop => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', no); window.removeEventListener('keydown', esc, true); cancelAnimationFrame(roll); document.body.classList.remove('lifting'); if (!ghost) return; ghost.remove(); ghost = null; line.remove(); ol.querySelectorAll('.lift').forEach(q => q.classList.remove('lift')); if (drop && over) own ? own.drop(id, before) : restack(ids, before, rowIds(ol)); setTimeout(() => { ol._moved = false; }, 0); };
    const up = () => stop(true), no = () => stop(false), esc = q => { if (q.key === 'Escape' && ghost) { q.stopPropagation(); q.preventDefault(); stop(false); } };
    window.addEventListener('pointermove', mv, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', no); window.addEventListener('keydown', esc, true);
  });
}

// inspector for the selected text / image / shape layer
const FONT_ALL = () => [...FONTS, ...customFonts];
const rng = (k, label, min, max, step, fmt) => ({ k, label, kind: 'range', min, max, step, fmt });
const NICE = { rect: 'Rectangle', burst: 'Price badge', bubble: 'Speech bubble', under: 'Underline', loop: 'Hand circle', rays: 'Pop lines', brackets: 'Corner frame', glow: 'Soft glow', streak: 'Light streak', grid: 'Grid lines', lighter: 'Add light' };
const FIC = { text: 'text', name: 'name', font: 'type', weight: 'bold', size: 'size', c1: 'drop', align: 'al', lh: 'lh', track: 'track', upper: 'caps', italic: 'ital', 'box.on': 'boxed', 'box.color': 'drop', 'box.pad': 'wide', 'box.radius': 'corner', 'stroke.on': 'ring', 'stroke.color': 'drop', 'stroke.w': 'lh', hollow: 'ring', 'extrude.on': 'cube', 'extrude.color': 'drop', 'extrude.depth': 'cube', glow: 'sun', blend: 'mixed', w: 'wide', h: 'tall', area: 'whole', much: 'size', soft: 'soft', radius: 'corner', stroke: 'ring', blur: 'soft', 'anim.start': 'here', 'anim.dur': 'clock', 'anim.stagger': 'gap', 'anim.amt': 'bolt', 'anim.outAt': 'leave', 'anim.outDur': 'clock' }, LI = f => (FIC[f.k] ? UI.ic(FIC[f.k], 16) + `<span class="bt">${f.label}</span>` : f.label);
const niceName = o => NICE[o] || o[0].toUpperCase() + o.slice(1).replace('-', ' ');
// how tall each shape sits for its width, so picking one never squashes it
const SHAPE_AR = { line: 0.03, under: 0.1, loop: 0.46, arrow: 0.66, bubble: 0.45, brackets: 0.8, tick: 0.77, heart: 0.91, streak: 0.12 }, DRAWN = new Set(['line', 'under', 'loop', 'arrow', 'rays', 'brackets', 'tick', 'cross']);
function paintShapes() { $('inspBody').querySelectorAll('[data-sh]').forEach(c => { const k = c.dataset.sh, x = c.getContext('2d'), w = 260, h = Math.max(k === 'line' || k === 'streak' ? 30 : 24, w * (SHAPE_AR[k] || 1)), z = 46 / w; x.setTransform(z, 0, 0, z, 36, 36); try { Comp.one(x, { type: 'shape', on: true, shape: k, w, h, c1: '#c8f135', c2: k === 'glow' || k === 'streak' ? '#c8f135' : '#8fbf1a', radius: k === 'grid' ? 65 : 44, stroke: DRAWN.has(k) ? 26 : k === 'grid' ? 12 : 0, blur: 0, blend: 'normal', x: 0, y: 0, xf: { s: 1, r: 0, o: 1 } }, { x: 0, y: 0, s: 1, r: 0, o: 1 }, 2, z, as, 3, { W: 1080, H: 1350 }, null, null); } catch (e) { console.warn(e); } }); }
function reshape(l, k) { const was = l.shape, a = SHAPE_AR[k]; if (a) l.h = Math.max(k === 'line' || k === 'streak' ? 12 : 10, Math.round(l.w * a)); else if (SHAPE_AR[was]) l.h = l.w; if (DRAWN.has(k)) { if (l.stroke < 4) l.stroke = 13; } else if (DRAWN.has(was)) l.stroke = k === 'grid' ? 2 : 0; if (k === 'grid' && l.radius < 20) l.radius = 60; }
function fieldsFor(l) {
  const common = [{ k: 'name', label: 'Name', kind: 'text' }];
  if (l.type === 'text') return [{ k: 'text', label: 'Words', kind: 'area' }, { k: 'font', label: 'Font', kind: 'font' },
    { k: 'weight', label: 'Weight', kind: 'chips', opts: [400, 600, 700, 800, 900], num: true },
    rng('size', 'Size', 20, 420, 1, v => v + ' px'), { k: 'c1', label: 'Colours', kind: 'colors', k2: 'c2' },
    { k: 'align', label: 'Align', kind: 'chips', opts: ['left', 'center', 'right'], labels: { left: 'Left', center: 'Centre', right: 'Right' }, icons: { left: 'al', center: 'ac', right: 'ar' } },
    rng('lh', 'Line spacing', 0.7, 1.6, 0.01, v => v.toFixed(2)), rng('track', 'Tracking', -0.1, 0.5, 0.005, v => (v * 100).toFixed(1) + '%'),
    { k: 'upper', label: 'All caps', kind: 'check' }, { k: 'italic', label: 'Italic', kind: 'check' },
    { k: 'box.on', label: 'Box behind', kind: 'check' }, ...(l.box.on ? [{ k: 'box.color', label: 'Box colour', kind: 'color' }, rng('box.pad', 'Box padding', 0, 0.8, 0.01, v => Math.round(v * 100) + '%'), rng('box.radius', 'Box corners', 0, 1, 0.01, v => Math.round(v * 100) + '%')] : []),
    { k: 'stroke.on', label: 'Outline', kind: 'check' }, ...(l.stroke.on ? [...(l.hollow ? [] : [{ k: 'stroke.color', label: 'Outline colour', kind: 'color' }]), rng('stroke.w', 'Outline width', 0.005, 0.12, 0.001, v => (v * 100).toFixed(1) + '%'), { k: 'hollow', label: 'Outline only', kind: 'check' }] : []),
    { k: 'extrude.on', label: '3D depth', kind: 'check' }, ...(l.extrude.on ? [{ k: 'extrude.color', label: 'Depth colour', kind: 'color' }, rng('extrude.depth', 'Depth', 0.01, 0.2, 0.005, v => Math.round(v * 100) + '%')] : []),
    { k: 'glow', label: 'Neon glow', kind: 'check' }];
  const blend = { k: 'blend', label: 'Blend', kind: 'select', opts: ['normal', 'screen', 'lighter', 'multiply', 'overlay', 'soft-light'] };
  if (l.type === 'effect') return [...common, { k: 'area', label: 'Works on', kind: 'select', opts: Object.keys(Fx.AREAS), labels: Fx.AREAS }, ...(l.area && l.area !== 'all' ? [rng('much', 'How far in', 5, 100, 1, v => v + '%'), rng('soft', 'Softness', 0, 100, 1, v => v + '%')] : [])];
  if (l.type === 'image') return [...common, rng('w', 'Width', 20, 4000, 1, v => v + ' px'), blend, { k: '_fit', label: 'Fill the canvas', kind: 'button' }, { k: '_replace', label: 'Replace image', kind: 'file' }];
  return [...common, { k: 'shape', label: 'Shape', kind: 'shapes', opts: ['rect', 'circle', 'burst', 'bubble', 'heart', 'star', 'line', 'under', 'loop', 'arrow', 'rays', 'brackets', 'tick', 'cross', 'glow', 'blob', 'streak', 'grid'] },
    rng('w', 'Width', 10, 3000, 1, v => v + ' px'), rng('h', 'Height', 10, 3000, 1, v => v + ' px'), { k: 'c1', label: 'Colours', kind: 'colors', k2: 'c2' },
    rng('radius', 'Corner / cell', 0, 600, 1, v => v + ''), rng('stroke', 'Outline', 0, 60, 1, v => v ? v + ' px' : 'Filled'), rng('blur', 'Softness', 0, 200, 1, v => v + ''), blend];
}
const gp = (o, k) => k.split('.').reduce((a, x) => a && a[x], o);
const spP = (o, k, v) => { const ks = k.split('.'), l = ks.pop(); ks.reduce((a, x) => a[x], o)[l] = v; };
const HOME = { head: ['text', 'Edit the headline'], logo: ['brand', 'Change the logo'], handle: ['brand', 'Edit the handle pill'], pill: ['brand', 'Edit the engagement pill'], ring: ['scene', 'Flyer size and paper'] };
$('prGo').addEventListener('click', () => { const q = HOME[curL]; if (!q) return; showTab(q[0]); if (curL === 'head') showText('style'); });
function showInspector() {
  { const n = $('prName'), on = st.order.includes(curL); n.hidden = !on; if (on) n.textContent = n.title = chosen().length > 1 ? chosen().length + ' layers' : Anim.label(st, curL); }
  $('prLink').hidden = !HOME[curL]; if (HOME[curL]) $('prGo').textContent = HOME[curL][1];
  const id = sel && !Anim.built(sel) ? sel : (!Anim.built(curL) ? curL : null), l = id ? layerById(id) : null;
  $('insp').hidden = !l; renderEf(l);
  if (!l) return; if (l.type === 'text') fixText(l); const home = document.body.classList.contains('wide') ? $('prSlot') : l.type === 'text' ? $('txSlot') : tab === 'layers' ? $('p-layers') : $('prSlot'); if ($('insp').parentElement !== home) { home.append($('insp')); home.append($('efCard')); }
  if ($('insp').dataset.id === id && $('insp').dataset.n === String(fieldsFor(l).length)) { fillInspector(l); return; }
  $('insp').dataset.id = id; $('insp').dataset.n = String(fieldsFor(l).length);
  UI.title($('inspTitle'), { text: 'Words and type', image: 'Image', shape: 'Shape', effect: 'Effect layer' }[l.type]);
  $('inspBody').innerHTML = fieldsFor(l).map((f, i) => {
    const fid = 'f' + i;
    if (f.kind === 'area') return `<label class="fl" for="${fid}">${f.label}</label><textarea id="${fid}" data-k="${f.k}" rows="2"></textarea>`;
    if (f.kind === 'text') return `<div class="row"><label for="${fid}">${LI(f)}</label><input type="text" id="${fid}" data-k="${f.k}" maxlength="60"></div>`;
    if (f.kind === 'font') return `<div class="row"><label for="${fid}">${LI(f)}</label><select id="${fid}" data-k="${f.k}">${FONT_ALL().map(() => '<option></option>').join('')}</select></div>`;
    if (f.kind === 'select') return `<div class="row"><label for="${fid}">${LI(f)}</label><select id="${fid}" data-k="${f.k}">${f.opts.map(o => `<option value="${o}">${(f.labels && f.labels[o]) || niceName(o)}</option>`).join('')}</select></div>`;
    if (f.kind === 'range') return `<div class="row"><label for="${fid}">${LI(f)}</label><div class="rng"><input type="range" id="${fid}" data-k="${f.k}" data-num="1" min="${f.min}" max="${f.max}" step="${f.step}"><span class="val" id="${fid}v"></span></div></div>`;
    if (f.kind === 'check') return `<div class="row check"><label for="${fid}">${LI(f)}</label><span class="sw"><input type="checkbox" id="${fid}" data-k="${f.k}"><i></i></span></div>`;
    if (f.kind === 'color') return `<div class="row"><label for="${fid}">${LI(f)}</label><input type="color" id="${fid}" data-k="${f.k}"></div>`;
    if (f.kind === 'colors') return `<div class="row"><span>${LI(f)}</span><div class="duo"><input type="color" id="${fid}" data-k="${f.k}" aria-label="Start colour"><input type="color" id="${fid}b" data-k="${f.k2}" aria-label="End colour"></div></div>`;
    if (f.kind === 'chips') return `<div class="row sg"><span>${LI(f)}</span><div class="seg" data-k="${f.k}" data-num="${f.num ? 1 : ''}">${f.opts.map(o => (f.icons ? `<button type="button" data-v="${o}" title="${f.labels[o]}" aria-label="${f.labels[o]}">${UI.ic(f.icons[o], 16)}</button>` : `<button type="button" data-v="${o}"${f.k === 'weight' ? ` style="font-weight:${o}"` : ''}>${(f.labels && f.labels[o]) || o}</button>`)).join('')}</div></div>`;
    if (f.kind === 'shapes') return `<div class="shhead"><span class="fl">${f.label}</span><b id="shName"></b></div><div class="shapes" data-k="${f.k}" role="group" aria-label="${f.label}">${f.opts.map(o => `<button type="button" data-v="${o}" title="${niceName(o)}" aria-label="${niceName(o)}"><canvas width="72" height="72" data-sh="${o}"></canvas></button>`).join('')}</div>`;
    if (f.kind === 'presets') return `<span class="fl">${f.label}</span><div class="presets" data-k="${f.k}">${Object.entries(TextFX.IN).map(([k, p]) => `<button type="button" data-v="${k}">${p.label}</button>`).join('')}</div>`;
    if (f.kind === 'button') return `<button class="btn sm" type="button" data-act="${f.k}">${f.label}</button>`;
    if (f.kind === 'file') return `<div class="file"><button class="btn sm" type="button">${f.label}</button><input type="file" accept="image/*" data-act="${f.k}" aria-label="${f.label}"></div>`;
    return '';
  }).join('');
  const fonts = $('inspBody').querySelector('select[data-k="font"]');
  if (fonts) FONT_ALL().forEach((f, i) => { fonts.options[i].value = f; fonts.options[i].textContent = f; });
  if (l.type === 'shape') paintShapes(); fillInspector(l);
}
function fillInspector(l) {
  if ($('shName')) $('shName').textContent = niceName(l.shape || 'rect');
  const ae = document.activeElement, fs = fieldsFor(l);
  $('inspBody').querySelectorAll('[data-k]').forEach(el => {
    const k = el.dataset.k, v = gp(l, k);
    if (el.classList.contains('seg') || el.classList.contains('presets') || el.classList.contains('shapes')) { [...el.children].forEach(b => { const on = String(v) === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); return; }
    if (el === ae) return;
    if (el.type === 'checkbox') el.checked = !!v; else el.value = v === undefined ? '' : String(v);
    const f = fs.find(x => x.k === k);
    if (f && f.kind === 'range') { if (f.k.startsWith('anim.')) el.max = String(Math.max(1, D)); const out = $(el.id + 'v'); if (out) out.textContent = f.fmt(+el.value); }
  });
}
function inspChange(el, value) {
  const id = $('insp').dataset.id, l = layerById(id); if (!l) return;
  if (el.dataset.k === 'shape') reshape(l, value); const k = el.dataset.k, wide = l.type === 'text' && l.align !== 'center' && /^(text|size|font|weight|track|upper|italic)$/.test(k), w0 = wide ? textW(l) : 0;
  spP(l, k, value); if (wide) { const dx = (textW(l) - w0) / 2 * (l.align === 'left' ? 1 : -1); l.x += dx; (st.anim[l.id] || []).forEach(q => { q.x += dx; }); } // the edge the text lines up on stays put
  if (k === 'area') showInspector(); if (k === 'hollow' || k.endsWith('.on') || k === 'glow') { showInspector(); if (l.type === 'text') renderLookTiles(l); } if (k === 'text' && $('txPick').selectedOptions[0]) $('txPick').selectedOptions[0].textContent = (value || 'Text').replace(/\n/g, ' ').slice(0, 42);
  if (k === 'name') { delete l.auto; layerOptions(); $('layerList').querySelectorAll('li').forEach(li => { if (li.dataset.id === id) li.querySelector('.nm').textContent = l.name; }); }
  if (k === 'font' || k === 'weight') document.fonts && document.fonts.load(`${l.weight} 100px "${l.font}"`).then(() => { dirty = true; }, () => {});
  if (k === 'anim.in') { t = Math.max(0, l.anim.start - 0.15); setPlaying(true); }
  fillInspector(l); dirty = true; save();
}
/* ---- effects on a layer: a list you add to, like layer styles, and the effect layer that changes everything under it ---- */
const EFIC = { size: 'size', angle: 'turn', follow: 'wind', l: 'left', r: 'right', t: 'up', b: 'down', c: 'drop', c2: 'drop', op: 'half', dist: 'gap', hue: 'mixed', sat: 'drop', warm: 'sun', ct: 'half' }, efShut = new Set();
const efOf = () => { const id = sel && !Anim.built(sel) ? sel : !Anim.built(curL) ? curL : null; return id ? layerById(id) : null; };
function effectLayer() { const F = Comp.FMT[st.fmt]; addLayer({ id: uid('L'), type: 'effect', name: 'Effect layer', on: true, x: F.W / 2, y: F.H / 2, w: F.W, h: F.H, xf: XF1(), area: 'all', much: 45, soft: 60, efx: [] }); showInspector(); after(); if (!document.body.classList.contains('wide')) editLayer(curL); setTimeout(() => openEf(), 80); }
function renderEf(l) {
  const C = $('efCard'), one = l && ticks.size < 2; C.hidden = !one; if (!one) return; if (C.offsetParent) renderLooks(l); const L = l.efx || [], key = l.id + JSON.stringify(L.map(e => [e.k, e.on, e.when, e.follow])) + [...efShut].join();
  if (C.dataset.key !== key) {
    C.dataset.key = key; C.dataset.id = l.id;
    $('efList').innerHTML = L.map((e, i) => { const T = Fx.LIST[e.k]; if (!T) return ''; const shut = efShut.has(l.id + e.k + i), id = n => `ef${i}${n}`, ic = (n, t) => UI.ic(EFIC[n] || 'size', 16) + `<span class="bt">${t}</span>`;
      return `<div class="ef${e.on === false ? ' off' : ''}${shut ? ' shut' : ''}" data-i="${i}"><div class="efh"><button type="button" class="ib" data-e="eye" aria-pressed="${e.on !== false}" aria-label="${e.on === false ? 'Turn on' : 'Turn off'} ${T.n}" title="${e.on === false ? 'Turn on' : 'Turn off'}">${UI.ic(e.on === false ? 'off' : 'eye', 17)}</button><button type="button" class="efn" data-e="fold" aria-expanded="${!shut}">${T.n}${UI.ic('down2', 14)}</button><button type="button" class="ib" data-e="bin" aria-label="Remove ${T.n}" title="Remove">${UI.ic('bin', 17)}</button></div><div class="efb"${shut ? ' hidden' : ''}>${T.f.map(([k, n, a, b, s, , , kind]) => { if (e.k === 'motion' && k === 'angle' && e.follow) return ''; if (kind === 'check') return `<div class="row check"><label for="${id(k)}">${ic(k, n)}</label><span class="sw"><input type="checkbox" id="${id(k)}" data-f="${k}"><i></i></span></div>`; if (kind === 'color') return `<div class="row"><label for="${id(k)}">${ic(k, n)}</label><input type="color" id="${id(k)}" data-f="${k}"></div>`; return `<div class="row"><label for="${id(k)}">${ic(k, n)}</label><div class="rng"><input type="range" id="${id(k)}" data-f="${k}" min="${a}" max="${b}" step="${s}"><span class="val" id="${id(k)}v"></span></div></div>`; }).join('')}${T.main.length ? `<div class="row"><label for="${id('w')}">${UI.ic('clock', 16)}<span class="bt">When</span></label><select id="${id('w')}" data-f="when">${Object.entries(Fx.WHEN).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div>${e.when && e.when !== 'always' ? `<div class="row"><label for="${id('d')}">${UI.ic('gap', 16)}<span class="bt">Over</span></label><div class="rng"><input type="range" id="${id('d')}" data-f="dur" min="0.1" max="5" step="0.1"><span class="val" id="${id('d')}v"></span></div></div>` : ''}` : ''}</div></div>`; }).join('');
    $('efNone').hidden = L.length > 0; $('efNone').textContent = l.type === 'effect' ? 'Pick an effect and it changes everything under this layer. Drag the layer up or down in the list to choose what it reaches.' : 'Pick a ready look, or add any effect to this layer only.';
  }
  L.forEach((e, i) => { const T = Fx.LIST[e.k]; if (!T) return; for (const [k, , , , , , show, kind] of T.f) { const el = $(`ef${i}${k}`); if (!el) continue; if (kind === 'check') el.checked = !!e[k]; else if (el !== document.activeElement || el.type === 'range') el.value = e[k]; const v = $(`ef${i}${k}v`); if (v && show) v.textContent = show(e[k]); } const w = $(`ef${i}w`), d = $(`ef${i}d`); if (w) w.value = e.when || 'always'; if (d) { d.value = e.dur || 1; $(`ef${i}dv`).textContent = (+(e.dur || 1)).toFixed(1) + ' s'; } });
}
function efDone(l, quick) { renderEf(l); dirty = true; if (!quick) renderLayers(); save(); }
$('efList').addEventListener('input', e => { const f = e.target.dataset.f, l = layerById($('efCard').dataset.id); if (!f || !l) return; const q = l.efx[+e.target.closest('.ef').dataset.i], el = e.target; q[f] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value; if (f === 'follow' && q.follow && !hasMove(l.id)) UI.toast('It streaks once this layer has an animation'); if ((f === 'when' || f === 'dur') && q.when !== 'always') { const sp = Comp.span(st, l, D); t = Math.max(0, q.when === 'out' ? sp[1] - (q.dur || 1) - 0.2 : sp[0]); setPlaying(true); } efDone(l, true); });
$('efList').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (!b) return; const l = layerById($('efCard').dataset.id), i = +b.closest('.ef').dataset.i, q = l && l.efx[i]; if (!q) return; if (b.dataset.e === 'eye') q.on = q.on === false; else if (b.dataset.e === 'fold') { const k = l.id + q.k + i; efShut.has(k) ? efShut.delete(k) : efShut.add(k); renderEf(l); return; } else { l.efx.splice(i, 1); after(Fx.LIST[q.k].n + ' removed'); } efDone(l); });
function openEf() {
  const l = efOf(); if (!l || busy) return; const K = Object.keys(Fx.LIST).filter(k => l.type === 'effect' ? Fx.LIST[k].all : true);
  $('efPop').querySelector('.efg').innerHTML = Object.entries(Fx.GROUPS).map(([g, n]) => { const G = K.filter(k => Fx.LIST[k].g === g); return G.length ? `<h4>${n}</h4>` + G.map(k => `<button type="button" data-k="${k}" title="${Fx.LIST[k].s}"><canvas width="150" height="112"></canvas><b>${Fx.LIST[k].n}</b></button>`).join('') : ''; }).join('');
  const now = document.createElement('canvas'); if (l.type === 'effect') { const F = Comp.FMT[st.fmt], z = Math.max(150 / F.W, 112 / F.H); now.width = Math.ceil(F.W * z); now.height = Math.ceil(F.H * z); renderTo(now.getContext('2d'), t, { bg: true, ring: true, text: true, snow: true }, { aa: 1 }); }
  const pic = fxPic(l), draw = (x, w, h) => { x.imageSmoothingQuality = 'high'; if (l.type === 'effect') x.drawImage(now, (w - now.width) / 2, (h - now.height) / 2); else pic(x, w, h); };
  UI.pop($('efPop'), $('efAdd')); $('efPop').querySelectorAll('[data-k]').forEach(b => { try { Fx.sample(b.querySelector('canvas'), b.dataset.k, draw); } catch (e) { console.warn(e); } });
}
$('efAdd').addEventListener('click', openEf);
$('efPop').addEventListener('click', e => { const b = e.target.closest('[data-k]'), l = efOf(); if (!b || !l) return; UI.close(); addFx(b.dataset.k); });
function addFx(k) {
  const l = efOf(); if (!l) return; (l.efx = l.efx || []).push(Fx.start(k)); const q = l.efx[l.efx.length - 1]; if (k === 'neon') q.fill = l.type !== 'image' || /text|headline|logo|sticker/.test(l.role || ''); if (k === 'motion' && l.type !== 'effect' && hasMove(l.id)) q.follow = true; if (l.type === 'effect' && l.name === 'Effect layer') l.name = Fx.LIST[k].n;
  showInspector(); efDone(l); after(Fx.LIST[k].n + ' added'); const n = $('efList').lastElementChild; if (n) n.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
$('inspBody').addEventListener('input', e => {
  const el = e.target; if (!el.dataset.k) return;
  inspChange(el, el.type === 'checkbox' ? el.checked : el.dataset.num ? +el.value : el.value);
});
$('inspBody').addEventListener('change', e => { const el = e.target; if (el.tagName === 'SELECT' && el.dataset.k) inspChange(el, el.value); });
$('inspBody').addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'), grp = b && b.parentElement;
  if (b && grp.dataset.k) { inspChange(grp, grp.dataset.num ? +b.dataset.v : b.dataset.v); return; }
  const act = e.target.closest('button[data-act]');
  if (act && act.dataset.act === '_fit') {
    const l = layerById($('insp').dataset.id), img = l && as.assets[l.asset], F = Comp.FMT[st.fmt]; if (!img) return;
    l.w = Math.max(F.W, F.H * img.width / img.height); Anim.setValue(st, l.id, Widgets.snap(t), { x: F.W / 2, y: F.H / 2 }); fillInspector(l); dirty = true; save();
  }
});
$('inspBody').addEventListener('change', async e => {
  const el = e.target; if (el.dataset.act !== '_replace' || !el.files[0]) return;
  const l = layerById($('insp').dataset.id); if (!l) return;
  try { const bmp = await createImageBitmap(el.files[0]); l.asset = newAsset(bmp); dirty = true; save(); } catch (er) { layerMsg('That image could not be read.'); }
  el.value = '';
});

/* ---------- right-click: everything you can do with the thing under the pointer ---------- */
const locked = id => (st.locks || []).includes(id), isOn = id => (Anim.built(id) ? st[id] : layerById(id) || {}).on !== false;
const after = msg => { dirty = true; save(); if (msg) UI.toast(msg, { label: 'Undo', run: undo }); };
function setOn(id, on) { const o = Anim.built(id) ? st[id] : layerById(id); if (!o) return; o.on = on; syncUI(); renderLayers(); dirty = true; save(); }
function setLock(id, on) { st.locks = (st.locks || []).filter(q => q !== id); if (on) { st.locks.push(id); if (hover === id) hover = null; } renderLayers(); after(on ? 'Locked. It stays put on the preview' : 'Unlocked'); }
function solo(id) { if (st.solo) { const S = st.solo; delete st.solo; for (const q of S.was) { const o = Anim.built(q) ? st[q] : layerById(q); if (o) o.on = true; } if (S.id === id || !id) { syncUI(); renderLayers(); after('Everything is showing again'); return; } } const was = Anim.ids(st).filter(q => q !== id && isOn(q)); st.solo = { id, was }; for (const q of was) (Anim.built(q) ? st[q] : layerById(q)).on = false; const me = Anim.built(id) ? st[id] : layerById(id); me.on = true; syncUI(); renderLayers(); after('Only this layer is showing'); }
function renameLayer(id) { // the name turns into a box, on the timeline or in the layer list
  const l = layerById(id); if (!l) return; const li = $('layerList').querySelector(`li[data-id="${id}"] .nm`), inList = li && li.offsetParent, r = inList ? null : tlW && tlW.rect(id), i = document.createElement('input'); i.type = 'text'; i.className = 'rename'; i.value = l.name; i.maxLength = 60; i.setAttribute('aria-label', 'Layer name'); let done = false;
  const end = keep => { if (done) return; done = true; const v = i.value.trim(); i.remove(); if (li && inList) li.hidden = false; if (keep && v && v !== l.name) { l.name = v; delete l.auto; const m = mergeOf(id); if (m) m.name = v; layerOptions(); renderLayers(); if (l.psd) renderSmart(); dirty = true; save(); } };
  i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') end(true); if (e.key === 'Escape') end(false); }); i.addEventListener('blur', () => end(true)); i.addEventListener('click', e => e.stopPropagation());
  if (inList) { li.scrollIntoView({ block: 'nearest' }); li.hidden = true; li.after(i); i.addEventListener('dblclick', e => e.stopPropagation()); } else if (r) { Object.assign(i.style, { position: 'absolute', left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); $('tl').parentElement.append(i); } else return; i.focus(); i.select();
}
function editLayer(id) { // straight to the place where this layer is changed
  curL = sel = id; selKey = -1; const l = layerById(id); dirty = true; if (HOME[id]) { showTab(HOME[id][0]); if (id === 'head') showText('style'); return; } if (!l) return;
  if (l.type === 'text') { showTab('text'); showText('style'); } else if (!document.body.classList.contains('wide')) showTab(mobile() ? 'layers' : 'anim'); renderLayers(); animPanel(); UI.reveal($('insp')); $('insp').scrollIntoView({ block: 'nearest' });
}
function animateLayer(id) { curL = sel = id; selKey = -1; const l = layerById(id); renderLayers(); if (l && l.type === 'text') { showTab('text'); showText('move'); UI.reveal($('txLib')); return; } layerOptions(); showTab('anim'); renderFX(); UI.reveal($('fxCard')); $('fxCard').scrollIntoView({ block: 'start', behavior: 'smooth' }); dirty = true; }
const pickFile = (accept, f) => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.addEventListener('change', () => { if (i.files[0]) f(i.files[0]); }); i.click(); };
const swapImage = id => pickFile('image/*,.svg', async f => { const l = layerById(id); if (!l) return; try { l.asset = newAsset(await pictureOf(f)); renderSmart(); showInspector(); if ($('fxGrid').dataset.key) renderFX(); after('Picture replaced'); } catch (e) { UI.toast('That picture could not be read'); } });

/* copies: a whole layer, or only the way it moves */
let copied = null, moved = null;
const deep = v => JSON.parse(JSON.stringify(v));
function shiftKeys(ks, dx, dy) { return deep(ks).map(k => ({ ...k, x: k.x + dx, y: k.y + dy })); }
function addCopy(l, ks, at, below) { const c = deep(l); c.id = uid('L'); delete c.grp; const dx = at ? at.x - l.x : 36, dy = at ? at.y - l.y : 36; c.x += dx; c.y += dy; st.layers.push(c); const i = below ? st.order.indexOf(below) + 1 : st.order.length; st.order.splice(i || st.order.length, 0, c.id); if (ks && ks.length) st.anim[c.id] = shiftKeys(ks, dx, dy); sel = curL = c.id; selKey = -1; renderLayers(); layerOptions(); if (c.role) renderSmart(); return c; }
let copyAt = 0;
function copyLayer(id) { copyAt = Date.now(); const l = layerById(id); if (!l) return; copied = { l: deep(l), ks: deep(Anim.keys(st, id)) }; UI.toast('Copied ' + l.name); }
function pasteLayer(at) { if (!copied) return; if (copied.l.type === 'image' && !as.assets[copied.l.asset]) { UI.toast('That picture is no longer here'); return; } addCopy(copied.l, copied.ks, at); after('Pasted'); }
function headToText(keep) { // the headline as ordinary text layers in the same place
  const h = st.head, L = h.lines.filter(q => q.text.trim()), grp = L.length > 1 ? uid('G') : null, off = keep ? 60 : 0; if (!L.length) return null; let first = null;
  L.forEach((q, i) => { const l = fixText(textLayer({ name: q.text.slice(0, 24), text: q.text, font: h.font, weight: h.weight, size: h.size, track: h.track, c1: q.c1, c2: q.c2, align: 'center', anim: { in: 'softWords', start: +(0.1 + i * 0.22).toFixed(2), dur: 0.8, stagger: 0.09 } })), w = textW(l); l.x = (h.align === 'left' ? h.x + w / 2 : h.align === 'right' ? h.x - w / 2 : h.x) + off; l.y = h.y + h.size * 0.475 + i * h.size * h.lh + off; if (grp) l.grp = grp; st.layers.push(l); st.order.push(l.id); first = first || l; });
  if (!keep) h.on = false; curL = sel = first.id; selKey = -1; syncUI(); renderLayers(); layerOptions(); dirty = true; save(); return first;
}
const canDup = id => !Anim.built(id) || id === 'head' || (id === 'logo' && !!as.logo);
function dupAny(id) {
  if (id === 'head') { headToText(true); after('Headline copied as text layers'); return; }
  if (id === 'logo') { if (!as.logo || !boxes.logo) return; const v = Anim.at(st, 'logo', t), b = boxes.logo, l = imageLayer(newAsset(as.logo), as.logo, { name: 'Logo copy', x: b.x + b.w / 2, y: b.y + b.h / 2, w: st.logo.h * as.logo.width / as.logo.height, xf: deep(st.xf.logo), ...(st.logo.mo ? { mo: deep(st.logo.mo) } : {}) }); addCopy(l, Anim.keys(st, 'logo').map(k => ({ ...k, x: k.x - v.x + l.x, y: k.y - v.y + l.y })), null, 'logo'); after('Duplicated Logo'); return; }
  const l = layerById(id); if (!l) return; duplicateLayer(id); after('Duplicated ' + l.name);
}
const restAt = id => { const ks = Anim.keys(st, id), i = ks.length ? Math.min(D, Math.max(...ks.filter(k => !k.fo).map(k => k.t), 0)) : t; return Anim.at(st, id, Math.min(D * 0.5, i)); };
function copyMove(id) { const l = layerById(id), h = moHost(id); moved = { ks: deep(Anim.keys(st, id)), at: restAt(id), text: l && l.type === 'text' ? deep(l.anim) : null, mo: h && h.mo ? deep(h.mo) : null, fx: (h || l || {}).fx ? deep((h || l).fx) : null }; UI.toast('Animation copied. Paste it on another layer'); }
function pasteMove(id) {
  if (!moved) return; const l = layerById(id), h = moHost(id), v = restAt(id), z = v.s / (moved.at.s || 1); if (moved.ks.length) st.anim[id] = deep(moved.ks).map(k => ({ ...k, x: k.x - moved.at.x + v.x, y: k.y - moved.at.y + v.y, s: k.s * z, r: k.r - moved.at.r + v.r })); else delete st.anim[id];
  if (h) { if (moved.mo) h.mo = deep(moved.mo); else delete h.mo; } const own = h || l; if (own) { if (moved.fx) own.fx = deep(moved.fx); else delete own.fx; } if (l && l.type === 'text' && moved.text) l.anim = deep(moved.text);
  sel = curL = id; selKey = -1; t = 0; setPlaying(true); renderLayers(); if ($('fxGrid').dataset.key) renderFX(); after('Animation pasted');
}
function startsHere(id, quiet) { // the whole entrance moves so that it begins at the playhead
  const l = layerById(id), T0 = Widgets.snap(t), ks = Anim.keys(st, id).filter(k => !k.fo); let done = false;
  if (ks.length > 1 && ks[ks.length - 1].t - ks[0].t < D * 0.92) { const dt = Math.min(T0 - ks[0].t, D - ks[ks.length - 1].t); ks.forEach(k => { k.t = Widgets.snap(k.t + dt); }); Anim.sort(st, id); done = true; }
  if (l && l.type === 'text' && l.anim.in !== 'none') { const d0 = T0 - l.anim.start; l.anim.start = T0; if (l.anim.out !== 'none') l.anim.outAt = Math.min(D - 0.2, Math.max(T0 + 0.6, l.anim.outAt + Math.max(0, d0))); done = true; }
  if (quiet) return; if (!done) { UI.toast('Give it an entrance first'); return; } selKey = -1; t = Math.max(0, T0 - 0.3); setPlaying(true); if (tab === 'text') showText(); after('Starts at ' + T0.toFixed(1) + ' s');
}
const hasMove = id => Anim.keys(st, id).length > 0 || !!(moHost(id) || {}).mo;
function layerPic(id) { const a = moPic(id); if (!a || !a.width) return null; const c = document.createElement('canvas'); c.width = c.height = 52; const k = Math.min(48 / a.width, 48 / a.height), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(a, 26 - a.width * k / 2, 26 - a.height * k / 2, a.width * k, a.height * k); return c; }
const below = id => { for (let i = st.order.indexOf(id) - 1; i >= 0; i--) { const l = layerById(st.order[i]); if (l && l.type === 'image' && l.psd) return l.id; } return null; };
// every layer that is chosen, at once
function shiftAll(ids, dx, dy) { for (const id of ids) { const l = layerById(id); if (l) moveMate({ l, x: l.x, y: l.y, k: (st.anim[id] || []).map(z => [z.x, z.y]) }, dx, dy); else if (Anim.built(id)) { st[id].x += dx; st[id].y += dy; (st.anim[id] || []).forEach(z => { z.x += dx; z.y += dy; }); } } }
function deleteMany(ids) { ids.forEach(deleteLayer); pick(null); renderSmart(); after(`Deleted ${ids.length} layers`); }
function dupMany(ids) { const made = [], top = Math.max(...ids.map(id => st.order.indexOf(id))), list = ids.slice().reverse().filter(id => layerById(id)); let i = top + 1; for (const id of list) { const c = deep(layerById(id)); c.id = uid('L'); c.x += 30; c.y += 30; delete c.grp; st.layers.push(c); st.order.splice(i++, 0, c.id); if (st.anim[id]) st.anim[c.id] = shiftKeys(st.anim[id], 30, 30); made.push(c.id); } if (!made.length) return; ticks.clear(); made.forEach(id => ticks.add(id)); sel = curL = anchor = made[made.length - 1]; selKey = -1; inOrder(); renderSmart(); renderLayers(); layerOptions(); after(`Duplicated ${made.length} layers`); }
function stackMany(ids, how) { // front, back, or one step past the next layer that is not chosen
  const has = id => ids.includes(id), own = st.order.filter(has), rest = st.order.filter(id => !has(id)); if (how === 'front') st.order = [...rest, ...own]; else if (how === 'back') st.order = [...own, ...rest];
  else { const at = st.order.map((id, i) => (has(id) ? i : -1)).filter(i => i >= 0), n = how > 0 ? st.order.slice(Math.max(...at) + 1).find(id => !has(id)) : st.order.slice(0, Math.min(...at)).reverse().find(id => !has(id)), k = n ? rest.indexOf(n) + (how > 0 ? 1 : 0) : how > 0 ? rest.length : 0; st.order = [...rest.slice(0, k), ...own, ...rest.slice(k)]; }
  inOrder(); renderSmart(); renderLayers(); layerOptions(); after();
}
function manyMenu(ids, at) {
  const L = ids.map(layerById).filter(Boolean), on = ids.some(isOn), lk = ids.every(locked), ok = canJoin(ids);
  UI.menu([
    ok && { label: `Merge ${ids.length} layers`, icon: 'merge', key: 'Ctrl E', run: () => joinChosen() }, ok && '-',
    L.length && { label: 'Duplicate', icon: 'clone', key: 'Ctrl D', run: () => dupMany(ids) }, { label: 'Start at the playhead', icon: 'here', run: () => { ids.forEach(id => startsHere(id, true)); selKey = -1; t = Math.max(0, Widgets.snap(t) - 0.3); setPlaying(true); after('They start together'); } },
    { label: 'Remove animation', icon: 'none', off: !ids.some(hasMove), run: () => { ids.forEach(id => { delete st.anim[id]; const h = moHost(id); if (h) { delete h.mo; delete h.fx; } }); renderLayers(); after('Animation removed'); } }, '-',
    { label: 'Order', row: [{ label: 'To the front', icon: 'front', run: () => stackMany(ids, 'front') }, { label: 'Forward', icon: 'up', run: () => stackMany(ids, 1) }, { label: 'Backward', icon: 'down', run: () => stackMany(ids, -1) }, { label: 'To the back', icon: 'back', run: () => stackMany(ids, 'back') }] },
    { label: on ? 'Hide' : 'Show', icon: on ? 'off' : 'eye', run: () => { ids.forEach(id => { (Anim.built(id) ? st[id] : layerById(id)).on = !on; }); syncUI(); renderLayers(); renderSmart(); dirty = true; save(); } }, { label: lk ? 'Unlock' : 'Lock', icon: lk ? 'unlock' : 'lock', run: () => { st.locks = (st.locks || []).filter(q => !ids.includes(q)); if (!lk) st.locks.push(...ids); renderLayers(); after(lk ? 'Unlocked' : 'Locked'); } }, '-',
    { label: `Delete ${ids.length} layers`, icon: 'bin', key: 'Del', danger: true, run: () => deleteMany(ids) },
  ], at, { title: `${ids.length} layers` });
}
function layerMenu(id, at) {
  if (ticks.size > 1 && chosen().includes(id)) return manyMenu(chosen(), at);
  const l = layerById(id), bi = Anim.built(id); if (!l && !bi) return; if (curL !== id || sel !== id) { pick(id); selKey = -1; } const tx = editable(id), i = st.order.indexOf(id), n = st.order.length, mv = hasMove(id), on = isOn(id), lk = locked(id);
  UI.menu([
    tx && { label: 'Edit words', icon: 'text', key: 'Double-click', run: () => { if (!on) setOn(id, true); editText(id); } },
    { label: bi ? HOME[id][1] : tx ? 'Edit font and look' : l.type === 'image' ? 'Edit image' : l.type === 'effect' ? 'Edit its effects' : 'Edit shape', icon: 'edit', run: () => editLayer(id) },
    l && { label: 'Add an effect', icon: 'fx', run: () => { editLayer(id); setTimeout(() => openEf(), 60); } },
    l && l.type === 'image' && { label: 'Replace picture', icon: 'swap', run: () => swapImage(id) },
    id !== 'ring' && !(l && l.type === 'effect') && { label: 'Animate', icon: 'play', run: () => animateLayer(id) }, '-',
    canDup(id) && { label: 'Duplicate', icon: 'clone', key: 'Ctrl D', run: () => dupAny(id) }, l && { label: 'Copy', icon: 'copy', key: 'Ctrl C', run: () => copyLayer(id) }, copied && { label: 'Paste', icon: 'paste', key: 'Ctrl V', run: () => pasteLayer() }, l && { label: 'Rename', icon: 'name', run: () => renameLayer(id) }, '-',
    { label: 'Add a keyframe here', icon: 'key', key: 'K', off: Anim.keyAt(st, id, Widgets.snap(t)) >= 0, run: () => { curL = id; addKey(); } },
    (mv || (l && l.type === 'text' && l.anim.in !== 'none')) && { label: 'Start at the playhead', icon: 'here', run: () => startsHere(id) },
    { label: 'Copy animation', icon: 'copy', off: !mv && !(l && l.type === 'text'), run: () => copyMove(id) }, moved && { label: 'Paste animation', icon: 'paste', run: () => pasteMove(id) }, mv && { label: 'Remove animation', icon: 'none', run: () => { curL = id; $('kClear').disabled = false; $('kClear').click(); after('Animation removed'); } }, '-',
    { label: 'Order', row: [{ label: 'To the front', icon: 'front', off: i === n - 1, run: () => stackMany([id], 'front') }, { label: 'Forward', icon: 'up', off: i === n - 1, run: () => stackMany([id], 1) }, { label: 'Backward', icon: 'down', off: i <= 0, run: () => stackMany([id], -1) }, { label: 'To the back', icon: 'back', off: i <= 0, run: () => stackMany([id], 'back') }] },
    l && l.psd && mergeOf(id) && { label: `Split into ${mergeOf(id).parts.length} layers`, icon: 'split', run: () => { const n = mergeOf(id).parts.length; splitLayer(id); mergeDone(`Split back into ${n} layers`); } }, l && l.psd && below(id) && { label: 'Merge with the one below', icon: 'merge', run: () => mergeNow([below(id), id]) },
    { label: on ? 'Hide' : 'Show', icon: on ? 'off' : 'eye', run: () => setOn(id, !on) }, { label: st.solo && st.solo.id === id ? 'Show everything' : 'Show only this', icon: 'solo', run: () => solo(id) }, { label: lk ? 'Unlock' : 'Lock', icon: lk ? 'unlock' : 'lock', run: () => setLock(id, !lk) }, '-',
    { label: 'Delete', icon: 'bin', key: 'Del', danger: true, run: () => { const nm = Anim.label(st, id); deleteLayer(id); after('Deleted ' + nm); } },
  ], at, { title: Anim.label(st, id), pic: layerPic(id) });
}
const CURVE = e => { const [a, b, c, d] = e, X = u => (2 + u * 16).toFixed(1), Y = v => (17 - v * 13).toFixed(1); return `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M${X(0)} ${Y(0)}C${X(a)} ${Y(b)} ${X(c)} ${Y(d)} ${X(1)} ${Y(1)}"/></svg>`; };
function keyMenu(id, i, at) {
  if (curL !== id || sel !== id) pick(id); selKey = i; dirty = true; const ks = Anim.keys(st, id), k = ks[i], P = tlW.picked(), many = P.has(k) && P.size > 1 ? P.size : 1; if (!k) return;
  UI.menu([
    { label: 'Go to it', icon: 'go', run: () => { setPlaying(false); t = k.t; dirty = true; } }, { label: 'Copy it to the playhead', icon: 'clone', off: Anim.keyAt(st, id, Widgets.snap(t)) >= 0, run: () => { const q = Anim.addKey(st, id, Widgets.snap(t)); Object.assign(st.anim[id][q], { x: k.x, y: k.y, s: k.s, r: k.r, o: k.o }); selKey = q; after(); } }, '-',
    i < ks.length - 1 && { label: 'Speed curve to the next one', stack: 1, row: Object.keys(Anim.EASES).map(e => ({ label: EASE_LABEL[e], svg: CURVE(Anim.EASES[e]), run: () => { k.e = Anim.EASES[e].slice(); delete k.sp; grW && grW.draw(); after(); } })) }, i < ks.length - 1 && '-',
    { label: many > 1 ? `Delete ${many} keyframes` : 'Delete keyframe', icon: 'bin', key: 'Del', danger: true, run: () => { if (many > 1) { for (const L of Object.keys(st.anim)) st.anim[L] = st.anim[L].filter(q => !P.has(q)); tlW.clearPicked(); } else Anim.deleteKey(st, id, i); selKey = -1; after(many > 1 ? 'Keyframes deleted' : 'Keyframe deleted'); } },
  ], at, { title: `Keyframe at ${k.t.toFixed(2)} s` });
}
function flyerMenu(i, at) {
  const f = flyers[i]; if (!f) return; const n = flyers.length, pc = document.createElement('canvas'); pc.width = 44; pc.height = 55; { const k = Math.max(44 / f.bmp.width, 55 / f.bmp.height), x = pc.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(f.bmp, 22 - f.bmp.width * k / 2, 27.5 - f.bmp.height * k / 2, f.bmp.width * k, f.bmp.height * k); }
  const redo_ = m => { rebuild(); renderList(); if (m) after(m); else save(); };
  UI.menu([
    { label: 'Show it on the preview', icon: 'go', off: !st.ring.on, run: () => { const c = clips().find(q => q.n === i + 1); if (c) { setPlaying(false); t = c.open; dirty = true; } } }, { label: 'Replace picture', icon: 'swap', run: () => pickFile('image/*', async g => { try { flyers[i] = await flyerOf(g, { name: g.name }); redo_('Flyer replaced'); } catch (e) { UI.toast('That picture could not be read'); } }) }, '-',
    { label: 'Duplicate', icon: 'clone', off: n >= 20, run: () => { const c = { ...f, key: uid('f'), src: undefined, demo: f.demo }; flyers.splice(i + 1, 0, c); flSel = i + 1; redo_('Flyer duplicated'); } }, { label: 'Add as a layer', icon: 'image', run: async () => { const c = f.blob ? (await readPic(f.blob)).c : f.bmp; addLayer(imageLayer(newAsset(c), c, { name: f.name.replace(/\.[^.]+$/, '').slice(0, 40) })); after('Added as a layer'); } }, '-',
    { label: 'Order', row: [{ label: 'To the start', icon: '<path d="M18 6l-6 6 6 6M11 6l-6 6 6 6"/>', off: !i, run: () => move(i, 0) }, { label: 'Earlier', icon: 'left', off: !i, run: () => move(i, i - 1) }, { label: 'Later', icon: 'right', off: i === n - 1, run: () => move(i, i + 1) }, { label: 'To the end', icon: '<path d="M6 6l6 6-6 6M13 6l6 6-6 6"/>', off: i === n - 1, run: () => move(i, n - 1) }] }, '-',
    { label: 'Remove', icon: 'bin', danger: true, run: () => { flyers.splice(i, 1); flSel = -1; redo_('Flyer removed'); } },
  ], at, { title: `Flyer ${i + 1}`, pic: pc });
}
function emptyMenu(at, p) {
  UI.menu([
    copied && { label: 'Paste here', icon: 'paste', key: 'Ctrl V', run: () => pasteLayer(p) }, copied && '-',
    { label: 'Add text', icon: 'text', run: () => { addKit(kitOf('basic:heading'), p); showTab('text'); showText('style'); const a = $('inspBody').querySelector('textarea'); if (a) { a.focus(); a.select(); } } }, { label: 'Add an image', icon: 'image', run: () => pickFile('image/*,.svg', f => imageFiles([f])) }, { label: 'Add a shape', icon: 'shape', run: () => { const l = addLayer(shapeLayer()); if (p) { l.x = p.x; l.y = p.y; } showInspector(); after(); } }, '-',
    { label: ui.grid.on ? 'Hide grid lines' : 'Show grid lines', icon: 'grid', key: 'G', run: () => setGrid({ on: !ui.grid.on }) }, st.solo && { label: 'Show everything', icon: 'solo', run: () => solo() },
  ], at, {});
}
pv.addEventListener('contextmenu', e => { e.preventDefault(); if (busy || document.body.classList.contains('theatre')) return; if (drag) endDrag(); const p = toDesign(e), n = hit(p); if (n) layerMenu(n, { x: e.clientX, y: e.clientY }); else emptyMenu({ x: e.clientX, y: e.clientY }, { x: Math.round(p.x), y: Math.round(p.y) }); });
$('layerList').addEventListener('contextmenu', e => { const li = e.target.closest('li[data-id]'); if (!li) return; e.preventDefault(); layerMenu(li.dataset.id, { x: e.clientX, y: e.clientY }); });
$('flist').addEventListener('contextmenu', e => { const li = e.target.closest('li'); if (!li) return; e.preventDefault(); flyerMenu(+li.dataset.i, { x: e.clientX, y: e.clientY }); });

/* ---------- grid lines, and layers that line up ---------- */
ui.grid = { on: false, kind: 'squares', n: { squares: 8, columns: 6 }, color: '#c8f135', snap: true, ...(ui.grid || {}) }; ui.grid.n = { squares: 8, columns: 6, ...(ui.grid.n || {}) };
function gridLines() { // where the lines are, in design units; bands are columns with room between them
  const F = Comp.FMT[st.fmt], G = ui.grid, x = [], y = [], bands = [], k = G.kind; if (!G.on) return { x, y, bands };
  if (k === 'squares') { const c = F.W / G.n.squares; for (let i = 1; i < G.n.squares; i++) x.push(i * c); const m = Math.floor(F.H / c / 2); for (let i = -m; i <= m; i++) { const v = F.H / 2 + i * c; if (v > 1 && v < F.H - 1) y.push(v); } }
  else if (k === 'columns') { const n = G.n.columns, m = F.W * 0.06, g = F.W * 0.022, w = (F.W - 2 * m - g * (n - 1)) / n; for (let i = 0; i < n; i++) { const a = m + i * (w + g); bands.push([a, w]); x.push(a, a + w); } }
  else if (k === 'thirds') { x.push(F.W / 3, F.W * 2 / 3); y.push(F.H / 3, F.H * 2 / 3); } else if (k === 'golden') { x.push(F.W * 0.382, F.W * 0.618); y.push(F.H * 0.382, F.H * 0.618); } else { x.push(F.W / 2); y.push(F.H / 2); }
  return { x, y, bands };
}
let snapOn = null; // the lines a dragged layer is holding on to
function drawGuides() {
  const c = $('gv'), F = Comp.FMT[st.fmt], w = $('frame').clientWidth, h = $('frame').clientHeight, dpr = Math.min(2, devicePixelRatio || 1), x = c.getContext('2d'); if (!w) return; const W = Math.round(w * dpr), H = Math.round(h * dpr); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); const k = W / F.W, px = v => Math.round(v * k) + 0.5;
  if (ui.grid.on) { const L = gridLines(), col = ui.grid.color; x.lineWidth = Math.max(1, Math.round(dpr)); const run = () => { for (const [a, b] of L.bands) { x.globalAlpha = 0.12; x.fillStyle = col; x.fillRect(a * k, 0, b * k, H); } x.beginPath(); for (const v of L.x) { x.moveTo(px(v), 0); x.lineTo(px(v), H); } for (const v of L.y) { x.moveTo(0, px(v)); x.lineTo(W, px(v)); } if (ui.grid.kind === 'cross') { x.moveTo(0, 0); x.lineTo(W, H); x.moveTo(W, 0); x.lineTo(0, H); } }; run(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.globalAlpha = 0.5; x.lineWidth = 3 * dpr; x.stroke(); x.strokeStyle = col; x.globalAlpha = 0.8; x.lineWidth = Math.max(1, dpr); x.stroke(); }
  if (ticks.size > 1) for (const id of ticks) { const q = boxes[id]; if (!q) continue; x.globalAlpha = 0.16; x.fillStyle = '#c8f135'; x.fillRect(q.x * k, q.y * k, q.w * k, q.h * k); x.globalAlpha = 1; x.strokeStyle = 'rgba(12,14,9,.5)'; x.lineWidth = 4 * dpr; x.strokeRect(q.x * k, q.y * k, q.w * k, q.h * k); x.strokeStyle = '#c8f135'; x.lineWidth = 2 * dpr; x.strokeRect(q.x * k, q.y * k, q.w * k, q.h * k); }
  if (ordTap) ordTap.forEach((u, i) => { const B = u.map(id => boxes[id]).filter(Boolean); if (!B.length) return; const x0 = Math.min(...B.map(b => b.x)), y0 = Math.min(...B.map(b => b.y)), x1 = Math.max(...B.map(b => b.x + b.w)), y1 = Math.max(...B.map(b => b.y + b.h)), q = 15 * dpr, cx = Math.min(W - q * 1.3, Math.max(q * 1.3, (x0 + x1) / 2 * k)), cy = Math.min(H - q * 1.3, Math.max(q * 1.3, (y0 + y1) / 2 * k)); x.globalAlpha = 1; x.strokeStyle = '#c8f135'; x.lineWidth = 2 * dpr; x.strokeRect(x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k); x.beginPath(); x.arc(cx, cy, q, 0, 6.2832); x.fillStyle = '#c8f135'; x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 8 * dpr; x.fill(); x.shadowBlur = 0; x.fillStyle = '#10130a'; x.font = `700 ${15 * dpr}px Inter, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), cx, cy + dpr); x.textAlign = 'left'; });
  if (snapOn) { x.globalAlpha = 1; x.strokeStyle = '#ff4fa3'; x.lineWidth = 1.5 * dpr; x.beginPath(); if (snapOn.x !== null) { x.moveTo(px(snapOn.x), 0); x.lineTo(px(snapOn.x), H); } if (snapOn.y !== null) { x.moveTo(0, px(snapOn.y)); x.lineTo(W, px(snapOn.y)); } x.stroke(); } x.globalAlpha = 1;
}
function setGrid(o) { Object.assign(ui.grid, o); uiSave(); paintGrid(); }
function paintGrid() {
  const G = ui.grid, k = G.kind; $('gOn').checked = G.on; $('gSnap').checked = G.snap; $('gKind').querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === k)); $('gCol').querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === G.color));
  const many = k === 'squares' || k === 'columns'; $('gNRow').hidden = !many; if (many) { $('gN').max = k === 'columns' ? 12 : 24; $('gN').value = G.n[k]; UI.say($('gNLab'), k === 'columns' ? 'Columns' : 'Squares'); $('vGN').textContent = G.n[k]; paintRange($('gN')); } $('vGuides').setAttribute('aria-pressed', String(G.on || !!st.safe)); drawGuides();
}
// the nearest line to any edge or the middle of what is being dragged; hold Alt to move freely
function snapMove(d, nx, ny, near) {
  const F = Comp.FMT[st.fmt], L = gridLines(), best = (at, off, sets) => { let b = null; for (const [lines, r] of sets) for (const v of lines) for (const o of off) { const e = v - (at + o), m = Math.abs(e) / r; if (m < 1 && (!b || m < b.m - 0.05)) b = { m, to: at + e, line: v }; } return b; }, O = ui.grid.snap ? d.others : { x: [], y: [] }, gx = ui.grid.snap ? L.x : [], gy = ui.grid.snap ? L.y : [];
  const X = best(nx, [0], [[[F.W / 2], near]]) || best(nx, d.offX, [[[0, F.W / 2, F.W], near * 0.8], [gx, near * 0.8]]) || best(nx, d.offX, [[O.x, near * 0.5]]), Y = best(ny, [0], [[[F.H / 2], near]]) || best(ny, d.offY, [[[0, F.H / 2, F.H], near * 0.8], [gy, near * 0.8]]) || best(ny, d.offY, [[O.y, near * 0.5]]);
  snapOn = X || Y ? { x: X ? X.line : null, y: Y ? Y.line : null } : null; return [X ? Math.round(X.to * 10) / 10 : nx, Y ? Math.round(Y.to * 10) / 10 : ny];
}
function dragRoom(d) { // measured once, when the drag begins
  const F = Comp.FMT[st.fmt], b = boxes[d.n], M = new Set([d.n, ...(d.group || []), ...(d.mates || []).map(m => m.l.id)]), o = { x: [], y: [] }; d.offX = b ? [b.x - d.vx, b.x + b.w / 2 - d.vx, b.x + b.w - d.vx] : [0]; d.offY = b ? [b.y - d.vy, b.y + b.h / 2 - d.vy, b.y + b.h - d.vy] : [0];
  for (const id of Anim.ids(st)) { const q = boxes[id]; if (!q || id === 'ring' || M.has(id) || !isOn(id) || (q.w >= F.W * 0.97 && q.h >= F.H * 0.97)) continue; o.x.push(q.x, q.x + q.w / 2, q.x + q.w); o.y.push(q.y, q.y + q.h / 2, q.y + q.h); } d.others = o; return d;
}
$('vGuides').addEventListener('click', () => { paintGrid(); UI.pop($('gridPop'), $('vGuides')); });
$('gOn').addEventListener('change', e => setGrid({ on: e.target.checked })); $('gSnap').addEventListener('change', e => setGrid({ snap: e.target.checked })); $('safe').addEventListener('change', () => paintGrid());
$('gKind').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) setGrid({ kind: b.dataset.g, on: true }); });
$('gN').addEventListener('input', e => { ui.grid.n[ui.grid.kind] = +e.target.value; setGrid({ on: true }); });
$('gCol').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) setGrid({ color: b.dataset.c, on: true }); });
function gridLayer() { const F = Comp.FMT[st.fmt], G = ui.grid, k = G.kind, n = k === 'columns' ? G.n.columns : k === 'squares' ? G.n.squares : k === 'thirds' ? 3 : 8; const l = addLayer(shapeLayer({ name: 'Grid lines', shape: 'grid', w: F.W, h: F.H, radius: Math.round(F.W / n), stroke: 2, c1: G.color, c2: G.color, xf: { s: 1, r: 0, o: 0.45 }, draw: { t0: Widgets.snap(t), dur: 1 } })); t = Math.max(0, Widgets.snap(t) - 0.05); setPlaying(true); showInspector(); after('Grid lines added as a layer'); return l; }
$('gLayer').addEventListener('click', () => { UI.close(true); gridLayer(); }); $('bAddGrid').addEventListener('click', gridLayer);
new ResizeObserver(drawGuides).observe($('frame'));

/* ---------- AI: Claude inside the page, plus prompts for ChatGPT or Claude ---------- */
let sampleFn = null, aiCtl = null;
async function initAI() {
  try { sampleFn = window.claude && typeof window.claude.use === 'function' ? await window.claude.use('sample') : null; } catch (e) { sampleFn = null; }
  const on = !!sampleFn;
  for (const id of ['bAiAsset', 'bAiHead', 'bAiPrompt']) $(id).disabled = !on;
  $('aiNote').textContent = on ? 'The buttons here use your own Claude account. The first time, Claude asks you to allow it.' : 'Claude is not available in this view, so the Claude buttons are off. The prompt writer below still builds a ready prompt you can open in ChatGPT or Claude.';
}
const AI_STYLES = { clay: 'soft matte clay render, chunky rounded shapes, gentle shading, pastel tones', neon: 'glowing neon sign, bright tube outlines with a soft glow, no filled areas', paper: 'layered paper cut-out, crisp hand-cut edges, small drop shadows between the layers', flat: 'flat vector illustration, bold simple shapes, clean edges', sticker: 'die-cut sticker with a thick white outline and a soft drop shadow', glossy: 'glossy 3D-looking vector with smooth gradients, highlights and depth', line: 'minimal line art, rounded strokes, two colours', badge: 'circular badge or seal with a ribbon, bold and premium' };
function aiErr(e) {
  const c = e && e.code;
  return c === 'not_granted' ? 'Claude was not allowed for this page.' : c === 'rate_limited' ? 'Claude is busy or your usage limit was reached. Try again later.' : c === 'cancelled' ? 'Stopped.' : c === 'refused' ? 'Claude declined that request. Try different words.' : 'Claude could not answer just now. Try again.';
}
function cleanSVG(txt) {
  const m = String(txt).match(/<svg[\s\S]*<\/svg>/i); if (!m) return null;
  let s = m[0].replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, '')
    .replace(/(href\s*=\s*)("|')(?!#)[^"']*\2/gi, '$1$2#$2');
  if (!/\swidth=/.test(s.slice(0, s.indexOf('>')))) s = s.replace(/<svg/i, '<svg width="1024" height="1024"');
  if (!/xmlns=/.test(s)) s = s.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  return s;
}
function svgToCanvas(svg) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), img = new Image();
    img.onload = () => { const s = 1024 / Math.max(img.width, img.height), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad svg')); };
    img.src = url;
  });
}
$('bAiAsset').addEventListener('click', async () => {
  const what = $('aiAsset').value.trim(); if (!what || !sampleFn) { $('aiOut').textContent = 'Describe the asset first.'; return; }
  aiCtl = new AbortController(); $('bAiStop').hidden = false; $('bAiAsset').disabled = true; $('aiOut').textContent = 'Claude is drawing…';
  const prompt = `You are an expert vector illustrator for social media flyers. Draw: "${what}".
Style: ${AI_STYLES[$('aiStyle').value]}. Palette: build around brand colour ${st.back.color} with accent #c8f135 and clean neutrals, unless the subject needs its own colours.
Rules: reply with ONLY one complete SVG document and nothing else (no prose, no code fence). Use viewBox="0 0 512 512". Transparent background: no full-canvas background rectangle. No <script>, no <image>, no <foreignObject>, no external links, no <text> unless the request asks for words. Use gradients and layered shapes for depth. If any person or hand appears, every figure has exactly two arms and two hands. Keep it under 8 KB.`;
  try {
    const { text } = await sampleFn(prompt, { signal: aiCtl.signal, cache: false });
    const svg = cleanSVG(text); if (!svg) throw { code: 'empty' };
    const c = await svgToCanvas(svg);
    const l = imageLayer(newAsset(c), c, { name: what.slice(0, 30), w: 420 });
    addLayer(l); Anim.preset(st, l.id, 'popIn', Widgets.snap(t), 0.6, D); renderLayers(); save();
    $('aiOut').textContent = 'Added as a new layer, popping in at the playhead.';
  } catch (e) { $('aiOut').textContent = e && e.code === 'empty' ? 'Claude did not return a usable drawing. Try again with a simpler description.' : aiErr(e); }
  $('bAiStop').hidden = true; $('bAiAsset').disabled = !sampleFn;
});
$('bAiStop').addEventListener('click', () => aiCtl && aiCtl.abort());
function localPrompt(subject) {
  return `Create a high-resolution PNG of ${subject}, isolated on a fully transparent background (no backdrop, no floor, no shadow plane), centred with generous padding and crisp edges, ready to drop into a social media flyer. Style: premium commercial render, soft studio lighting with a subtle rim light, colours that sit well with ${st.back.color}. If any person or hands appear, every figure has exactly two arms and two hands. No text, no logo, no watermark.`;
}
function setPrompt(p) {
  $('aiPrompt').value = p;
  $('aOpenGpt').href = 'https://chatgpt.com/?q=' + encodeURIComponent(p);
  $('aOpenClaude').href = 'https://claude.ai/new?q=' + encodeURIComponent(p);
}
$('aiPrompt').addEventListener('input', () => setPrompt($('aiPrompt').value));
$('bLocalPrompt').addEventListener('click', () => { const s = $('aiImg').value.trim() || 'a premium product on its own'; setPrompt(localPrompt(s)); });
$('bAiPrompt').addEventListener('click', async () => {
  const s = $('aiImg').value.trim(); if (!s || !sampleFn) { setPrompt(localPrompt(s || 'a premium product on its own')); return; }
  $('bAiPrompt').disabled = true; $('aiPrompt').value = 'Claude is writing…';
  try {
    const { text } = await sampleFn(`Write one art-directed image-generation prompt (a single paragraph, 70-120 words) for: "${s}". It is an asset for a social media flyer, so it must be on a fully transparent background with no backdrop, floor or shadow plane, centred with padding, crisp edges. Mention lighting, materials, camera angle and colours that suit brand colour ${st.back.color}. If any person or hands appear, every figure has exactly two arms and two hands. No text in the image. Reply with only the prompt.`, { modelTier: 'default' });
    setPrompt(text.trim());
  } catch (e) { setPrompt(localPrompt(s)); $('aiOut2').textContent = aiErr(e) + ' A ready-made prompt was filled in instead.'; }
  $('bAiPrompt').disabled = !sampleFn;
});
$('bCopyPrompt').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('aiPrompt').value); $('aiOut2').textContent = 'Copied.'; } catch (e) { $('aiPrompt').select(); $('aiOut2').textContent = 'Select the text and copy it.'; } });
$('aiBack').addEventListener('change', e => { imageFiles(e.target.files); e.target.value = ''; $('aiOut2').textContent = 'Added as a layer. Find it in Layers.'; });
$('bAiHead').addEventListener('click', async () => {
  if (!sampleFn || !flyers.length) return;
  $('bAiHead').disabled = true; $('aiHeads').innerHTML = ''; $('aiOut3').textContent = 'Claude is looking at your flyers…';
  try {
    const lim = await sampleFn.limits().catch(() => null), n = lim && lim.images ? Math.min(3, lim.images.maxCount) : 0;
    const imgs = [];
    for (const f of flyers.slice(0, n)) { const c = document.createElement('canvas'); c.width = 480; c.height = Math.round(480 * f.bmp.height / f.bmp.width); c.getContext('2d').drawImage(f.bmp, 0, 0, c.width, c.height); imgs.push(await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85))); }
    const ideas = await sampleFn.json(`${n ? 'These images are social media flyers a designer made for one brand.' : 'A designer is showcasing social media flyers they made for a brand.'} Suggest 6 short three-line headlines for a showcase video of the designs, in the pattern "Social Media / Designs for / Brand Name": line 1 a category, line 2 a connector, line 3 the brand name${n ? ' as shown on the flyers' : ''} or a hook. At most 14 characters per line. Reply with only a JSON array of objects {"l1": string, "l2": string, "l3": string}.`, n ? { images: imgs } : {});
    const list = Array.isArray(ideas) ? ideas.filter(o => o && o.l1).slice(0, 6) : [];
    $('aiHeads').innerHTML = list.map((o, i) => `<button type="button" class="idea" data-i="${i}"></button>`).join('');
    $('aiHeads').querySelectorAll('.idea').forEach((b, i) => { b.textContent = [list[i].l1, list[i].l2, list[i].l3].filter(Boolean).join(' / '); b.onclick = () => { const L = [list[i].l1, list[i].l2, list[i].l3]; st.head.lines.forEach((ln, j) => { if (L[j] !== undefined) ln.text = String(L[j]).slice(0, 40); }); renderLines(); dirty = true; save(); }; });
    $('aiOut3').textContent = list.length ? 'Tap one to use it as your headline.' : 'No ideas came back. Try again.';
  } catch (e) { $('aiOut3').textContent = aiErr(e); }
  $('bAiHead').disabled = !sampleFn;
});

/* ---------- export ---------- */
function flashX(s, err) { const m = $('xmsg'); m.textContent = s; m.classList.toggle('err', !!err); }
function baseName() {
  if ((st.name || '').trim()) return cleanName(st.name);
  if (wing === 'psd') return cleanName((st.from || 'InXpire design').replace(DESIGN, ''));
  const l = [...st.head.lines].reverse().find(x => x.text.trim());
  const s = (l ? l.text : 'Flyers').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 40) || 'Flyers';
  return cleanName(s + ' - ' + (st.ring.on && flyers.length ? (Styles.LIST[st.style] || Styles.LIST.ring).label : 'flyer motion'));
}
function begin(label) {
  if (window.InXpirePhone) InXpirePhone.awake(true); // the phone's screen stays on while it works
  Snd.stop();
  busy = true; cancel = false; startedAt = performance.now();
  $('prog').hidden = false; $('plabel').textContent = label; setRing(0, 1); $('ptxt').textContent = 'Starting';
  for (const id of ['bMp4', 'bGif', 'bZip', 'bStill', 'bdGo']) $(id).disabled = true;
  flashX('');
}
function end() {
  if (window.InXpirePhone) InXpirePhone.awake(false);
  if (!cancel && paceN > 5) { const k = ui.make === 'gif' || ui.make === 'png' ? ui.make : 'mp4' + st.exp.res; ui.pace = { ...(ui.pace || {}), [k]: +((performance.now() - startedAt) / 1000 / paceN).toFixed(4) }; uiSave(); } paceN = 0;
  busy = false; $('prog').hidden = true; dirty = true; Tiles.wake(); lenNote();
  for (const id of ['bMp4', 'bGif', 'bZip', 'bStill', 'bdGo']) $(id).disabled = false;
  if (lastPsd && lastPsd.on) boardCount();
}
function setRing(i, n) { const f = n ? i / n : 0; $('pring').style.strokeDashoffset = (402.1 * (1 - f)).toFixed(1); $('ppct').textContent = Math.round(f * 100) + '%'; }
let startedAt = 0, paceN = 0; // how long a frame takes here, so the next video can say how long it will be
function progress(i, n) { paceN = i;
  setRing(i, n); const s = (performance.now() - startedAt) / 1000, left = s / i * (n - i);
  $('ptxt').textContent = `Frame ${i} of ${n}` + (s > 2.5 && i < n ? ` · about ${left < 90 ? Math.max(1, Math.round(left)) + ' s' : Math.round(left / 60) + ' min'} left` : '');
}
$('bCancel').addEventListener('click', () => { cancel = true; });
async function fontsReady() {
  try { await document.fonts.load(`${st.head.weight} 100px "${st.head.font}"`); await document.fonts.load(`600 21px "Plus Jakarta Sans"`); } catch (e) {}
}
async function pickCodec(W, H, fps, bitrate, soft) {
  for (const hw of soft ? ['no-preference'] : Prefs.get('gpu') === false ? ['prefer-software', 'no-preference'] : ['prefer-hardware', 'no-preference']) for (const codec of ['avc1.640034', 'avc1.640033', 'avc1.640032', 'avc1.64002A', 'avc1.640028', 'avc1.4D0034', 'avc1.4D0028', 'avc1.42E034', 'avc1.42E028']) {
    const cfg = { codec, width: W, height: H, bitrate, framerate: fps, avc: { format: 'avc' }, hardwareAcceleration: hw };
    try { const s = await VideoEncoder.isConfigSupported(cfg); if (s.supported) return cfg; } catch (e) {}
  }
  return null;
}
async function videoSetup(batch) {
  const say = m => { flashX(m, true); if (batch) { smMsg(m); } return null; };
  if (!('VideoEncoder' in window) || !window.Mp4Muxer) return say('This browser cannot make videos. Use a recent Chrome, Edge or Safari, or render PNG frames.');
  const sc = st.exp.res, fps = st.exp.fps, [W, H] = Comp.out(st.fmt, sc), rate = Math.round((sc > 1 ? 45e6 : 16e6) * (fps > 30 ? 1.4 : 1)), cfg = await pickCodec(W, H, fps, rate);
  if (!cfg) return say(`This device cannot make ${W} × ${H} videos. Try 1080p.`); await fontsReady(); return { W, H, fps, rate, cfg, n: Math.round(D * fps) };
}
/* ---- an MP4 needs a short description of its H.264 video, and its frames in the order they play. Chrome gives both. Firefox can leave the description out, pack the video the other way or send frames out of order.
   The description is worked out from the video itself; for the order the encoder is asked again, without frames that look ahead ---- */
function avcFeed(muxer, codec, W, H, fps) {
  let desc = null, conv = null, first = true, zero = 0, last = -1;
  const units = u => { // the pieces of one picture: each after its length, or each after a 0 0 1 mark
    const L = []; let o = 0; while (o + 4 < u.length) { const n = (u[o] << 24 | u[o + 1] << 16 | u[o + 2] << 8 | u[o + 3]) >>> 0; if (n < 2 || o + 4 + n > u.length) break; L.push(u.subarray(o + 4, o + 4 + n)); o += 4 + n; } if (L.length && o === u.length) return { L, marks: false };
    const S = []; for (let i = 0; i + 2 < u.length; i++) if (u[i + 2] > 1) i += 2; else if (!u[i] && !u[i + 1] && u[i + 2] === 1) { S.push(i); i += 2; }
    return { marks: true, L: S.map((a, k) => { let e = k + 1 < S.length ? S[k + 1] : u.length; while (e > a + 3 && !u[e - 1]) e--; return u.subarray(a + 3, e); }).filter(q => q.length) };
  };
  const join = L => { const d = new Uint8Array(L.reduce((n, q) => n + 4 + q.length, 0)); let o = 0; for (const q of L) { new DataView(d.buffer).setUint32(o, q.length); d.set(q, o + 4); o += 4 + q.length; } return d; }, kind = q => q[0] & 31;
  const describe = (a, b) => new Uint8Array([1, a[1], a[2], a[3], 255, 225, a.length >> 8, a.length & 255, ...a, 1, b.length >> 8, b.length & 255, ...b, ...([100, 110, 122, 144].includes(a[1]) ? [253, 248, 248, 0] : [])]);
  return (c, m) => {
    const g = m && m.decoderConfig; if (g && g.description && g.description.byteLength > 6) desc = g.description;
    if (first) {
      const u = new Uint8Array(c.byteLength); c.copyTo(u); const q = units(u); conv = q.marks; if (!desc) { const a = q.L.find(x => kind(x) === 7), b = q.L.find(x => kind(x) === 8); if (a && b) { desc = describe(a, b); conv = true; } } if (!desc) { const e = new Error('no description'); e.bare = true; throw e; }
      const k = g && g.colorSpace, col = k && k.primaries && k.transfer && k.matrix ? k : undefined; first = false; m = { decoderConfig: { codec: (g && g.codec) || codec, codedWidth: W, codedHeight: H, description: desc, colorSpace: col } };
    zero = c.timestamp; } else m = undefined;
    const at = c.timestamp - zero; if (at <= last) { const e = new Error('frames out of order'); e.order = true; throw e; } last = at;
    if (!conv && !zero) return muxer.addVideoChunk(c, m); const u = new Uint8Array(c.byteLength); c.copyTo(u); muxer.addVideoChunkRaw(conv ? join(units(u).L.filter(x => ![7, 8, 9].includes(kind(x)))) : u, c.type, at, c.duration || Math.round(1e6 / fps), m);
  };
}
async function encodeVideo(o) { // gives back the finished file, or null when it was cancelled
  const { W, H, fps, rate, n } = o, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d', { alpha: false }), shot = document.createElement('canvas'); shot.height = 220; shot.width = Math.round(220 * W / H);
  $('ptxt').textContent = 'Getting the sound ready'; const snd = await soundTrack(); o.snd = !!(snd && snd.c); o.sndNote = !snd ? '' : snd.bad ? ' This browser could not add the sound effects. Try Chrome on a computer.' : snd.c.mux === 'opus' ? ' The sound may be silent on some phones, because this browser cannot make AAC sound. Chrome on Windows or Mac can.' : '';
  const run = async cfg => {
    let err = null, at = performance.now();
    const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: W, height: H, frameRate: fps }, ...(o.snd ? { audio: { codec: snd.c.mux, numberOfChannels: 2, sampleRate: Snd.RATE } } : {}), fastStart: 'in-memory' });
    const feed = avcFeed(muxer, cfg.codec, W, H, fps), enc = new VideoEncoder({ output: (c, m) => { if (err) return; try { feed(c, m); } catch (e) { err = e; } }, error: e => { err = e; } });
    try {
      enc.configure(cfg);
      for (let i = 0; i < n; i++) {
        if (cancel || err) break;
        renderTo(cx, i / fps, { bg: true, ring: true, text: true, snow: true }, { aa: 3, blur: true, fps, sub: 8 });
        if (i === Math.floor(n * 0.45)) shot.getContext('2d').drawImage(cv, 0, 0, shot.width, shot.height);
        const vf = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
        enc.encode(vf, { keyFrame: i % (fps * 2) === 0 }); vf.close();
        while (enc.encodeQueueSize > 6 && !err && !cancel) await Promise.race([new Promise(r => enc.addEventListener('dequeue', r, { once: true })), sleep(200)]);
        if (performance.now() - at > 60) { progress(i + 1, n); await tick(); at = performance.now(); }
      }
      if (err) throw err; if (cancel) return null;
      setRing(n, n); $('ptxt').textContent = 'Finishing the file'; await tick();
      await enc.flush(); if (err) throw err; if (o.snd) await Snd.encode(snd.b, snd.c, muxer); muxer.finalize(); return new Blob([muxer.target.buffer], { type: 'video/mp4' });
    } finally { try { enc.close(); } catch (e) { /* already closed */ } }
  };
  let blob = null, bad = null, cfg = o.cfg; for (let k = 0; k < 6; k++) {
    try { bad = null; blob = await run(cfg); break; } catch (e) {
      bad = e; if (cancel) break; if (e && e.bare && cfg.avc.format === 'avc') cfg = { ...cfg, avc: { format: 'annexb' } }; // asked again for the packing that carries its own description
      else if (e && e.order && !cfg.latencyMode) cfg = { ...cfg, latencyMode: 'realtime' };
      else if (e && e.order && !/42E0/.test(cfg.codec)) cfg = { ...cfg, codec: 'avc1.42E034', latencyMode: 'quality' }; // the plain kind of H.264 has no such frames at all
      else { const soft = cfg.hardwareAcceleration === 'prefer-hardware' ? await pickCodec(W, H, fps, rate, true) : null; if (!soft) break; cfg = soft; } // the graphics chip refused part-way: do it again with the software encoder
      startedAt = performance.now();
    }
  }
  if (bad) throw bad.bare || bad.order ? new Error('this browser cannot finish an MP4. Open the app in Chrome or Edge.') : bad;
  o.thumb = shot.toDataURL('image/jpeg', 0.8); return blob;
}
async function renderMP4() {
  if (busy) return; flush();
  if (!hasWork()) return flashX(noWork(), true);
  const o = await videoSetup(); if (!o) return; begin('Rendering your video');
  try { const blob = await encodeVideo(o); end(); if (!blob) { flashX('Render cancelled.'); return; } const v = await keepVideo(blob, baseName(), o); await renderVault(); showDone([v], o.sndNote || ''); }
  catch (e) { end(); flashX('The render stopped: ' + (e && e.message ? e.message : e), true); }
}

async function renderGIF() {
  if (busy) return; flush(); if (!hasWork()) return flashX(noWork(), true);
  const F = Comp.FMT[st.fmt], w = +$('gifW').value, W = w, H = Math.round(w * F.H / F.W), fps = +$('gifFps').value, n = Math.max(2, Math.round(D * fps)), see = $('gifClear').checked; await fontsReady(); begin('Rendering your GIF');
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d', { willReadFrequently: true }), big = document.createElement('canvas'), bx = big.getContext('2d', { alpha: true }); big.width = W * 2; big.height = H * 2; let at = performance.now(), thumb = '';
  try {
    const blob = await Gif.make({ W, H, n, fps, clearBg: see, stop: () => cancel, frame: async i => { bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, W * 2, H * 2); renderTo(bx, i / fps, { bg: !see, ring: true, text: true, snow: true }, { aa: 2, blur: true, fps, sub: 5 }); cx.clearRect(0, 0, W, H); cx.imageSmoothingQuality = 'high'; cx.drawImage(big, 0, 0, W, H); if (!thumb && i >= n * 0.45) { const c = document.createElement('canvas'); c.height = 220; c.width = Math.round(220 * W / H); const x = c.getContext('2d'); x.fillStyle = '#14161a'; x.fillRect(0, 0, c.width, c.height); x.drawImage(cv, 0, 0, c.width, c.height); thumb = c.toDataURL('image/jpeg', 0.8); } return cx.getImageData(0, 0, W, H); }, step: async f => { if (performance.now() - at > 60) { progress(Math.max(1, Math.round(f * n)), n); await tick(); at = performance.now(); } } });
    end(); if (!blob) { flashX('Render cancelled.'); return; } const v = await Vault.add({ id: uid('v'), name: cleanName(baseName()) + '.gif', blob, at: Date.now(), w: W, h: H, len: n / fps, thumb }); await renderVault(); showDone([v]);
  } catch (e) { end(); flashX('The render stopped: ' + (e && e.message ? e.message : e), true); }
}

/* ---------- finished videos ---------- */
const cleanName = s => s.replace(/[^\p{L}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'InXpire video';
const mb = b => (b.size / 1048576).toFixed(1) + ' MB';
const keepVideo = (blob, name, o) => Vault.add({ id: uid('v'), name: cleanName(name) + '.mp4', blob, at: Date.now(), w: o.W, h: o.H, len: o.n / o.fps, thumb: o.thumb || '', snd: !!o.snd });
let vaultL = [];
async function renderVault() {
  vaultL = await Vault.list(); const G = $('vList'); UI.title($('vCard').querySelector('h3'), vaultL.length ? `Your videos (${vaultL.length})` : 'Your videos'); if (!vaultL.length) { G.innerHTML = '<li class="none"><i></i><i></i><i></i><span>What you make lands here and stays until you delete it.</span></li>'; return; }
  G.replaceChildren(...vaultL.map(v => { const li = document.createElement('li'); li.dataset.id = v.id; const im = document.createElement('button'); im.type = 'button'; im.className = 'vpic'; im.dataset.op = 'open'; im.setAttribute('aria-label', 'Play ' + v.name); if (v.thumb) { const i = new Image(); i.src = v.thumb; i.alt = ''; im.append(i); } const tag = document.createElement('em'); tag.textContent = /\.gif$/.test(v.name) ? 'GIF' : v.len.toFixed(1) + ' s'; im.append(tag); im.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>'); const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'); b.textContent = v.name.replace(/\.(mp4|gif)$/, ''); b.title = v.name; s.textContent = `${v.w} × ${v.h}, ${mb(v.blob)}${v.saved ? ', saved' : ''}`; d.append(b, s); const sv = document.createElement('button'); sv.type = 'button'; sv.className = 'btn sm'; sv.dataset.op = 'save'; sv.textContent = v.saved ? 'Save again' : 'Save'; const x = document.createElement('button'); x.type = 'button'; x.className = 'ib'; x.dataset.op = 'del'; x.setAttribute('aria-label', 'Delete ' + v.name); x.title = 'Delete'; x.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 4h4M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>'; li.append(im, d, sv, x); return li; }));
}
$('vList').addEventListener('click', async e => {
  const q = e.target.closest('[data-op]'), v = q && vaultL.find(z => z.id === q.closest('li').dataset.id); if (!v) return;
  if (q.dataset.op === 'open') showDone([v]); else if (q.dataset.op === 'save') await saveVideo(v);
  else if (q.dataset.sure) { await Vault.del(v.id); await renderVault(); } else { q.dataset.sure = 1; q.classList.add('sure'); q.title = 'Tap again to delete'; q.setAttribute('aria-label', 'Tap again to delete ' + v.name); setTimeout(() => { delete q.dataset.sure; q.classList.remove('sure'); }, 3500); }
});
async function saveVideo(v) { const ok = await saveBlob(v.blob, v.name); if (ok) { await Vault.mark(v.id); await renderVault(); } return ok; }
let doneL = [], doneBack = null;
function showDone(L, note = '') { // the finished video, front and centre
  doneL = L; doneBack = document.activeElement; const v = L[0], many = L.length > 1, rv = $('rv'); if (rvURL) URL.revokeObjectURL(rvURL); rvURL = URL.createObjectURL(v.blob); const gif = /\.gif$/.test(v.name); rv.hidden = gif; $('rvi').hidden = !gif; if (gif) { rv.pause(); rv.removeAttribute('src'); $('rvi').src = rvURL; } else { rv.src = rvURL; rv.muted = !v.snd; rv.play().catch(() => { rv.muted = true; rv.play().catch(() => {}); }); }
  $('dTitle').textContent = many ? `Your ${L.length} videos are ready` : gif ? 'Your GIF is ready' : 'Your video is ready'; $('dName').textContent = many ? L.map(q => q.name.replace(/\.mp4$/, '')).join(', ') : `${v.name}, ${v.w} × ${v.h}, ${mb(v.blob)}${v.snd ? ', with sound' : ''}`;
  $('bSave').textContent = many ? `Save all ${L.length} in one ZIP` : 'Save to this device'; $('dNote').textContent = (many ? 'To save them one by one, close this and use ' + titleOf('export') + ', Your videos.' : v.kept === false ? 'Save it now. This browser has no room to keep it for later.' : 'It also stays in ' + titleOf('export') + ', under Your videos.') + note; $('done').hidden = false; setPlaying(false); $('bSave').focus();
}
function closeDone(leave) { if ($('done').hidden) return; $('done').hidden = true; $('rv').pause(); setPlaying(true); showTab('export'); if (leave === true) { goBack(); return; } if (doneBack && doneBack.isConnected) doneBack.focus({ preventScroll: true }); }
$('dClose').addEventListener('click', () => closeDone()); $('dBack').addEventListener('click', () => closeDone(true)); $('done').addEventListener('click', e => { if (e.target === $('done')) closeDone(); });
document.addEventListener('keydown', e => { if ($('done').hidden) return; if (e.key === 'Escape') { e.stopPropagation(); closeDone(); } if (e.key === 'Tab') { const F = [$('dClose'), $('rv'), $('bSave'), $('dBack')].filter(q => !q.hidden), m = F.length, i = F.indexOf(document.activeElement); e.preventDefault(); F[(i + (e.shiftKey ? m - 1 : 1) + m) % m].focus(); } }, true);
async function zipOf(L) { const parts = [], dir = []; let off = 0; const seen = {}; for (const v of L) { const by = new Uint8Array(await v.blob.arrayBuffer()), crc = crc32(by); let name = v.name; if (seen[name]) name = name.replace(/\.mp4$/, ` ${++seen[v.name]}.mp4`); else seen[name] = 1; const head = zipHead(name, crc, by.length, false); parts.push(head, v.blob); dir.push([name, crc, by.length, off]); off += head.length + by.length; } let cd = 0; const C = dir.map(d => { const q = zipHead(d[0], d[1], d[2], true, d[3]); cd += q.length; return q; }), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, dir.length, true); e.setUint16(10, dir.length, true); e.setUint32(12, cd, true); e.setUint32(16, off, true); return new Blob([...parts, ...C, e.buffer], { type: 'application/zip' }); }

// small store-only ZIP writer (PNG frames are already compressed)
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipHead(name, crc, size, central, off) {
  const nb = new TextEncoder().encode(name), h = new DataView(new ArrayBuffer((central ? 46 : 30) + nb.length));
  let p = 0; const u32 = v => { h.setUint32(p, v, true); p += 4; }, u16 = v => { h.setUint16(p, v, true); p += 2; };
  u32(central ? 0x02014b50 : 0x04034b50); if (central) u16(20); u16(20); u16(0x0800); u16(0); u16(0); u16(0x5A21);
  u32(crc); u32(size); u32(size); u16(nb.length); u16(0);
  if (central) { u16(0); u16(0); u16(0); u32(0); u32(off); }
  new Uint8Array(h.buffer).set(nb, p);
  return new Uint8Array(h.buffer);
}
async function renderZip() {
  if (busy) return;
  flush();
  if (!hasWork()) return flashX(noWork(), true);
  const sc = st.exp.res, fps = st.exp.fps, lay = wing === 'psd' ? 'all' : st.exp.layers;
  const [W, H] = Comp.out(st.fmt, sc), n = Math.round(D * fps);
  await fontsReady();
  begin('Rendering transparent frames');
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d');
  const base = lay === 'ring' ? 'ring' : lay === 'ringsnow' ? 'ring_snow' : 'layers';
  const parts = [], dir = []; let off = 0;
  const addFile = (name, bytes, blob) => {
    const crc = crc32(bytes), head = zipHead(name, crc, bytes.length, false);
    parts.push(head, blob || bytes); dir.push({ name, crc, size: bytes.length, off }); off += head.length + bytes.length;
  };
  try {
    for (let i = 0; i < n; i++) {
      if (cancel) break;
      renderTo(cx, i / fps, { bg: false, ring: true, text: lay === 'all', snow: lay !== 'ring' }, { aa: 3, blur: true, fps, sub: 8 });
      const blob = await new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error('PNG encode failed')), 'image/png'));
      addFile(`${base}_${String(i).padStart(5, '0')}.png`, new Uint8Array(await blob.arrayBuffer()), blob);
      if (off > 4.0e9) throw new Error('the sequence is over 4 GB; use 1080p');
      progress(i + 1, n);
    }
    if (cancel) { end(); flashX('Render cancelled.'); return; }
    addFile('README.txt', new TextEncoder().encode(`${n} PNG frames, ${W} x ${H}, ${fps} fps, transparent background.\nAfter Effects: File > Import, pick the first frame, tick "PNG Sequence", then set the footage to ${fps} fps (Interpret Footage).\nThe last frame loops back into the first.\n`));
    let cd = 0; const cparts = [];
    for (const d of dir) { const h = zipHead(d.name, d.crc, d.size, true, d.off); cparts.push(h); cd += h.length; }
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, dir.length, true); e.setUint16(10, dir.length, true); e.setUint32(12, cd, true); e.setUint32(16, off, true);
    const blob = new Blob([...parts, ...cparts, e.buffer], { type: 'application/zip' });
    end(); flashX('Your PNG frames are ready.'); await saveBlob(blob, baseName() + ' PNG frames.zip');
  } catch (e) { end(); flashX('The render stopped: ' + (e && e.message ? e.message : e), true); }
}
async function saveStill() {
  if (busy) return;
  await fontsReady();
  const cv = document.createElement('canvas'); [cv.width, cv.height] = Comp.out(st.fmt, 2);
  renderTo(cv.getContext('2d'), t, { bg: true, ring: true, text: true, snow: true }, { aa: 8, blur: true, fps: st.exp.fps, sub: 8 });
  dirty = true;
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  if (blob) saveBlob(blob, baseName() + ` frame ${t.toFixed(1)}s.png`);
}
let rvURL = null;
let dlP = null;
function downloads() {
  if (!dlP) dlP = (window.claude && typeof window.claude.use === 'function') ? Promise.resolve(window.claude.use('downloads')).catch(() => null) : Promise.resolve(null);
  return dlP;
}
async function saveBlob(blob, name) {
  if (window.InXpirePhone) { // the Android app writes the file itself, a piece at a time
    const P = window.InXpirePhone, id = P.open(name, blob.type || 'application/octet-stream'), STEP = 768 * 1024, b64 = b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(',')[1] || ''); f.onerror = () => no(f.error); f.readAsDataURL(b); });
    try { if (id < 0) throw new Error('no room'); for (let i = 0; i < blob.size; i += STEP) if (!P.write(id, await b64(blob.slice(i, i + STEP)))) throw new Error('no room'); const where = P.close(id); if (!where) throw new Error('not finished'); flashX(`Saved ${name}. Look in ${where}.`); return true; }
    catch (e) { console.warn(e); if (id >= 0) P.drop(id); flashX('The file could not be saved. Check that your phone has free space, then try again.', true); return false; }
  }
  const dl = await downloads();
  if (dl) {
    try { await dl.save({ filename: name, data: blob }); flashX('Saved ' + name + '. Look in your Downloads folder.'); return true; }
    catch (e) {
      const c = e && e.code;
      flashX(c === 'declined' ? 'Save cancelled.' : c === 'rate_limited' ? 'Another save is still open. Try again in a moment.'
        : c === 'host_unavailable' ? 'This app cannot save files. Open the page in a browser to save it.'
        : c === 'too_large' ? 'The file is too large to save here. Try 1080p.' : 'Saving is not available in this view.', c !== 'declined');
    }
    return false;
  }
  if (window.claude) { flashX('This view cannot save files. Open the app in a browser tab, signed in to Claude, and save from Export, Your videos.', true); return false; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000); if (!window.inxpireDesktop) flashX('Saved ' + name + '. Look in your Downloads folder.'); return true;
}
function setMake(k) { ui.make = k; uiSave(); document.querySelectorAll('#exFmt [data-x]').forEach(b => { b.setAttribute('aria-selected', b.dataset.x === k); b.tabIndex = b.dataset.x === k ? 0 : -1; }); document.querySelectorAll('#p-export [data-xp]').forEach(q => { q.hidden = q.dataset.xp !== k; }); paintRanges(true); lenNote(); }
$('exFmt').addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b) setMake(b.dataset.x); });
$('exFmt').addEventListener('keydown', e => { const B = [...$('exFmt').children], i = B.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (i < 0 || !d) return; e.preventDefault(); e.stopPropagation(); const b = B[(i + d + 4) % 4]; setMake(b.dataset.x); b.focus(); });
for (const id of ['gifW', 'gifFps']) $(id).addEventListener('change', lenNote); $('fmt').addEventListener('change', lenNote);
setMake(['mp4', 'gif', 'png', 'still'].includes(ui.make) ? ui.make : 'mp4');
$('bMp4').addEventListener('click', renderMP4);
$('bZip').addEventListener('click', renderZip); $('bGif').addEventListener('click', renderGIF);
$('bStill').addEventListener('click', saveStill);
$('bSave').addEventListener('click', async () => { if (!doneL.length) return; $('bSave').disabled = true; $('dNote').textContent = 'Saving…'; const many = doneL.length > 1, name = many ? cleanName(doneL[0].name.split(' - ')[0]) + ' videos.zip' : doneL[0].name, ok = await saveBlob(many ? await zipOf(doneL) : doneL[0].blob, name); $('bSave').disabled = false; if (ok) { for (const v of doneL) await Vault.mark(v.id); await renderVault(); } $('dNote').textContent = ok ? `Saved. Look for "${name}" in your Downloads folder (Files on iPhone).` : $('xmsg').textContent + ' Your video is still in Export, under Your videos.'; });

/* ---------- start ---------- */
/* ---------- Background studio ---------- */
const curBg = () => st.bgx || Object.assign({}, BG.TEMPLATES.sky, { colors: [st.bg.top, st.bg.mid, st.bg.bottom] });
function ensureBg() { if (!st.bgx) st.bgx = JSON.parse(JSON.stringify(curBg())); return st.bgx; }
let bgCat = 'all', bgHot = null, bgThumbT = 0;
const BG_CATS = [['all', 'All'], ['light', 'Light'], ['dark', 'Dark'], ['bold', 'Bold'], ['light fx', 'Light FX']];
const SNOWS = { snow: { amount: 60, crystals: true, speed: 1, size: 1, wind: 0 }, blizzard: { amount: 190, crystals: false, speed: 3.2, size: 1.15, wind: 0.8 } }, snowKind = () => (!st.snow.on ? '' : st.snow.speed >= 2.2 && Math.abs(st.snow.wind) >= 0.4 ? 'blizzard' : 'snow');
const thumb = (c, b, tt) => { const x = c.getContext('2d'), k = c.width / 1080, H = 1080 * c.height / c.width, z = SNOWS[b.overlay]; x.setTransform(k, 0, 0, k, 0, 0); BG.draw(x, b, tt, 8, 1080, H, null); if (z) Comp.snow(x, { ...z, amount: z.amount * 0.8, color: '#ffffff', size: b.overlay === 'snow' ? 4 : 3 }, tt, 8, 1080, H); };
// a design that covers the whole canvas hides the backdrop, so an effect only shows when it is in front
const covered = () => { const F = Comp.FMT[st.fmt]; return (st.layers || []).some(l => l.type === 'image' && l.on !== false && l.role === 'bg' && as.assets[l.asset] && l.w >= F.W * 0.98); };
function paintOver() { // snow is its own switch; the others take turns
  const b = curBg(), o = b.overlay || 'none', sk = snowKind(); document.querySelectorAll('#bgOvs [data-ov]').forEach(q => { const k = q.dataset.ov; q.setAttribute('aria-pressed', SNOWS[k] ? k === sk : k === 'none' ? o === 'none' && !sk : k === o); });
  $('snowSet').hidden = !sk; $('overSet').hidden = o === 'none'; $('bgFront').checked = !!b.overFront; if (o !== 'none') $('overName').textContent = ([...$('bgOver').options].find(q => q.value === o) || {}).textContent || 'Effect'; paintRanges(true);
}
const OV_DEMO = o => Object.assign({}, BG.TEMPLATES.studio, { type: 'radial', colors: ['#3a3d46', '#17181c', '#0b0c0e'], overlay: o, overlayColor: o === 'leak' ? '#ff8a3d' : o === 'confetti' ? '#c8f135' : '#ffffff', overlayAmt: 0.95, grain: 0, vignette: 0 });
// the small pictures are painted a few at a time, the first moment the tab is open
async function paintThumbs() {
  const run = ++bgThumbT; let at = performance.now();
  for (;;) { // what can be seen comes first
    const L = [...document.querySelectorAll('#p-bgx canvas[data-t]:not([data-ok])')], c = L.find(q => { const r = q.getBoundingClientRect(); return r.width && r.bottom > 40 && r.top < innerHeight; }) || L[0]; if (!c || run !== bgThumbT || busy) return; const b = c.dataset.o ? OV_DEMO(c.dataset.o) : BG.TEMPLATES[c.dataset.t]; thumb(c, b, 2.3); c.dataset.ok = 1;
    if (performance.now() - at > 14) { await new Promise(r => setTimeout(r, 0)); at = performance.now(); }
  }
}
function renderBgLooks() {
  $('bgCat').innerHTML = BG_CATS.map(([k, n]) => `<button type="button" data-cat="${k}" aria-pressed="${bgCat === k}">${n}</button>`).join('');
  const nil = a => `<button type="button" ${a}="none"><i class="nil">${UI.ic('ban', 22)}</i><span>None</span></button>`;
  $('bgTpl').innerHTML = nil('data-tpl') + Object.entries(BG.TEMPLATES).filter(([, v]) => bgCat === 'all' || v.cat === bgCat).map(([k, v]) => `<button type="button" data-tpl="${k}"><canvas width="150" height="112" data-t="${k}"></canvas><span>${v.name}</span></button>`).join('');
  { const L = [...$('bgOver').options].map(o => [o.value, o.textContent]); L.splice(1, 0, ['snow', 'Snow'], ['blizzard', 'Blizzard']); $('bgOvs').innerHTML = L.map(([k, n]) => k === 'none' ? nil('data-ov') : `<button type="button" data-ov="${k}"><canvas width="104" height="78" data-t="1" data-o="${k}"></canvas><span>${n}</span></button>`).join(''); }
  $('bgPal').innerHTML = BG.PALETTES.map((p, i) => `<button type="button" data-pal="${i}" aria-label="Palette ${i + 1}" style="background:linear-gradient(90deg,${p.map((c, j) => `${c} ${j / p.length * 100}% ${(j + 1) / p.length * 100}%`).join(',')})"></button>`).join('');
  if (tab === 'bgx') paintThumbs();
}
// None: takes one part of the backdrop away, or all of it
const bgHas = () => { const b = curBg(), im = b.type === 'image', moving = !b.freeze && (b.type === 'fx' || im ? !im || (b.imgMotion || 'kenburns') !== 'none' : b.type !== 'solid' && (b.type === 'mesh' ? b.anim !== 'none' : (b.anim || 'none') !== 'none')); return { move: moving, over: (b.overlay || 'none') !== 'none' || st.snow.on, finish: b.grain > 0 || b.vignette > 0 || (b.texture || 'none') !== 'none', photo: im && !!as.bgImg, all: b.tpl !== 'none' }; };
function bgNone(k) {
  const b = ensureBg();
  if (k === 'all') { const dark = BG.isDark(b.colors); st.bgx = { type: 'solid', colors: [dark ? '#0e0f0d' : '#ffffff'], overlay: 'none', grain: 0, vignette: 0, texture: 'none', tpl: 'none' }; as.bgImg = null; st.snow.on = false; st.arcs.on = false; if (readable()) renderLines(); }
  else if (k === 'move') { b.freeze = true; if (b.type === 'image') b.imgMotion = 'none'; else b.anim = 'none'; }
  else if (k === 'over') { b.overlay = 'none'; st.snow.on = false; } else if (k === 'fx') b.overlay = 'none';
  else if (k === 'finish') { b.grain = 0; b.vignette = 0; b.texture = 'none'; } else if (k === 'photo') { as.bgImg = null; if (b.type === 'image') b.type = b.base || 'linear'; }
  syncUI(); renderBgUI(); $('bgNote').textContent = k === 'all' ? 'Plain backdrop. Pick any colour here.' : ''; dirty = true; save();
}
$('p-bgx').addEventListener('click', e => { const q = e.target.closest('[data-none]'); if (q) bgNone(q.dataset.none); });
function renderBgUI() {
  if (pkOn) paintPack();
  const b = curBg(); if (!$('bgTpl').children.length) renderBgLooks();
  document.querySelectorAll('#bgTpl [data-tpl]').forEach(q => q.setAttribute('aria-pressed', !!(st.bgx && st.bgx.tpl === q.dataset.tpl)));
  paintOver(); { const has = bgHas(); document.querySelectorAll('#p-bgx [data-none]').forEach(q => { const on = !has[q.dataset.none]; q.setAttribute('aria-pressed', on); q.disabled = on; }); }
  $('bgCols').innerHTML = b.colors.map((c, i) => `<input type="color" data-ci="${i}" value="${c}" aria-label="Colour ${i + 1}">`).join('') + (b.colors.length < 5 ? '<button type="button" id="bgAddC" aria-label="Add a colour" title="Add a colour">+</button>' : '') + (b.colors.length > 1 ? '<button type="button" id="bgDelC" aria-label="Remove the last colour" title="Remove the last colour">−</button>' : '');
  const set = (id, v) => { const e = $(id); if (!e) return; if (e.type === 'checkbox') e.checked = !!v; else e.value = v; }, kind = b.type === 'image' ? (b.base || 'linear') : b.type;
  set('bgType', kind); set('bgAngle', b.angle ?? 180); set('bgAnim', b.anim || 'none'); set('bgSpeed', b.speed || 1); set('bgAmt', b.amt ?? 0.6); set('bgDetail', b.detail || 1);
  set('bgGrain', b.grain || 0); set('bgTex', b.texture || 'none'); set('bgTexAmt', b.texAmt ?? 0.25); set('bgTexC', b.texColor || '#ffffff'); set('bgTexMove', b.texMove); set('bgVig', b.vignette || 0);
  set('bgOver', b.overlay || 'none'); set('bgOverC', b.overlayColor || '#ffffff'); set('bgOverAmt', b.overlayAmt ?? 0.6);
  set('bgFit', b.imgFit || 'cover'); set('bgMotion', b.imgMotion || 'kenburns'); set('bgBlur', b.imgBlur || 0); set('bgDim', b.imgDim || 0); set('bgDimC', b.dimColor || '#000000');
  $('bgImgOpts').hidden = !(b.type === 'image' && as.bgImg); $('bgTexOpts').hidden = !b.texture || b.texture === 'none';
  document.querySelector('#p-bgx .onlyfx').hidden = kind !== 'fx'; document.querySelector('#p-bgx .nofx').hidden = kind === 'fx';
  const pc = v => Math.round(v * 100) + '%', fmt = { vBgAngle: (b.angle ?? 180) + '°', vBgSpeed: (b.speed || 1).toFixed(1) + '×', vBgAmt: pc(b.amt ?? 0.6), vBgDetail: (b.detail || 1).toFixed(2) + '×', vBgGrain: pc(b.grain || 0), vBgTexAmt: pc(b.texAmt ?? 0.25), vBgVig: pc(b.vignette || 0), vBgOverAmt: pc(b.overlayAmt ?? 0.6), vBgBlur: (b.imgBlur || 0) + ' px', vBgDim: pc(b.imgDim || 0) };
  for (const k in fmt) $(k).textContent = fmt[k];
  paintChips();
}
$('bgCat').addEventListener('click', e => { const q = e.target.closest('[data-cat]'); if (!q) return; bgCat = q.dataset.cat; renderBgLooks(); renderBgUI(); $('bgCat').querySelector(`[data-cat="${bgCat}"]`).focus({ preventScroll: true }); });
$('bgTpl').addEventListener('click', e => {
  const btn = e.target.closest('[data-tpl]'); if (!btn) return; if (btn.dataset.tpl === 'none') { bgNone('all'); return; } const T = BG.TEMPLATES[btn.dataset.tpl];
  st.bgx = Object.assign(JSON.parse(JSON.stringify(T)), { tpl: btn.dataset.tpl }); delete st.bgx.cat;
  if (btn.dataset.tpl === 'sky') { st.bgx.colors = [st.bg.top, st.bg.mid, st.bg.bottom]; }
  const dark = BG.isDark(st.bgx.colors); if (dark || T.type === 'fx') st.arcs.on = false; st.snow.color = dark ? '#ffffff' : st.snow.color;
  const hit = readable(); renderBgUI(); syncUI(); renderLines(); $('bgNote').textContent = hit ? 'Text colours were adjusted so they stay readable here.' : ''; dirty = true; save();
});
// words that would vanish on a new backdrop get lighter or darker, keeping their own colour
function readable() {
  const c = document.createElement('canvas'); c.width = 36; c.height = 45; const x = c.getContext('2d', { willReadFrequently: true }), F = Comp.FMT[st.fmt]; x.setTransform(36 / F.W, 0, 0, 45 / F.H, 0, 0);
  try { BG.draw(x, ensureBg(), t, D, F.W, F.H, st.bgx.type === 'image' ? as.bgImg : null); } catch (e) { return false; } const d = x.getImageData(0, 0, 36, 45).data;
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, lum = q => 0.2126 * lin(q[0]) + 0.7152 * lin(q[1]) + 0.0722 * lin(q[2]), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const at = y => { const r = Math.min(40, Math.max(3, Math.round(y / F.H * 45))), L = []; for (let j = r - 3; j <= r + 3; j++) for (let i = 5; i < 31; i++) L.push(lum([0, 1, 2].map(k => d[(j * 36 + i) * 4 + k]))); return L.sort((a, b) => a - b)[L.length >> 1]; }; let hit = false;
  // each line remembers the colours it was given, so going back to the old backdrop brings them back
  const fix = (L, b) => { const up = b < 0.3, to = up ? 255 : 12, good = (v, k) => (up ? lum(v) > b : lum(v) < b) && ratio(lum(v), b) >= k; for (const o of L) { const mine = o.auto && o.auto.out[0] === o.c1 && o.auto.out[1] === o.c2, src = mine ? o.auto.src : [o.c1, o.c2], out = src.map(h => { if (!/^#[0-9a-f]{6}$/i.test(h || '')) return h; const q = rgb(h); if (good(q, up ? 2.2 : 1.4)) return h; for (let m = 0.1; ; m += 0.1) { const v = q.map(z => Math.round(z + (to - z) * Math.min(1, m))); if (good(v, up ? 7 : 4.5) || m > 0.95) return '#' + v.map(z => z.toString(16).padStart(2, '0')).join(''); } }); if (out[0] !== o.c1 || out[1] !== o.c2) hit = true; [o.c1, o.c2] = out; if (out[0] === src[0] && out[1] === src[1]) delete o.auto; else o.auto = { src, out }; } };
  const hy = Anim.at(st, 'head', t).y, ys = st.head.lines.map((l, i) => at(hy + i * st.head.size * st.head.lh)).sort((a, b) => a - b); fix(st.head.lines, ys[ys.length >> 1]); st.layers.forEach(l => { if (l.type === 'text' && !(l.box && l.box.on) && !(l.stroke && l.stroke.on) && !(l.extrude && l.extrude.on)) fix([l], at(l.y)); }); return hit;
}
// a look or an effect plays while the pointer is on it
$('p-bgx').addEventListener('pointerover', e => { const q = e.target.closest('[data-tpl],[data-ov]'), c = q && q.querySelector('canvas'); if (c === bgHot || (e.pointerType && e.pointerType !== 'mouse')) return; bgHot = c; if (!c || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const t0 = performance.now(), b = c.dataset.o ? OV_DEMO(c.dataset.o) : BG.TEMPLATES[c.dataset.t]; (function go(n) { if (bgHot !== c || !c.isConnected || busy) return; thumb(c, b, (2.3 + (n - t0) / 1000) % 8); requestAnimationFrame(go); })(t0); });
$('p-bgx').addEventListener('pointerleave', () => { bgHot = null; });
$('bgOvs').addEventListener('click', e => {
  const q = e.target.closest('[data-ov]'); if (!q) return; const k = q.dataset.ov, S = st.snow;
  if (SNOWS[k]) { if (snowKind() === k) S.on = false; else { const was = S.on; Object.assign(S, SNOWS[k], { on: true }); if (!was) S.color = covered() || BG.isDark(curBg().colors) ? '#ffffff' : lum(S.color) > 0.88 ? '#9CC6EE' : S.color; } syncUI(); renderBgUI(); dirty = true; save(); return; }
  if (k === 'none' || k === curBg().overlay) { bgNone(k === 'none' ? 'over' : 'fx'); return; }
  const b = ensureBg(); if (covered()) b.overFront = true; b.overlay = k; if (k === 'leak' && (!b.overlayColor || b.overlayColor === '#ffffff')) b.overlayColor = '#ff8a3d'; else if (k !== 'leak' && b.overlayColor === '#ff8a3d') b.overlayColor = '#ffffff'; delete b.tpl; syncUI(); renderBgUI(); dirty = true; save();
});
$('bgFront').addEventListener('change', e => { ensureBg().overFront = e.target.checked; dirty = true; save(); });
const bgSetCols = (c, note) => { const b = ensureBg(); b.colors = c.slice(0, 5); delete b.tpl; if (readable()) renderLines(); renderBgUI(); syncUI(); $('bgNote').textContent = note || ''; dirty = true; save(); };
$('bgPal').addEventListener('click', e => { const q = e.target.closest('[data-pal]'); if (q) bgSetCols(BG.PALETTES[+q.dataset.pal]); });
$('bgMix').addEventListener('click', () => { const c = curBg().colors; bgSetCols([...c.slice(1), c[0]]); });
$('bgMatch').addEventListener('click', () => { const p = flyerPalette(); if (!p) { $('bgNote').textContent = 'Add flyers or open a design first.'; return; } bgSetCols(p, 'Colours taken from your flyers.'); });
$('backMatch').addEventListener('click', () => { // the liveliest colour on the flyers, dark enough for a white logo
  const p = flyerPalette(); if (!p) { UI.toast('Add flyers or open a design first'); return; } const live = c => { const q = hexRGB(c), hi = Math.max(...q), lo = Math.min(...q); return (hi - lo) / 255 - Math.max(0, lum(c) - 0.6) * 1.5; }; st.back.color = [...p].sort((a, b) => live(b) - live(a))[0]; if (st.back.mode === 'white' || st.back.mode === 'image') st.back.mode = 'plain'; syncUI(); buildBack(); dirty = true; save();
});
function flyerPalette() { // the strongest colours in the flyers or the open PSD, dark to light
  const pics = [...(wing === 'psd' ? [] : flyers).slice(0, 8).map(f => f.bmp || f.img || f.cv || f.canvas), ...psdLayers().slice(0, 12).map(l => as.assets[l.asset])].filter(Boolean); if (!pics.length) return null;
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d', { willReadFrequently: true }), bin = {};
  for (const p of pics) { x.clearRect(0, 0, 32, 32); try { x.drawImage(p, 0, 0, 32, 32); } catch (e) { continue; } const d = x.getImageData(0, 0, 32, 32).data; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; const R = d[i], G = d[i + 1], B = d[i + 2], M = Math.max(R, G, B), C = M - Math.min(R, G, B), h = C < 26 ? 12 : Math.floor(((M === R ? ((G - B) / C + 6) % 6 : M === G ? (B - R) / C + 2 : (R - G) / C + 4) * 2)) % 12, k = h + '|' + Math.floor((0.3 * R + 0.59 * G + 0.11 * B) / 64), q = bin[k] || (bin[k] = [0, 0, 0, 0]), w = 0.35 + C / 255; q[0] += R * w; q[1] += G * w; q[2] += B * w; q[3] += w; } }
  const L = Object.values(bin).sort((a, b) => b[3] - a[3]).map(q => q.slice(0, 3).map(v => Math.round(v / q[3]))), out = []; for (const q of L) { if (out.every(o => Math.hypot(o[0] - q[0], o[1] - q[1], o[2] - q[2]) > 58)) out.push(q); if (out.length === 4) break; }
  if (!out.length) return null; while (out.length < 3) out.push(out[0].map(v => Math.round(v + (255 - v) * 0.45 * out.length)));
  return out.sort((a, b) => (a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11) - (b[0] * 0.3 + b[1] * 0.59 + b[2] * 0.11)).map(q => '#' + q.map(v => Math.min(255, v).toString(16).padStart(2, '0')).join(''));
}
function bgMode(dark) { const b = ensureBg(); if (BG.isDark(b.colors) === dark) { $('bgNote').textContent = dark ? 'It is already dark.' : 'It is already light.'; return; } b.colors = BG.flip(b.colors); if (b.overlayColor) b.overlayColor = dark ? (BG.isDark([b.overlayColor]) ? '#ffffff' : b.overlayColor) : (BG.isDark([b.overlayColor]) ? b.overlayColor : '#333333'); delete b.tpl; $('bgNote').textContent = ''; if (readable()) renderLines(); renderBgUI(); dirty = true; save(); }
$('bgLight').addEventListener('click', () => bgMode(false));
$('bgDark').addEventListener('click', () => bgMode(true));
$('bgCols').addEventListener('input', e => { const i = e.target.dataset.ci; if (i === undefined) return; const b = ensureBg(); b.colors[+i] = e.target.value; delete b.tpl; dirty = true; });
$('bgCols').addEventListener('change', () => { save(); renderBgUI(); });
$('bgCols').addEventListener('click', e => {
  const b = ensureBg();
  if (e.target.id === 'bgAddC') { b.colors.push(b.colors[b.colors.length - 1]); }
  else if (e.target.id === 'bgDelC') { b.colors.pop(); } else return;
  delete b.tpl; renderBgUI(); dirty = true; save();
});
const BGB = [['bgType', 'type'], ['bgAngle', 'angle', 1], ['bgAnim', 'anim'], ['bgSpeed', 'speed', 1], ['bgAmt', 'amt', 1], ['bgDetail', 'detail', 1], ['bgGrain', 'grain', 1], ['bgTex', 'texture'], ['bgTexAmt', 'texAmt', 1], ['bgTexC', 'texColor'], ['bgTexMove', 'texMove', 2], ['bgVig', 'vignette', 1],
  ['bgOver', 'overlay'], ['bgOverC', 'overlayColor'], ['bgOverAmt', 'overlayAmt', 1], ['bgFit', 'imgFit'], ['bgMotion', 'imgMotion'], ['bgBlur', 'imgBlur', 1], ['bgDim', 'imgDim', 1], ['bgDimC', 'dimColor']];
for (const [id, key, num] of BGB) {
  const el = $(id), on = () => {
    const b = ensureBg(), v = num === 2 ? el.checked : num ? +el.value : el.value;
    if (['speed', 'anim', 'imgMotion', 'type'].includes(key)) delete b.freeze;
    if (key === 'type' && b.type === 'image') b.base = v; else b[key] = v;
    if (key === 'type' && (v === 'mesh' || v === 'fx') && b.colors.length < 3) b.colors.push('#7c5cff', '#20c6b6');
    if (key === 'type' && v === 'fx' && !b.look) b.look = 'liquid'; if (key === 'type') delete b.tpl;
    dirty = true;
  };
  el.addEventListener('input', () => { on(); if (num === 1) renderBgUI(); });
  el.addEventListener('change', () => { on(); renderBgUI(); save(); });
}
$('bgImgFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    as.bgImg = await createImageBitmap(f);
    const b = ensureBg(); if (b.type !== 'image') b.base = b.type; b.type = 'image'; b.imgMotion = b.imgMotion || 'kenburns'; b.imgFit = b.imgFit || 'cover'; delete b.tpl;
    renderBgUI(); dirty = true; save();
  } catch (er) { flashX('That image could not be read.', true); }
});
$('bgImgOff').addEventListener('click', () => bgNone('photo'));
// light or dark app
function applyTheme(m, kept) {
  document.documentElement.dataset.theme = m === 'light' ? 'light' : 'dark';
  $('bTheme').setAttribute('aria-label', m === 'light' ? 'Switch app to dark mode' : 'Switch app to light mode');
  $('bTheme').innerHTML = m === 'light' ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/></svg>' : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/></svg>';
  if (!kept) Prefs.set('theme', m);
  tlW && tlW.draw(); grW && grW.draw();
}
$('bTheme').addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'));

/* ---------- reset everything ---------- */
function resetAll(keepFlyers) {
  const fmt = st.fmt;
  st = wing === 'psd' ? alike(st, psdDoc(fmt)) : DEF(fmt);
  as.bgImg = null; ticks.clear();
  if (wing === 'psd') { lastPsd = null; $('boardsCard').hidden = true; $('boardHint').hidden = true; smMsg(''); } else if (!keepFlyers) flyers = [];
  sel = null; curL = 'head'; selKey = -1; t = 0;
  buildBack(); rebuild(); renderList(); syncUI(); renderLayers(); layerOptions(); renderSmart(); renderBgUI(); loadFont();
  if (tlW) tlW.clearPicked();
  dirty = true; save(); setPlaying(true);
}
$('bResetAll').addEventListener('click', e => { e.stopPropagation(); const m = $('resetMenu'); m.hidden = !m.hidden; $('bResetAll').setAttribute('aria-expanded', String(!m.hidden)); });
$('resetMenu').addEventListener('click', e => { const b = e.target.closest('[data-reset]'); if (!b) return; $('resetMenu').hidden = true; $('bResetAll').setAttribute('aria-expanded', 'false'); resetAll(b.dataset.reset === 'keep'); });
document.addEventListener('click', e => { if (!e.target.closest('.resetwrap')) { $('resetMenu').hidden = true; $('bResetAll').setAttribute('aria-expanded', 'false'); } });

/* ---------- Smart PSD: an AI on this device labels every layer, then each role gets its own animation ---------- */
const ROLES = { bg: 'Background', woman: 'Woman', man: 'Man', person: 'Person', product: 'Product / object', headline: 'Headline', text: 'Text', logo: 'Logo', button: 'Button / CTA', sticker: 'Sticker / icon', shape: 'Shape / decor', skip: 'Leave still' };
let retry = null; // the file to open again when only the network failed
function smMsg(s) { $('smMsg').textContent = s; $('smAgain').hidden = true; }
$('smAgain').addEventListener('click', () => { const f = retry; retry = null; if (f) smartOpen(f); });
const psdLayers = () => (st.layers || []).filter(l => l.type === 'image' && l.psd);
function geomOf(l) {
  const F = Comp.FMT[st.fmt], img = as.assets[l.asset], w = l.w, h = img ? l.w * img.height / img.width : l.w;
  return { w, h, area: w * h / (F.W * F.H), cx: l.x / F.W, cy: l.y / F.H, ar: w / Math.max(1, h) };
}
let looks = new WeakMap(); // what the AI saw in each picture, kept while the page is open
function smartItems() {
  const F = Comp.FMT[st.fmt], L = psdLayers();
  return L.map((l, i) => { const img = as.assets[l.asset], g = geomOf(l); return { l, img, g: { w: g.w / F.W, h: g.h / F.H, cx: g.cx, cy: g.cy, ar: g.ar, z: L.length > 1 ? i / (L.length - 1) : 0 } }; }).filter(q => q.img);
}
// the bigger AI is for computers: a phone keeps the small one
const canBig = !matchMedia('(pointer: coarse)').matches && (navigator.deviceMemory || 8) >= 4, bigPick = () => { try { return localStorage.getItem('inxpire-ai-size') || ''; } catch (e) { return ''; } }, thrifty = () => { const c = navigator.connection; return !!c && (c.saveData || /2g|3g/.test(c.effectiveType || '')); }, bigOn = () => canBig && !Vision.weak && (bigPick() || (window.INXPIRE_APP === 'desktop' || !thrifty() ? 'big' : 'small')) === 'big'; // on a slow or paid connection it waits to be switched on
$('smBig').checked = bigOn(); $('smBigRow').hidden = $('smBigNote').hidden = !canBig; if (window.INXPIRE_APP) $('smBigNote').textContent = 'Sees your layers better and names more objects. It is already inside this app.'; else if (window.INXPIRE_HOSTED) $('smBigNote').textContent = $('smBigNote').textContent.replace(/\d+ MB/, '40 MB');
const BIGN = $('smBigNote').textContent;
$('smBig').addEventListener('change', async e => { try { localStorage.setItem('inxpire-ai-size', e.target.checked ? 'big' : 'small'); } catch (er) { /* only remembered for now */ } looks = new WeakMap(); if (psdLayers().length && !busy) { e.target.disabled = true; try { await detectAll(); } finally { e.target.disabled = false; } } });
// the smaller AI answers at once. The bigger one comes in the background, then takes a second look if nothing was changed by hand
let bigBusy = false;
function bringBig() {
  if (bigBusy) return; bigBusy = true; let at = 0;
  Vision.fetchPlus(p => { if (p - at > 0.02) { at = p; $('smBigNote').textContent = `The bigger AI is coming: ${Math.round(p * 100)}%. Keep working.`; } }).then(async () => {
    bigBusy = false; $('smBigNote').textContent = BIGN; if (!bigOn() || wing !== 'psd' || busy || !psdLayers().length || $('smMode').value === 'manual' || Home.on) return; for (let k = 0; k < 80 && !aiMark; k++) await sleep(300); const mark = aiMark; if (!mark || mark.at !== hist[hi] || mark.from !== st.from) return;
    const said = $('smMsg').textContent, todo = smartItems().filter(q => q.l.psd.text == null), seen = new WeakMap(), still = () => wing === 'psd' && !busy && !saveT && hist[hi] === mark.at && st.from === mark.from; if (!todo.length) return;
    await Vision.load(null, true); await Vision.look(todo.slice(0, 1)); const T0 = performance.now(); await Vision.look(todo.slice(0, 1)); if (performance.now() - T0 > 2500) { try { localStorage.setItem('inxpire-ai-size', 'small'); } catch (e) { /* only remembered for now */ } $('smBig').checked = false; return; } // too slow on this computer: the smaller one stays
    const R = await Vision.look(todo); todo.forEach((q, n) => seen.set(q.img, R[n])); if (!still()) return; looks = seen; const was = psdLayers().map(l => l.role + l.name).join(), n = $('smFeel').value, at = hi; await detectAll(); if (psdLayers().map(l => l.role + l.name).join() !== was) { $('smFeel').value = n; smartAnimate(); } else smMsg(said);
    if (saveT) { clearTimeout(saveT); saveT = 0; persist(); } hist.length = at + 1; hi = at; hist[hi].s = JSON.stringify(st); undoBtns(); aiMark = { at: hist[hi], from: st.from }; // Undo goes past it, as if it had been seen right the first time
  }).catch(e => { console.warn(e); bigBusy = false; $('smBigNote').textContent = BIGN; });
}
let aiMark = null; // the design exactly as the AI left it
// a layer nobody named ("Layer 7", "image 3") gets the name of what is in it
function nameLayers(items) {
  const n = {}, used = new Set(psdLayers().filter(l => !l.auto && !Smart.plainName(l.name)).map(l => l.name.toLowerCase())), W = { bg: 'Background', woman: 'Woman', man: 'Man', person: 'Person', headline: 'Headline', text: 'Text', logo: 'Logo', button: 'Button', sticker: 'Sticker', shape: 'Shape', product: 'Object' };
  for (const { l, look, role } of items) {
    if (!(l.auto || Smart.plainName(l.name))) continue; if (l.psd.text) { const w = l.psd.text.replace(/\s+/g, ' ').trim().slice(0, 32); if (w) { l.name = w; l.auto = 1; } continue; } const [seen, p] = look && look.top && look.top[0] && look.top[0][0] ? look.top[0] : ['', 0], sure = /product|sticker/.test(role) ? p > (Vision.plus ? 0.3 : 0.5) : false, base = sure ? (/[A-Z]/.test(seen) ? seen : seen[0].toUpperCase() + seen.slice(1)) : W[role]; if (!base) continue;
    let v = base, i = n[base] || 0; do { i++; v = i > 1 ? `${base} ${i}` : base; } while (used.has(v.toLowerCase()) && i < 99); n[base] = i; l.name = v; l.auto = 1;
  }
}
async function detectAll() {
  psdLayers().forEach(l => { delete l.tie; });
  const items = smartItems();
  if (!items.length) { smMsg('Open a design first.'); return; }
  const manual = $('smMode').value === 'manual'; let ok = false;
  if (!manual) {
    const want = bigOn(), big = want && (window.INXPIRE_APP === 'desktop' || Vision.here); if (want && !big) bringBig(); const lead = window.INXPIRE_APP ? 'Starting the layer AI…' : `Loading the ${big ? 'bigger ' : ''}layer AI on this device${big ? '' : ' (about 10 MB, only the first time)'}…`; smMsg(lead);
    const pct = p => smMsg(`${lead.replace(/ \(.*\)|…/g, '')}… ${Math.round(p * 100)}%`); try { try { await Vision.load(pct, big); } catch (e) { if (!big) throw e; console.warn(e); if (!Vision.weak) UI.toast('The bigger AI could not load, so the smaller one is working'); await Vision.load(pct, false); } ok = true; } catch (e) { smMsg('The AI could not start: ' + e.message + '. Using layer names, sizes and shapes instead.'); }
  }
  const todo = items.filter(q => q.l.psd.text == null && !looks.has(q.img));
  if (ok) {
    try { smMsg(`Looking at ${todo.length} layer${todo.length === 1 ? '' : 's'}…`); const T0 = performance.now(), R = await Vision.look(todo, p => smMsg(`Looking at your layers… ${Math.round(p * 100)}%`)); if (Vision.plus && todo.length > 1 && (performance.now() - T0) / todo.length > 3000) { try { localStorage.setItem('inxpire-ai-size', 'small'); } catch (e) { /* only remembered for now */ } $('smBig').checked = false; UI.toast('The bigger AI is slow on this computer, so the smaller one is used from now on'); } todo.forEach((q, i) => looks.set(q.img, R[i])); } catch (e) { console.warn(e); ok = false; }
  }
  items.forEach(q => { q.look = looks.get(q.img) || null; q.pre = q.look ? q.look.pre : Vision.prep(q.img); });
  Smart.assign(items);
  Smart.units(items).forEach(u => { if (u.ghost) u.m.forEach(q => { q.why += ' · locked to its background photo'; }); else if (u.m.filter(q => q.twin).length) u.m.forEach(q => { if (q !== u.lead) q.why += ' · same photo, moves together'; }); });
  for (const q of items) if (!(manual && q.l.role)) { q.l.role = q.role; q.l.roleWhy = q.why; }
  nameLayers(items); renderSmart(); smMsg('Done. Check the roles below, change any that are wrong, then press Animate.'); save();
}
/* ---------- several PSD layers as one: merged here, split back whenever you like ---------- */
const ticks = new Set(); let anchor = null, nameTyped = false; // the chosen layers, and where a Shift-click starts from
const chosen = () => (ticks.size > 1 && ticks.has(sel) ? Anim.ids(st).filter(id => ticks.has(id)) : sel ? [sel] : []); // front to back
const canJoin = ids => ids.length > 1 && ids.every(id => { const l = layerById(id); return l && l.type === 'image' && l.psd; });
// the way Photoshop and After Effects do it: click for one, Ctrl or Cmd to add or take away, Shift for everything between
const chooseSet = ids => { if (!ids.length) return; pick(ids[0]); if (ids.length > 1) chooseRow(ids[ids.length - 1], { shiftKey: true }, ids); };
function chooseRow(id, e, list) {
  const was = ticks.size, tog = e.ctrlKey || e.metaKey || e.toggle;
  if (e.shiftKey && !e.toggle) { const a = list.indexOf(anchor), z = list.indexOf(id); if (a < 0) return pick(id); if (!tog) ticks.clear(); list.slice(Math.min(a, z), Math.max(a, z) + 1).forEach(q => ticks.add(q)); }
  else if (tog) { if (sel && list.includes(sel)) ticks.add(sel); if (ticks.has(id) && ticks.size > 1) ticks.delete(id); else ticks.add(id); anchor = id; }
  else return pick(id);
  sel = curL = ticks.has(id) ? id : [...ticks].pop(); selKey = -1; nameTyped = false; if (tlW) tlW.clearPicked();
  if (ticks.size > 1 && was < 2 && wing === 'psd' && playing) { setPlaying(false); t = D * 0.55; } // the whole design in view while choosing
  dirty = true; renderLayers(); if (animOn()) { layerOptions(); renderFX(); }
}
const mergeOf = id => (st.merges || []).find(m => m.id === id && m.on && layerById(id)) || null;
const LEAD = ['bg', 'woman', 'man', 'person', 'product', 'headline', 'logo', 'button', 'text', 'sticker', 'shape', 'skip'];
function flattenLayers(L) { // bottom to top, at the sharpness of the sharpest picture
  const B = L.map(l => { const i = as.assets[l.asset], w = l.w * l.xf.s, h = w * i.height / i.width, a = l.xf.r * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); const p = Fx.live(l).length ? Fx.reach(l) : 0; return { i, w, h, a, bw: w * c + h * s + p * 2, bh: w * s + h * c + p * 2, l }; });
  const x0 = Math.min(...B.map(q => q.l.x - q.bw / 2)), y0 = Math.min(...B.map(q => q.l.y - q.bh / 2)), x1 = Math.max(...B.map(q => q.l.x + q.bw / 2)), y1 = Math.max(...B.map(q => q.l.y + q.bh / 2)), W = x1 - x0, H = y1 - y0, k = Math.min(Math.max(1, ...B.map(q => q.i.width / q.w)), 4096 / Math.max(W, H));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  B.forEach((q, n) => { if (Fx.live(q.l).length) { const l = q.l, m = { x: l.x - x0, y: l.y - y0 }, i = Fx.picture(l, q.i), w = q.w, h = q.h; Fx.layer(x, { ...l, efx: l.efx.map(e => ({ ...e, when: 'always', follow: false })), blend: n ? l.blend : 'normal' }, z => { z.translate(m.x, m.y); z.rotate(q.a); z.globalAlpha = l.xf.o; z.drawImage(i, -w / 2, -h / 2, w, h); return { x: m.x - w / 2, y: m.y - h / 2, w, h }; }, { k, F: { W, H }, t: 0, span: [0, 1], turn: true }); return; }
    x.setTransform(k, 0, 0, k, (q.l.x - x0) * k, (q.l.y - y0) * k); x.rotate(q.a); x.globalAlpha = q.l.xf.o; x.globalCompositeOperation = n && q.l.blend && q.l.blend !== 'normal' ? q.l.blend : 'source-over'; x.drawImage(q.i, -q.w / 2, -q.h / 2, q.w, q.h); });
  return { c, x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: W };
}
const inOrder = () => st.layers.sort((a, b) => st.order.indexOf(a.id) - st.order.indexOf(b.id)); // the list, the timeline and the picture agree on what is in front
function mergeName(ids) { const L = ids.map(layerById), g = L.map(l => (l.psd.group || '').split(' / ').pop()); if (g[0] && g.every(q => q === g[0])) return g[0].slice(0, 40); const t = L.map(l => (l.psd.text || '').trim()).filter(Boolean).sort((a, b) => b.length - a.length); const lead = LEAD.find(r => L.some(l => l.role === r)), one = L.find(l => l.role === lead); if (lead === 'button') return 'Button'; if (t.length === L.length) return t.reverse()[0].split(/\s+/).slice(0, 4).join(' ').slice(0, 40); return ((one && one.name) || 'Layer').slice(0, 30) + ' group'; }
// m is an earlier merge being switched on again; otherwise a new one is made
function joinLayers(ids, name, m) {
  const at = ids.map(id => st.order.indexOf(id)).sort((a, b) => a - b), list = at.map(i => layerById(st.order[i])); if (at[0] < 0 || list.length < 2 || list.some(l => !l || !as.assets[l.asset])) return null;
  const F = flattenLayers(list), was = st.order.slice(), top = at[at.length - 1], gap = st.order.slice(at[0], top).some(id => { const q = layerById(id); if (!q || ids.includes(id) || q.on === false) return false; const g = geomOf(q); return Math.abs(q.x - F.x) < (g.w + F.w) / 2 && Math.abs(q.y - F.y) < (g.h + F.w * F.c.height / F.c.width) / 2; });
  const role = LEAD.find(r => list.some(l => l.role === r)), text = list.map(l => l.psd.text).filter(Boolean).join(' '), sizes = list.map(l => l.psd.size || 0), l = imageLayer(m && m.asset && !as.assets[m.asset] ? (as.assets[m.asset] = F.c, m.asset) : newAsset(F.c), F.c, { name: (name || mergeName(ids)).slice(0, 60), x: F.x, y: F.y, w: F.w, psd: { name: name || '', group: list.every(q => q.psd.group === list[0].psd.group) ? list[0].psd.group : '', text: text || null, size: Math.max(...sizes), vector: list.every(q => q.psd.vector), smart: false, clips: 0 } });
  if (m) l.id = m.id; l.role = m && m.role ? m.role : role; l.roleWhy = `${list.length} layers in one`; if (list.every(q => q.blend === list[0].blend) && list[0].blend !== 'normal') l.blend = list[0].blend;
  const parts = list.map(q => { const c = deep(q); delete c.mo; delete c.fx; delete c.reveal; return c; }); st.layers = st.layers.filter(q => !ids.includes(q.id)); st.layers.push(l); st.order.splice(top + 1, 0, l.id); st.order = st.order.filter(id => !ids.includes(id)); ids.forEach(id => { delete st.anim[id]; });
  swapSteps(ids, [l.id]);
  if (m) Object.assign(m, { on: true, parts, was, name: l.name }); else (st.merges = st.merges || []).push({ id: l.id, name: l.name, on: true, parts, was }); inOrder(); return { l, gap };
}
function splitLayer(id, keep) { // back to the separate layers, each in its old place; keep: remembered, so the switch can merge them again
  const m = mergeOf(id); if (!m) return false; const l = layerById(id); m.name = l.name; m.role = l.role; let i = st.order.indexOf(id); st.layers = st.layers.filter(q => q.id !== id); st.order = st.order.filter(q => q !== id); delete st.anim[id];
  for (const p of m.parts) { st.layers.push(deep(p)); const w = m.was.indexOf(p.id); let j = -1; for (let k = w - 1; k >= 0 && j < 0; k--) j = st.order.indexOf(m.was[k]); st.order.splice(j < 0 ? (w <= 0 ? 0 : Math.min(i, st.order.length)) : j + 1, 0, p.id); }
  swapSteps([id], m.parts.map(p => p.id)); inOrder(); if (keep) m.on = false; else st.merges = st.merges.filter(q => q !== m); if (sel === id) sel = null; if (curL === id) curL = m.parts[0].id; return true;
}
function mergeDone(msg) { ticks.clear(); if (sel) ticks.add(sel); anchor = sel; nameTyped = false; selKey = -1; renderSmart(); renderLayers(); layerOptions(); if (psdLayers().some(l => l.mo)) smartAnimate(); dirty = true; after(msg); }
function mergeNow(ids, name) { const r = joinLayers(ids, name); if (!r) return UI.toast('Those layers could not be merged'); st.mergeOn = true; sel = curL = r.l.id; mergeDone(r.gap ? 'Merged. A layer that sat between them is now behind' : `Merged ${ids.length} layers into “${r.l.name}”`); }
function paintTicks() {
  for (const id of [...ticks]) if (!st.order.includes(id)) ticks.delete(id); const C = chosen(), n = C.length, ok = canJoin(C);
  $('layerList').querySelectorAll('li[data-id]').forEach(li => { const on = C.includes(li.dataset.id) || (!C.length && li.dataset.id === curL); li.classList.toggle('on', on); li.classList.toggle('many', on && n > 1); li.setAttribute('aria-selected', String(on)); });
  placeList(); $('mBar').hidden = n < 2; $('lyDock').hidden = n < 2 || tab !== 'layers' || !mobile(); lyTools(C, ok); $('mName').hidden = $('mGo').hidden = !ok; $('mCount').hidden = ok; $('mCount').textContent = `${n} layers`; UI.say($('mGo'), `Merge ${n}`); if (!nameTyped) $('mName').value = ok ? mergeName(C) : ''; drawGuides(); tlW && tlW.draw();
}
function mergeTips() { // layers that already belong together: a Photoshop folder, or a button and its words
  const L = psdLayers().filter(l => !mergeOf(l.id)), out = [], G = {}; for (const l of L) if (l.psd.group && l.role !== 'bg') (G[l.psd.group] = G[l.psd.group] || []).push(l.id); for (const g in G) if (G[g].length > 1 && G[g].length < Math.max(3, L.length - 1)) out.push([g.split(' / ').pop().slice(0, 22), G[g]]);
  for (const b of L.filter(l => l.role === 'button')) { const g = geomOf(b), W = L.filter(q => q !== b && (q.psd.text || q.role === 'text' || q.role === 'sticker') && Math.abs(q.x - b.x) < g.w / 2 && Math.abs(q.y - b.y) < g.h / 2).map(q => q.id); if (W.length && !out.some(o => o[1].includes(b.id))) out.push(['Button and its words', [b.id, ...W]]); }
  return out.slice(0, 6);
}
const roleSize = r => { const o = r.options[r.selectedIndex]; r.style.setProperty('--n', o ? o.textContent.length : 8); }; // the box is as wide as the word in it
function renderSmart() {
  const L = psdLayers().slice().reverse(), mg = !!st.mergeOn; $('mgOn').checked = mg; $('mgHelp').hidden = !mg;
  if (mg) { const T = mergeTips(); $('mgNote').textContent = T.length ? 'Pick two or more in the Layers list, or start from one of these:' : 'Pick two or more in the Layers list, name them, then merge. They move as one.'; $('mgTips').replaceChildren(...T.map(([n, ids]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = `${n} (${ids.length})`; b.dataset.ids = ids.join(); return b; })); $('mgTips').hidden = !T.length; $('mgHelp').hidden = !T.length; }
  $('smGo').disabled = !L.length; $('smDock').hidden = !L.length; $('smPsd').closest('.card').classList.toggle('got', !!L.length); UI.say($('smPsd').previousElementSibling, L.length ? 'Open another design' : 'Open a design'); for (const id of ['smRoles', 'smTime']) $(id).hidden = !L.length; $('entGo').hidden = !L.length; renderLayers(); paintFin();
}
$('mgOn').addEventListener('change', e => { // off: every merged layer goes back to its parts, and on again puts them together
  const on = e.target.checked, M = st.merges || []; st.mergeOn = on; let n = 0; if (!on) { for (const m of [...M].reverse()) if (m.on && splitLayer(m.id, true)) n++; } else for (const m of M) if (!m.on && joinLayers(m.parts.map(p => p.id), m.name, m)) n++;
  if (n) mergeDone(on ? `${n} merged layer${n > 1 ? 's are' : ' is'} back` : 'Merging is off. The layers are separate again'); else { renderSmart(); dirty = true; save(); }
});
$('mgTips').addEventListener('click', e => { const q = e.target.closest('[data-ids]'); if (!q) return; chooseSet(q.dataset.ids.split(',')); });
$('mName').addEventListener('input', e => { nameTyped = !!e.target.value.trim(); }); $('mName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('mGo').click(); } });
$('mGo').addEventListener('click', () => joinChosen($('mName').value.trim())); $('mClr').addEventListener('click', () => pick(null));
function joinChosen(name) { const C = chosen(); if (canJoin(C)) mergeNow(C, name); else UI.toast(C.length > 1 ? 'Only layers from a design can be merged' : 'Pick two or more layers first'); }
$('layerList').addEventListener('change', e => { const li = e.target.closest('li[data-id]'); if (!li || e.target.tagName !== 'SELECT') return; const l = layerById(li.dataset.id); l.role = e.target.value; l.roleWhy = 'set by you'; const C = chosen(); if (C.length > 1 && C.includes(l.id)) { for (const id of C) { const q = layerById(id); if (q && q.psd) { q.role = l.role; q.roleWhy = l.roleWhy; } } renderSmart(); } else { e.target.title = 'Why: set by you'; roleSize(e.target); } save(); });


let smSeed = 0;
function smartAnimate() {
  const items = smartItems(), F = Comp.FMT[st.fmt];
  if (!items.length) return smMsg('Open a design first.');
  if (items.some(q => !q.l.role)) return smMsg('Some layers have no role yet. Press Detect, or pick roles yourself.');
  st.len = +$('smLen').value; rebuild();
  items.forEach(q => { q.role = q.l.role; q.look = looks.get(q.img) || { pre: Vision.prep(q.img), top: [['', 0]], woman: 0.5 }; });
  items.forEach(q => { delete q.l.reveal; delete q.l.mo; delete st.anim[q.l.id]; });
  Smart.choose.file = lastPsd ? lastPsd.file.name : ''; Smart.choose.kind = $('smKind').value; const go = items.filter(q => q.role !== 'skip'), R = Smart.plan(go, { D, F, style: $('smFeel').value, seed: smSeed, favs: favs.motions, cam: +$('smCam').value, light: +$('smLight').value, dust: +$('smDust').value, loop: $('smLoop').checked, out: $('smOut').checked });
  for (const q of go) { const r = R.out[q.l.id]; if (!r) continue; r.keys.sort((a, c) => a.t - c.t); st.anim[q.l.id] = r.keys; q.l.mo = Motion.stamp(r.mo, r.keys); }
  st.sets = Smart.units(go).map(u => u.m.map(q => q.l.id)).filter(u => u.length > 1); st.apart = (st.apart || []).filter(id => layerById(id)); st.units = Smart.units(go, true).map(g => g.map(q => q.l.id)).filter(g => !g.some(id => st.apart.includes(id))); st.loose = true; const late = spreadOut(R.read.slack); if (R.read.slack >= 0) R.read.slack = Math.max(0, R.read.slack - late);
  st.slots = unitsOf().map(startU).filter(v => v !== null).sort((a, b) => a - b); for (const id of st.still) if (layerById(id)) keepStill(id); if (st.stepOn) applySteps(savedSteps());
  feelAuto = R.style; paintFeel(); selKey = -1; t = 0; setPlaying(true); renderLayers(); layerOptions(); dirty = true; save();
  if (isEasy()) smMsg(`${R.label}${R.why ? `, picked for ${R.why}` : ''}.${R.read.slack >= 0 ? '' : ' Make the video a little longer so people can read everything.'}`); else smMsg(`${R.label}${R.why ? `, picked for ${R.why}` : ''}. ${go.length} layers, each one on its own. ${R.read.slack >= 0 ? 'Every line stays up long enough to read.' : `“${R.read.name}” is only up for ${Math.max(0, R.read.hold).toFixed(1)} s. Raise Length so people can read it.`} Shuffle for another take, or fine-tune on the timeline.`);
}
/* ---------- sound effects: one short sound for each thing that moves ---------- */
const hashOf = q => { let h = 7; for (const c of String(q)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h % 1000) / 1000; };
function soundFor(l, u) { // what this layer would sound like if nobody chose
  if (l.snd) return l.snd; const F = Comp.FMT[st.fmt]; if (l.type === 'text') { const n = (TextFX.inOf(l.anim.in) || {}).label || l.anim.in; return /type/i.test(n) ? 'type' : /stomp|slam|punch|drop|rush/i.test(n) ? 'hit' : /pop|elastic|bounce|spring/i.test(n) ? 'pop' : /glitch/i.test(n) ? 'glitch' : 'swish'; }
  const m = l.mo || {}, I = m.in || {}, k = I.type || '', r = l.role || '', big = l.w / F.W > 0.45; if (k === 'type') return 'type'; if (k === 'glitch') return 'glitch';
  if (r === 'headline') return /stomp|rush|dolly|drop|solo|zoom|elastic|echo|roll/.test(k) ? 'hit' : /glow|blurup|track/.test(k) ? 'whoosh' : 'swish'; if (r === 'text') return /stomp|drop/.test(k) ? 'pop' : 'swish'; if (r === 'logo') return 'spark'; if (r === 'button') return 'click'; if (r === 'sticker') return 'pop';
  if (/woman|man|person/.test(r)) return 'deep'; if (r === 'product') return /flip|card/.test(k) ? 'flip' : 'whoosh'; if (k === 'pop' || (!big && r === 'shape')) return 'pop'; return 'whoosh';
}
const LAG = { whoosh: 0.16, deep: 0.26, swish: 0.13, pop: 0.09, hit: 0.17, click: 0.12, spark: 0.2, flip: 0.18, glitch: 0.05, type: 0 }, STRONG = { hit: 9, deep: 6, spark: 5, click: 5, whoosh: 4, flip: 4, type: 4, pop: 3, glitch: 3, swish: 2 };
function flyerCues() { // where the flyers really move fastest, whatever the style
  if (!clips().length) return []; const fps = 24, n = Math.max(12, Math.round(D * fps)), v = [], out = []; const only = x => tl.cards(x).filter(q => !q.gl); let A = only(tl.start); for (let i = 0; i < n; i++) { const B = only(tl.start + (i + 1) / n * D); v.push(travel(A, B)); A = B; }
  const w = v.map((_, i) => (v[(i + n - 1) % n] + 2 * v[i] + v[(i + 1) % n]) / 4), top = Math.max(...w), R = Math.round(fps * 0.36); if (top > 0.01) for (let i = 0; i < n; i++) { let best = true, lo = w[i]; for (let j = -R; j <= R; j++) { const q = w[(i + j + n) % n]; if (q > w[i] || (q === w[i] && j < 0)) best = false; lo = Math.min(lo, q); } if (best && w[i] > top * 0.3 && lo < w[i] * 0.6) out.push({ t: (i + 0.5) / n * D, k: 'flip', g: 0.5 + 0.5 * w[i] / top, r: 0.95 + 0.1 * hashOf(i) }); }
  return out.length ? out : [...new Set(clips().map(c => c.open))].map((q, i) => ({ t: Math.max(0.02, q - 0.12), k: 'flip', g: 0.6, r: 0.95 + 0.1 * hashOf(i) })); // a style that never stops turning still marks each flyer
}
function soundSets() { // a button and its words, or a row of icons, still make one sound between them
  const U = unitsOf(), used = new Set(), out = []; for (const g of (st.loose ? st.sets : st.units) || []) { const m = U.filter(u => !used.has(u) && u.some(id => g.includes(id)) && startU(u) !== null).sort((a, b) => startU(a) - startU(b)); let at = -9, cur = null; for (const u of m) { used.add(u); const v = startU(u); if (cur && v - at < 0.7) cur.push(...u); else { out.push(cur = u.slice()); at = v; } } } return [...out, ...U.filter(u => !used.has(u))];
}
function cues() {
  const S = st.sfx, F = Comp.FMT[st.fmt], C = []; let outAt = D;
  if (S.flyers && wing === 'show') { C.push(...flyerCues()); if (tl.clicks && clips().length) C.push(...tl.clicks.map(q => ({ t: (((q.t - tl.start) % D) + D) % D, k: 'click', g: q.g }))); } if (wing === 'show' && S.enter && st.head.on && st.head.intro && st.head.lines.some(q => q.text.trim())) C.push({ t: 0.34, k: 'swish', g: 0.7, id: 'head' });
  for (const u of soundSets()) {
    const L = u.map(layerById), l = L.find(q => q.snd) || L.slice().sort((a, b) => LEAD.indexOf(a.role || 'skip') - LEAD.indexOf(b.role || 'skip'))[0], t0 = startU(u); u.forEach(id => { const q = leaveOf(id); if (q < D - 0.05) outAt = Math.min(outAt, q); }); if (t0 === null || l.snd === 'none') continue; const k = soundFor(l, u); if (k === 'type' ? !S.type : !S.enter) continue;
    const p = (l.x / F.W - 0.5) * 0.9, r = 0.95 + 0.1 * hashOf(l.id), I = (l.mo || {}).in || {}, len = landOf(l.id), g = l.snd ? 1 : l.role === 'shape' || l.role === 'text' ? 0.75 : 1;
    if (k === 'type') { const txt = l.type === 'text' ? (l.text || '').replace(/\s/g, '').length : I.gap ? Math.round(len / I.gap) : 12, n = Math.min(txt, Math.floor(len / 0.075), 48); for (let i = 0; i < n; i++) C.push({ t: t0 + 0.02 + len * i / Math.max(1, n), k, g: 0.75 + 0.25 * hashOf(l.id + i), p, r: 0.9 + 0.25 * hashOf(i + l.id), id: l.id, run: i > 0 }); continue; }
    if (k === 'hit' && I.gap > 0.16 && I.type !== 'rush') { const n = Math.min(4, Motion.words(as.assets[l.asset], l.mo.hint).list.length); for (let i = 0; i < n; i++) C.push({ t: t0 + LAG.hit + i * I.gap, k, g: i === n - 1 ? 1 : 0.7, p, r: r - i * 0.02, id: l.id, run: i > 0 }); continue; }
    C.push({ t: t0 + LAG[k] * (len > 1.3 ? 1.5 : 1), k, g, p, r, id: l.id });
  }
  C.sort((a, b) => a.t - b.t); const out = []; for (const q of C) { // things that land together share one sound, and a crowd stays gentle
    const z = out[out.length - 1]; if (z && q.k !== 'type' && z.k !== 'type' && q.t - z.t < 0.075) { const mine = !!(layerById(q.id) || {}).snd; if (mine || STRONG[q.k] * (q.g || 1) > STRONG[z.k] * (z.g || 1)) { if (mine) out.push(q); else out[out.length - 1] = q; } continue; } if (z && q.k !== 'type' && q.t - z.t < 0.24) q.g = (q.g || 1) * 0.8; out.push(q); }
  if (S.leave && outAt < D - 0.1) out.push({ t: outAt + 0.28, k: 'out', g: 0.9 }); return out.filter(q => q.t < D);
}
let cueL = [], sndT = -1, sndW = 0, sndBad = false; const hears = () => st.sfx.on && !ui.mute && !busy && !document.hidden && $('done').hidden;
function sndSoon() { clearTimeout(sndW); sndW = setTimeout(sndNow, 160); }
async function sndNow() { // the cues are read again, and a new mix is made only when they changed
  cueL = st.sfx.on && hasWork() && tl ? cues() : []; dirty = true; if (!hears() || !cueL.length) { Snd.stop(); return; } if (!Snd.awake) { Snd.bank().catch(() => {}); return; }
  try { const S = st.sfx, had = Snd.on; if (await Snd.ready(cueL, S.pack, S.vol, D)) if (playing && hears() && (!had || !Snd.on)) { Snd.play(t); sndT = t; } } catch (e) { if (!sndBad) { sndBad = true; UI.toast('The sounds could not load. Check your connection'); } }
}
function sndClock() { if (!st.sfx.on || !Snd.on) return false; if (!hears()) { Snd.stop(); return false; } const a = Snd.time(); if (a === null) return false; if (Math.abs(t - sndT) > 0.0005) { Snd.play(t); sndT = t; return true; } t = Math.min(a, D - 1e-4); sndT = t; return true; }
document.addEventListener('pointerdown', () => { if (st.sfx.on && !Snd.awake && Snd.can()) Snd.wake().then(sndSoon); }, true); document.addEventListener('visibilitychange', () => { document.hidden ? Snd.stop() : sndSoon(); });
function setSnd(o, quiet) { Object.assign(st.sfx, o); if (o.on !== undefined && o.on) { ui.mute = false; uiSave(); Snd.wake().then(sndSoon).catch(() => {}); if (!playing && !quiet) { t = 0; setPlaying(true); } } paintSnd(); sndSoon(); dirty = true; save(); }
function paintSnd() {
  const S = st.sfx, on = S.on; document.querySelectorAll('[data-snd]').forEach(e => { e.checked = !!S[e.dataset.snd]; }); $('sndVol').value = S.vol; $('vSndVol').textContent = Math.round(S.vol * 100) + '%'; paintRange($('sndVol')); $('sndMore').hidden = !on; $('sndPacks').querySelectorAll('[data-pack]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pack === S.pack));
  document.querySelectorAll('.ezpk').forEach(b => { b.hidden = !on; b.querySelectorAll('[data-pack]').forEach(q => q.setAttribute('aria-pressed', q.dataset.pack === S.pack)); });
  const m = $('bHear'), mode = !on ? 'none' : ui.mute ? 'mute' : 'on'; if (m.dataset.m !== mode) { m.dataset.m = mode; m.innerHTML = UI.ic(mode === 'on' ? 'sound' : 'mute', 18); const n = !on ? 'Add sound effects' : ui.mute ? 'Hear the sound effects' : 'Mute the preview'; m.title = n; m.setAttribute('aria-label', n); }
  document.querySelectorAll('[data-wing-row]').forEach(r => { r.hidden = r.dataset.wingRow !== wing; }); const l = layerById(curL), can = on && !!l; $('sndLayer').hidden = !can; if (can) { UI.title($('sndLayer').querySelector('h3'), `Sound for “${l.name.slice(0, 26)}”`); $('sndKinds').querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === (l.snd || ''))); const a = l.snd ? '' : soundFor({ ...l, snd: '' }, [l.id]); $('sndAuto').textContent = startOf(l.id) === null ? 'This layer is there from the start, so it is silent.' : a ? `Matched for you: ${Snd.KINDS[a]}.` : 'Your choice.'; }
}
{ $('sndPacks').innerHTML = Object.entries(Snd.PACKS).map(([k, p]) => `<button type="button" class="packb" data-pack="${k}" aria-pressed="false"><i>${{ soft: '<path d="M3 13c2-5 4-5 6 0s4 5 6 0 4-5 6 0"/>', punchy: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.500 2.500M15.500 15.500L18 18M18 6l-2.500 2.500M8.500 15.500L6 18"/><circle cx="12" cy="12" r="2.500"/>', digital: '<path d="M3 15h3V9h4v9h4V6h4v9h3"/>', paper: '<path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 16.500h4"/>' }[k].replace(/^/, '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">')}</svg></i><span><b>${p.label}</b><small>${p.desc}</small></span></button>`).join('');
  $('sndKinds').innerHTML = [['', 'Matched'], ...Object.entries(Snd.KINDS), ['none', 'Silent']].map(([k, n]) => `<button type="button" data-k="${k}" aria-pressed="false">${n}</button>`).join('');
  document.querySelectorAll('[data-snd]').forEach(e => e.addEventListener('change', () => setSnd({ [e.dataset.snd]: e.checked }))); $('sndVol').addEventListener('input', e => { st.sfx.vol = +e.target.value; paintSnd(); sndSoon(); }); $('sndVol').addEventListener('change', () => { Snd.sample('whoosh', st.sfx.pack, st.sfx.vol).catch(() => {}); save(); });
  $('sndPacks').addEventListener('click', e => { const b = e.target.closest('[data-pack]'); if (!b) return; const same = b.dataset.pack === st.sfx.pack; if (!same) setSnd({ pack: b.dataset.pack }); if (!playing || same) (async () => { for (const k of ['whoosh', 'pop', 'hit']) { await Snd.sample(k, b.dataset.pack, st.sfx.vol); await sleep(330); } })().catch(() => {}); });
  $('sndKinds').addEventListener('click', e => { const b = e.target.closest('[data-k]'), l = layerById(curL); if (!b || !l) return; if (b.dataset.k) l.snd = b.dataset.k; else delete l.snd; paintSnd(); sndSoon(); save(); if (b.dataset.k && b.dataset.k !== 'none' && !playing) Snd.sample(b.dataset.k, st.sfx.pack, st.sfx.vol).catch(() => {}); });
  document.querySelectorAll('.ezpk').forEach(b => b.addEventListener('click', e => { const q = e.target.closest('[data-pack]'); if (q) $('sndPacks').querySelector(`[data-pack=${q.dataset.pack}]`).click(); }));
  $('bHear').addEventListener('click', () => { if (isEasy()) { ui.mute = false; setSnd({ on: !st.sfx.on }); return; } if (!st.sfx.on) { setSnd({ on: true }); UI.toast('Sound effects are on', { label: 'Change them', run: () => showTab('sound') }); return; } ui.mute = !ui.mute; uiSave(); paintSnd(); sndSoon(); if (ui.mute) UI.toast('Muted here. Your video still has the sound'); else Snd.wake().then(sndSoon); });
}
async function soundTrack() { // the mix for a video file: null when there is no sound to add
  if (!st.sfx.on || !Snd.can()) return null; const C = cues(); if (!C.length) return null; try { const c = await Snd.codec(); if (!c) return { bad: true }; return { c, b: await Snd.mix(C, st.sfx.pack, st.sfx.vol, D) }; } catch (e) { console.warn(e); return { bad: true }; }
}
/* ---------- which layer comes in first ----------
   The list always shows when layers really arrive. Changing it keeps the beat of the style: the same moments, handed out in the new order. */
// layers that would arrive at the very same moment step in one after the other, the ones behind first, so no two are stuck together in the list
function spreadOut(spare) {
  const L = unitsOf().map(u => ({ u, t: startU(u), z: Math.min(...u.map(id => st.order.indexOf(id))) })).filter(q => q.t !== null).sort((a, b) => (Math.abs(a.t - b.t) < 0.025 ? a.z - b.z : a.t - b.t)), lim = Math.max(0.25, Math.min(D * 0.08, spare > 0 ? spare : 0)); let T = [], top = 0;
  for (const g of [0.09, 0.075, 0.06, 0.05, 0.04, 0.03]) { let last = -9; top = 0; T = L.map(q => { last = Math.max(q.t, last + g); top = Math.max(top, last - q.t); return last; }); if (top <= lim) break; }
  L.forEach((q, i) => { const d = T[i] - q.t; if (d > 0.001) q.u.forEach(id => moveStart(id, d)); });
  // a card comes in before the words and lines that sit on it, never after them
  const F = Comp.FMT[st.fmt], B = new Map(L.flatMap(q => q.u).map(layerById).filter(l => l && l.type === 'image' && l.psd).map(l => { const g = geomOf(l); return [l.id, { l, g, z: st.order.indexOf(l.id), x0: g.cx - g.w / F.W / 2, x1: g.cx + g.w / F.W / 2, y0: g.cy - g.h / F.H / 2, y1: g.cy + g.h / F.H / 2 }]; })), e = 0.012;
  for (const c of B.values()) { if (!/^(shape|button)$/.test(c.l.role || '') || c.g.area > 0.6) continue; const on = [...B.values()].filter(q => q !== c && q.z > c.z && q.g.area < c.g.area && q.x0 > c.x0 - e && q.x1 < c.x1 + e && q.y0 > c.y0 - e && q.y1 < c.y1 + e); if (on.length < 2) continue; const at = startOf(c.l.id), first = Math.min(...on.map(q => startOf(q.l.id)).filter(v => v !== null)); if (at === null || !Number.isFinite(first) || at < first - 0.02) continue; const want = Math.max(0.03, first - 0.12); moveStart(c.l.id, want - at); const got = startOf(c.l.id); on.forEach(q => { const v = startOf(q.l.id); if (v !== null && v < got + 0.1) moveStart(q.l.id, got + 0.1 - v); }); }
  // whatever that brought together steps apart again
  const Z = unitsOf().map(u => ({ u, t: startU(u), z: Math.min(...u.map(id => st.order.indexOf(id))) })).filter(q => q.t !== null).sort((a, b) => (Math.abs(a.t - b.t) < 0.025 ? a.z - b.z : a.t - b.t)); let last = -9; for (const q of Z) { const v = Math.max(q.t, last + 0.03); if (v - q.t > 0.001) q.u.forEach(id => moveStart(id, v - q.t)); last = v; } return top;
}
const unitsOf = () => { const P = new Set(st.order.filter(id => { const l = layerById(id); return l && l.on !== false; })), used = new Set(), U = []; for (const g of [...((st.loose && st.units) || []), ...st.order.map(id => [id])]) { const m = g.filter(id => P.has(id) && !used.has(id)); if (m.length) { m.forEach(id => used.add(id)); U.push(m); } } return U; };
const moOk = (l, ks) => (l.mo && ks.length === l.mo.kn ? l.mo : null), firstKey = (l, ks) => { const m = moOk(l, ks); if (m && ks[m.ki]) return m.ki; const a = ks[0], b = ks[1]; return b && a.t < 0.02 && a.x === b.x && a.y === b.y && a.s === b.s && a.o === b.o && a.r === b.r ? 1 : 0; };
function startOf(id) { const l = layerById(id), ks = Anim.keys(st, id); if (l.type === 'text' && l.anim.in !== 'none') return l.anim.start; if (l.draw) return l.draw.t0; if (ks.length < 2 || (l.mo && l.mo.in && l.mo.in.t0 < 0) || (l.mo && !l.mo.in)) return null; const i = firstKey(l, ks), m = moOk(l, ks), r = m && m.kd && ks[i + 1] ? (ks[i + 1].t - ks[i].t) / m.kd : 1; return m && m.in && m.ki === i && m.in.t0 >= 0 ? Math.max(0, ks[i].t + (m.in.t0 - m.kt) * r) : ks[i].t; } // when it can first be seen. null: on screen from the first moment
const startU = u => { const v = u.map(startOf).filter(q => q !== null); return v.length ? Math.min(...v) : null; };
function landOf(id) { // how long its entrance takes, words included
  const l = layerById(id), ks = Anim.keys(st, id); if (l.type === 'text' && l.anim.in !== 'none') { const s = tlW ? spanOf(id) : null; return s ? s[1] - s[0] : l.anim.dur; } if (ks.length < 2) return 0.5; const i = firstKey(l, ks); let v = ks[i + 1] ? ks[i + 1].t - ks[i].t : 0.5; const I = l.mo && l.mo.in;
  if (I && I.gap && /text|headline/.test(l.role || '')) { const w = Motion.words(as.assets[l.asset], l.mo.hint), n = I.type === 'type' ? w.list.reduce((q, z) => q + z.ch.length, 0) : I.unit === 'line' ? w.lines : w.list.length; v = Math.max(v, n * I.gap + (I.type === 'type' ? 0.1 : (I.dur || 0.5) * 0.7)); } return Math.min(v, D * 0.5);
}
function leaveOf(id) { const l = layerById(id), ks = Anim.keys(st, id), m = moOk(l, ks), f = ks.find(k => k.fo); return l.type === 'text' && l.anim.out !== 'none' ? l.anim.outAt : m && m.out && ks[m.ko] ? ks[m.ko].t : f ? f.t : D; }
const EZ = () => [0.16, 1, 0.3, 1], r4 = v => Math.round(v * 1e4) / 1e4;
function moveStart(id, dt) { // its whole entrance slides in time; when it leaves stays put
  const l = layerById(id), ks = st.anim[id]; if (Math.abs(dt) < 0.001 || startOf(id) === null) return; if (l.type === 'text' && l.anim.in !== 'none') { l.anim.start = r4(Math.max(0, l.anim.start + dt)); if (l.anim.out !== 'none') l.anim.outAt = Math.min(D - 0.2, Math.max(l.anim.outAt, l.anim.start + 0.6)); } if (l.draw) l.draw.t0 = r4(Math.max(0, l.draw.t0 + dt));
  if (!ks || ks.length < 2) return; const i = firstKey(l, ks), m = moOk(l, ks), f = ks.findIndex(k => k.fo), end = m && m.out ? m.ko : f >= 0 ? f : ks.length, top = (ks[end] ? ks[end].t : D) - 0.03; dt = Math.max(dt, (i ? 0.03 : 0) - ks[i].t); for (let j = i; j < end; j++) ks[j].t = r4(Math.min(top - (end - 1 - j) * 0.02, ks[j].t + dt));
}
const rest = id => { const v = Anim.at(st, id, D * 0.5); if (v.o < 0.05) v.o = 1; return v; };
function giveEntrance(id, t0) { // something the style left standing gets a soft way in
  const l = layerById(id); if (l.type === 'text') { l.anim.in = 'softWords'; l.anim.start = r4(t0); return; } const ks = Anim.keys(st, id), m = moOk(l, ks), b = rest(id), tail = m && m.out ? ks.slice(m.ko) : ks.filter(k => k.fo), K = [{ t: 0, ...b, e: EZ() }, { t: r4(t0), ...b, e: EZ() }, { t: r4(t0 + 0.8), ...b, e: EZ() }, ...tail], n = { ...(l.mo || {}), in: { type: 'none', t0: r4(t0), dur: 0.8, fade: 3, blur: 12 } }; if (n.out && !tail.length) delete n.out; st.anim[id] = K; l.mo = Motion.stamp(n, K);
}
function keepStill(id) { const l = layerById(id); if (l.type === 'text') { l.anim.in = 'none'; return; } if (startOf(id) === null) return; const ks = Anim.keys(st, id), m = moOk(l, ks), b = rest(id), tail = m && m.out ? ks.slice(m.ko) : ks.filter(k => k.fo), K = [{ t: 0, ...b, e: EZ() }, { t: 0.3, ...b, e: EZ() }, ...tail], n = { ...(l.mo || {}), in: { type: 'none', t0: -0.001, dur: 0.3, fade: 0, blur: 0 } }; delete n.fly; delete n.shine; if (n.out && !tail.length) delete n.out; st.anim[id] = K; l.mo = Motion.stamp(n, K); l.mo.ki = 0; l.mo.kt = 0; }
function applySteps(steps) {
  const n = steps.length; if (!n) return; const B = (st.slots && st.slots.length ? st.slots : steps.flat().map(startU).filter(v => v !== null).sort((a, b) => a - b)), base = B.length ? B : [0.3], S = [];
  for (let i = 0; i < n; i++) { const q = n < 2 ? 0 : i / (n - 1) * (base.length - 1), a = Math.floor(q), v = base.length < 2 ? base[0] + i * 0.3 : base[a] + ((base[a + 1] === undefined ? base[a] : base[a + 1]) - base[a]) * (q - a); S.push(i ? Math.max(v, S[i - 1] + 0.16) : Math.max(0.03, v)); }
  let k = 1; steps.forEach((s, i) => { const lim = Math.min(...s.flat().map(leaveOf)) - Math.max(...s.flat().map(landOf)) - 0.7; if (i && S[i] > lim) k = Math.min(k, (lim - S[0]) / (S[i] - S[0])); }); k = Math.max(0.25, k); // everything still has time to be read
  let last = -1; steps.forEach((s, i) => { const t1 = Math.max(last + 0.04, S[0] + (S[i] - S[0]) * k); last = t1; for (const u of s) { const a = startU(u); u.forEach(id => (a === null ? giveEntrance(id, t1) : moveStart(id, t1 - a))); } });
}
function readSteps() { const L = unitsOf().map(u => ({ u, t: startU(u) })).filter(q => q.t !== null).sort((a, b) => a.t - b.t), out = []; let at = -9; for (const q of L) { if (q.t - at < 0.025) out[out.length - 1].push(q.u); else { out.push([q.u]); at = q.t; } } if (st.stepOn && st.steps.length) { const F = st.steps.flat(), p = u => { const i = F.findIndex(id => u.includes(id)); return i < 0 ? 1e6 : i; }; out.forEach(g => g.length > 1 && g.sort((a, b) => p(a) - p(b))); } return out; }
function savedSteps() { // the order that was chosen, for the layers that are here now. A style that opens on a picture keeps it, unless that layer was asked to come in
  const out = st.steps.map(() => []), late = []; for (const u of unitsOf()) { const i = st.steps.findIndex(s => u.some(id => s.includes(id))); if (startU(u) === null && !u.some(id => st.come.includes(id))) continue; if (i >= 0) out[i].push(u); else if (startU(u) !== null) late.push(u); } const L = out.filter(s => s.length); late.sort((a, b) => startU(a) - startU(b)).forEach(u => { const j = L.findIndex(s => { const v = startU(s[0]); return v !== null && v > startU(u); }); L.splice(j < 0 ? L.length : j, 0, [u]); }); return L;
}
const swapSteps = (from, to) => { for (const k of ['come', 'still']) if (st[k].some(id => from.includes(id))) st[k] = [...st[k].filter(id => !from.includes(id)), ...to]; let put = false; st.steps = st.steps.map(s => { if (!s.some(id => from.includes(id))) return s; const r = s.filter(id => !from.includes(id)); if (!put) { put = true; r.push(...to); } return r; }).filter(s => s.length); }; // merging and splitting keep the place
function setSteps(steps, msg) { applySteps(steps); st.steps = steps.map(s => s.flat()); st.stepOn = true; selKey = -1; t = 0; setPlaying(true); renderOrder(); renderLayers(); if ($('fxGrid').dataset.key) renderFX(); after(msg); }
let ordTap = null; // while tapping: the layers in the order they were tapped
function renderOrder() {
  const G = readSteps(), held = unitsOf().filter(u => startU(u) === null), any = G.length > 0 && psdLayers().some(l => l.mo); $('ordCard').hidden = !any; $('smOrder').disabled = G.length < 2; if (!any) { ordTap = null; return; }
  const head = u => u.map(layerById).sort((a, b) => LEAD.indexOf(a.role || 'skip') - LEAD.indexOf(b.role || 'skip'))[0], nameU = u => head(u).name, rows = []; G.forEach((s, i) => s.forEach((u, j) => rows.push({ u, n: i + 1, tied: j > 0, more: j < s.length - 1 })));
  $('ordList').classList.toggle('tap', !!ordTap); $('ordList').innerHTML = rows.map(q => { const l = head(q.u), k = ordTap ? ordTap.findIndex(v => v.includes(l.id)) + 1 : q.n; return `<li data-id="${l.id}" class="${q.tied ? 'tied' : ''}${q.more ? ' more' : ''}${ordTap && k ? ' got' : ''}"><span class="no">${k || ''}</span><button type="button" class="pc" tabindex="-1" aria-hidden="true">${l.type === 'image' && as.assets[l.asset] ? '<canvas width="80" height="80"></canvas>' : `<span class="ty">${TYPE_ICON[l.type] || ''}</span>`}</button><button type="button" class="nm"></button><small>${startU(q.u).toFixed(2)} s</small>${ordTap ? '' : `<button type="button" class="ib dots3" data-o="more" aria-label="More for this step" title="More">${UI.ic('more', 18)}</button>`}</li>`; }).join('');
  $('ordList').querySelectorAll('li').forEach((li, i) => { const u = rows[i].u, l = head(u), c = li.querySelector('canvas'), nm = li.querySelector('.nm'); nm.textContent = nm.title = nameU(u); if (c) c.getContext('2d').drawImage(miniOf(as.assets[l.asset]), 0, 0); });
  $('ordHeld').hidden = !held.length || !!ordTap; $('ordHeld').replaceChildren(...held.map(u => { const l = head(u), b = document.createElement(l.role === 'bg' ? 'span' : 'button'); b.className = 'chip'; if (l.role !== 'bg') { b.type = 'button'; b.dataset.in = l.id; b.title = 'Let it come in with the others'; b.innerHTML = UI.ic('plus', 13); } b.append(nameU(u)); return b; })); if (held.length) { const s = document.createElement('b'); s.textContent = 'On screen from the start'; $('ordHeld').prepend(s); }
  $('ordNote').textContent = ordTap ? 'Tap the layers in the order you want, here or on the preview. Tap again to take one back.' : st.stepOn ? 'Your own order. It stays when you change the style.' : 'The style picked this order. Drag a layer, or tap them in order.'; $('ordAuto').hidden = !st.stepOn || !!ordTap; $('ordSplit').hidden = !!ordTap || !G.some(s => s.length > 1); UI.say($('ordTap'), ordTap ? (ordTap.length ? 'Done' : 'Cancel') : 'Tap in order'); $('ordTap').classList.toggle('pri', !!(ordTap && ordTap.length)); drawGuides();
}
const unitWith = id => unitsOf().find(u => u.includes(id)) || [id];
function orderDrop(id, before) { // the row lands before another one; between two that come in together it joins them
  const G = readSteps().map(s => s.slice()), key = u => u[0], me = unitWith(id); const flat = G.flatMap((s, i) => s.map(u => ({ u, i }))), j = before ? flat.findIndex(q => q.u.includes(before)) : flat.length, a = flat[j - 1], b = flat[j], join = a && b && a.i === b.i && key(a.u) !== key(me) && key(b.u) !== key(me) ? b.i : -1;
  const at = b ? (join >= 0 ? join : b.i) : G.length, H = G.map(s => s.filter(u => key(u) !== key(me))); if (join >= 0) H[join].splice(H[join].findIndex(u => key(u) === key(b.u)), 0, me); else H.splice(at, 0, [me]); const L = H.filter(s => s.length); if (JSON.stringify(L) === JSON.stringify(G)) return; setSteps(L, `${layerById(id).name} now comes in ${L.findIndex(s => s.some(u => key(u) === key(me))) + 1}${['st', 'nd', 'rd'][L.findIndex(s => s.some(u => key(u) === key(me)))] || 'th'}`);
}
function tapOrder(id) { const u = unitWith(id); if (startU(u) === null && (layerById(id) || {}).role === 'bg') return; const i = ordTap.findIndex(v => v[0] === u[0]); if (i >= 0) ordTap.splice(i, 1); else ordTap.push(u); const left = readSteps().flat().filter(v => !ordTap.some(q => q[0] === v[0])); if (left.length < 1 || (left.length === 1 && i < 0)) endTap(true); else renderOrder(); }
function endTap(keep) { const T = ordTap; ordTap = null; if (!T) return; if (!keep || !T.length) { renderOrder(); dirty = true; return; } setSteps([...T.map(u => [u]), ...readSteps().map(s => s.filter(u => !T.some(q => q[0] === u[0]))).filter(s => s.length)], 'Your order is set'); }
$('ordTap').addEventListener('click', () => { if (ordTap) { endTap(true); return; } ordTap = []; pick(null); setPlaying(false); t = D * 0.55; dirty = true; renderOrder(); });
$('ordSplit').addEventListener('click', () => setSteps(readSteps().flatMap(s => s.map(u => [u])), 'Every layer comes in on its own now'));
$('ordAuto').addEventListener('click', () => { st.stepOn = false; st.steps = []; st.come = []; st.still = []; smartAnimate(); after('Back to the style’s own order'); });
$('ordHeld').addEventListener('click', e => { const b = e.target.closest('[data-in]'); if (!b) return; const u = unitWith(b.dataset.in); st.come = [...new Set([...st.come, ...u])]; st.still = st.still.filter(id => !u.includes(id)); setSteps([...readSteps(), [u]], 'It comes in last now. Drag it where you want'); });
$('ordList').addEventListener('click', e => {
  const li = e.target.closest('li'); if (!li || $('ordList')._moved) return; const id = li.dataset.id; if (ordTap) { tapOrder(id); return; } const G = readSteps(), u = unitWith(id), i = G.findIndex(s => s.some(v => v[0] === u[0])), alone = G[i].length < 2, without = G.map(s => s.filter(v => v[0] !== u[0]));
  if (e.target.closest('[data-o]')) { const r = e.target.closest('button').getBoundingClientRect(), nm = layerById(id).name; UI.menu([
    { label: 'Come in first', icon: 'front', off: !i && alone, run: () => setSteps([[u], ...without.filter(s => s.length)], nm + ' comes in first') }, { label: 'Come in last', icon: 'back', off: i === G.length - 1 && alone, run: () => setSteps([...without.filter(s => s.length), [u]], nm + ' comes in last') }, '-',
    { label: 'Together with the one above', icon: 'merge', off: !i || !alone, run: () => { without[i - 1].push(u); setSteps(without.filter(s => s.length), 'They come in together'); } }, { label: 'On its own', icon: 'split', off: alone && u.length < 2, run: () => { if (u.length > 1) { st.apart = [...new Set([...(st.apart || []), ...u])]; st.units = st.units.filter(g => !g.some(v => u.includes(v))); } without.splice(i + 1, 0, ...u.map(v => [[v]])); setSteps(without.filter(s => s.length), u.length > 1 ? 'They are separate now' : nm + ' comes in on its own'); } }, '-',
    { label: 'On screen from the start', icon: 'eye', run: () => { u.forEach(keepStill); st.still = [...new Set([...st.still, ...u])]; st.come = st.come.filter(id => !u.includes(id)); st.stepOn = true; st.steps = readSteps().map(s => s.flat()); renderLayers(); after(nm + ' is there from the start'); } },
  ], { x: r.right - 236, y: r.bottom + 6 }, { title: nm }); return; }
  pick(id); t = Math.max(0, startU(u) - 0.25); setPlaying(true); dirty = true; // watch it arrive
});
rowDrag($('ordList'), { drop: orderDrop, off: () => !!ordTap });
$('smOrder').addEventListener('click', () => { // a new order every time, keeping what comes in together
  const G = readSteps(); if (G.length < 2) return; const was = JSON.stringify(G); let L = G; for (let k = 0; k < 12 && JSON.stringify(L) === was; k++) { L = G.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } } setSteps(L);
});
pv.addEventListener('pointerdown', e => { if (!ordTap || e.button) return; e.stopImmediatePropagation(); e.preventDefault(); const n = hit(toDesign(e)); if (n && layerById(n)) tapOrder(n); }, true);
for (const id of ['smCam', 'smLight', 'smDust']) { const e = $(id), v = $('vS' + id.slice(1)); e.addEventListener('input', () => { v.textContent = +e.value ? Math.round(e.value * 100) + '%' : 'Off'; }); e.addEventListener('change', () => { if (psdLayers().some(l => l.mo)) smartAnimate(); }); }
// the picture on a dial is also its switch: off, and back to where it was
document.addEventListener('click', e => { const b = e.target.closest('[data-mute]'); if (!b) return; const r = $(b.dataset.mute), was = +r.value; if (was) { r._was = was; r.value = 0; } else r.value = r._was || 1; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); });
$('smShuffle').addEventListener('click', () => { smSeed++; smartAnimate(); });
$('smFeel').addEventListener('change', () => { paintFeel(); if (psdLayers().some(l => l.mo)) smartAnimate(); });
$('smBoard').addEventListener('change', e => { if (lastPsd) smartOpen(lastPsd.file, +e.target.value); });
if (window.matchMedia('(pointer: coarse)').matches) for (const i of ['smPsd', 'psdFile']) $(i).removeAttribute('accept');
$('smPsd').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) smartOpen(f); });
$('smDetect').addEventListener('click', async () => { if ($('smMode').value === 'manual') { psdLayers().forEach(l => { delete l.role; delete l.roleWhy; }); $('smMode').value = 'auto'; paintChips(); } await detectAll(); });
$('smGo').addEventListener('click', smartAnimate);
$('smRemove').addEventListener('click', () => {
  const L = psdLayers(); if (!L.length) return smMsg('There is no design in this project.'); st.merges = []; ticks.clear();
  const ids = new Set(L.map(l => l.id));
  st.layers = st.layers.filter(l => !ids.has(l.id)); st.order = st.order.filter(id => !ids.has(id)); ids.forEach(id => delete st.anim[id]);
  if (ids.has(sel)) sel = null; if (ids.has(curL)) curL = 'head'; selKey = -1;
  syncUI(); rebuild(); renderLayers(); layerOptions(); renderSmart(); dirty = true; save();
  smMsg('Design removed. Ctrl+Z brings it back.');
});
async function openDesign(f, board = -1) { setPlaying(false);
  st.merges = []; st.units = []; st.sets = []; st.apart = []; st.steps = []; st.stepOn = false; st.slots = []; st.come = []; st.still = []; ordTap = null; ticks.clear(); const old = psdLayers(); if (old.length) { const ids = new Set(old.map(l => l.id)); st.layers = st.layers.filter(l => !ids.has(l.id)); st.order = st.order.filter(id => !ids.has(id)); ids.forEach(id => delete st.anim[id]); if (ids.has(sel)) sel = null; if (ids.has(curL)) curL = 'head'; } // a new PSD takes the old one's place
  aiMark = null; smSeed = 0; if (board < 0) { st.kind = ''; $('smKind').value = ''; feelView = 'all'; renderFeels(); } await sleep(20);
  const made = await importPSD(f, true, board);
  if (!made || !made.length) { smMsg(made ? 'That file has no visible layers.' : $('layerMsg').textContent); $('smAgain').hidden = !!made || !retry; return; }
  renderSmart(); if (!st.name && f.name) { st.name = f.name.replace(/\.[a-z0-9]{2,7}$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 60); $('pjName').value = st.name; } // a new project takes the design's own name
  st.fin = 0; if ($('smMode').value === 'auto') { await detectAll(); smartAnimate(); flush(); aiMark = { at: hist[hi], from: st.from }; if (made.note) smMsg($('smMsg').textContent + ' ' + made.note); }
  else smMsg(`Opened ${made.length} layers. Pick a role for each one, then press Animate.`);
}
async function smartOpen(f, board = -1) { await opened(); if (busy) return; smMsg('Opening ' + f.name + '…'); showTab('smart'); await openDesign(f, board); }
/* ---------- smart looks ---------- */
const colArr = c => { const m = String(c).match(/#([0-9a-f]{6})/i); if (m) { const n = parseInt(m[1], 16); return [n >> 16, n >> 8 & 255, n & 255]; } return (String(c).match(/[\d.]+/g) || [128, 128, 128]).slice(0, 3).map(Number); };
function shotOf(w, tt = D * 0.55) { const F = Comp.FMT[st.fmt], c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(w * F.H / F.W)); renderTo(c.getContext('2d', { willReadFrequently: w < 200 }), tt, { bg: true, ring: true, text: true, snow: false }, { aa: 1 }); return c; }

/* ---- smart looks: effects chosen for one layer, and a light set for the whole design ---- */
let envAt = '', envIs = null; const lookEnv = () => { const k = wing + hi + ':' + (hist[hi] ? hist[hi].s.length : 0) + st.fmt; if (k !== envAt || !envIs) { envAt = k; envIs = Looks.read(shotOf(108)); } return envIs; }, preOf = new WeakMap();
function lookItem(l) {
  const F = Comp.FMT[st.fmt], img = l.type === 'image' ? as.assets[l.asset] : null; if (l.type === 'image' && !img) return null;
  if (img) { let p = (looks.get(img) || {}).pre || preOf.get(img); if (!p) preOf.set(img, p = Vision.prep(img)); const g = geomOf(l), role = l.role && l.role !== 'skip' ? l.role : l.psd && l.psd.text ? 'text' : 'product', w = l.w, h = g.h; return { role, w, h, g: { w: g.w / F.W, h: g.h / F.H, cx: g.cx, cy: g.cy }, lum: p.lum, soft: p.soft, tone: colArr(Motion.tone(img)), line: /text|headline/.test(role) ? h / Math.max(1, Motion.words(img).lines) : 0 }; }
  const b = boxes[l.id] || { x: l.x - 200, y: l.y - 60, w: l.w || 400, h: l.h || 120 }, c = colArr(l.c1 || '#c8f135'); return { role: l.type === 'text' ? ((l.size || 0) > 60 ? 'headline' : 'text') : 'shape', w: b.w, h: b.h, g: { w: b.w / F.W, h: b.h / F.H, cx: (b.x + b.w / 2) / F.W, cy: (b.y + b.h / 2) / F.H }, lum: c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114, soft: 0, tone: c, line: l.size || 0 };
}
const lookList = l => { const q = l && l.type !== 'effect' && lookItem(l); return q ? Looks.forLayer(q, lookEnv()) : []; };
function applyLook(l, key, quiet) { // one look at a time; effects added by hand stay
  const on = (l.efx || []).some(e => e.look === key), v = lookList(l).find(q => q.key === key); if (!v) return false; const rest = (l.efx || []).filter(e => !e.look && !e.auto); l.efx = on && !quiet ? rest : [...rest, ...v.efx.map(e => ({ ...e, look: key }))]; if (!l.efx.length) delete l.efx; dirty = true; if (quiet) return true; showInspector(); renderLayers(); save(); after(on ? `${v.n} removed` : `${v.n} added to ${l.name}`); if (!on && !playing) { t = Math.min(D * 0.55, Math.max(t, Comp.span(st, l, D)[0] + 1)); setPlaying(true); } return true;
}
const fxPic = l => { const im = l.type === 'image' && as.assets[l.asset]; return (x, w, h) => { x.imageSmoothingQuality = 'high'; if (im) { const z = Math.min(w * 0.68 / im.width, h * 0.68 / im.height), W = im.width * z, H = im.height * z; x.drawImage(im, (w - W) / 2, (h - H) / 2, W, H); return { x: (w - W) / 2, y: (h - H) / 2, w: W, h: H }; } x.fillStyle = l.c1 || '#c8f135'; if (l.type === 'text') { x.font = `800 ${h * 0.56}px "${l.font}", Inter, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((l.text || 'Aa').trim().slice(0, 2), w / 2, h * 0.54); } else { x.beginPath(); x.roundRect(w * 0.2, h * 0.2, w * 0.6, h * 0.6, 14); x.fill(); } return { x: w * 0.2, y: h * 0.2, w: w * 0.6, h: h * 0.6 }; }; };
function renderLooks(l) {
  const B = $('efLooks'), T = l && l.type !== 'effect' && !busy ? lookList(l) : []; B.hidden = !T.length; if (!T.length) { B.dataset.key = ''; return; } const key = l.id + (l.role || '') + (l.asset || '') + envAt.length + T.map(q => q.key).join(), on = ((l.efx || []).find(e => e.look) || {}).look; if (B.dataset.key !== key) {
    B.dataset.key = key; $('efLg').replaceChildren(...T.map(q => { const b = document.createElement('button'); b.type = 'button'; b.dataset.look = q.key; b.title = q.s; const c = document.createElement('canvas'); c.width = 150; c.height = 112; const n = document.createElement('b'); n.textContent = q.n; b.append(c, n); return b; }));
    const it = lookItem(l), pic = fxPic(l), u = lookEnv().at(it.g), z = Math.min(102 / it.w, 76 / it.h); $('efLg').querySelectorAll('canvas').forEach((c, i) => { c.style.background = `rgb(${u.map(Math.round).join()})`; try { Fx.shot(c, T[i].efx.map(e => ({ ...e, when: 'always', ...(e.k === 'sweep' ? { at: 0.5 } : e.k === 'spark' ? { all: true } : e.k === 'tilt' ? { size: 0, lean: 34 } : e.k === 'glitch' ? { now: 5 } : e.k === 'echo' ? { go: 9 } : e.k === 'neon' ? { flick: false } : {}) })), pic, z, l.type === 'image' ? as.assets[l.asset] : null); } catch (e) { console.warn(e); } });
  }
  $('efLg').querySelectorAll('[data-look]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.look === on)));
}
$('efLg').addEventListener('click', e => { const b = e.target.closest('[data-look]'), l = efOf(); if (b && l) applyLook(l, b.dataset.look); });
const FRANK = ['button', 'headline', 'product', 'woman', 'man', 'person', 'bg', 'logo', 'sticker'];
function finish(how, quiet) {
  const L = psdLayers(); for (const l of L) if (l.efx) { l.efx = l.efx.filter(e => !e.auto); if (!l.efx.length) delete l.efx; } let n = 0; envIs = null;
  if (how) { const env = lookEnv(), room = Device.lite ? 5 : 12; for (const l of L.filter(q => FRANK.includes(q.role) && !(q.efx && q.efx.length)).sort((a, b) => FRANK.indexOf(a.role) - FRANK.indexOf(b.role) || b.w - a.w)) { if (n >= room) break; const it = lookItem(l), q = it ? Looks.auto(it, env, how) : []; if (q.length) { l.efx = q; n++; } } }
  st.fin = how; paintFin(); dirty = true; if (quiet) return n; renderLayers(); showInspector(); save(); after(how ? `Effects added to ${n} layer${n === 1 ? '' : 's'}` : 'Smart effects are off'); if (how && !playing) setPlaying(true); return n;
}
function paintFin() { const h = st.fin || 0; $('finCard').hidden = wing !== 'psd' || !psdLayers().some(l => l.role); $('finSeg').querySelectorAll('button').forEach(b => { const on = +b.dataset.v === h; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); const n = psdLayers().filter(l => (l.efx || []).some(e => e.auto)).length; $('finNote').textContent = h && n ? `On ${n} layer${n === 1 ? '' : 's'}. Tap a layer to see its effects or pick another look.` : 'Light, shadow and shine, chosen for each layer from its size, its colours and what is behind it.'; }
$('finSeg').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) finish(+b.dataset.v); });

// drop a PSD anywhere (outside the flyer drop box) to smart-animate it
document.addEventListener('dragover', e => { if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); document.body.classList.add('dragging'); } });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('dragging'); });
document.addEventListener('drop', e => {
  document.body.classList.remove('dragging');
  if (e.defaultPrevented || !e.dataTransfer?.files?.length) return;
  e.preventDefault();
  const files = [...e.dataTransfer.files], psdF = files.find(wing === 'psd' ? opensHere : isDesign);
  if (psdF) { smartOpen(psdF); return; }
  if (files.some(f => /^image\//.test(f.type))) dropPics(files);
});
$('smClear').addEventListener('click', () => { psdLayers().forEach(l => { delete st.anim[l.id]; delete l.reveal; delete l.mo; }); dirty = true; save(); smMsg('Smart animation removed.'); });
$('smLen').addEventListener('input', () => { $('vSmLen').textContent = (+$('smLen').value).toFixed(1) + ' s'; });

/* ---------- auto-save: the whole project, pictures included ---------- */
let autoT = 0, autoBusy = false, autoAgain = false, autoReady = false, autoAt = 0, autoFail = '';
const onDisk = new Map(); // key -> the picture that is already stored under it
const SLOTS = ['logo', 'avatar', 'backImg'], BGK = { show: 's:bgImg', psd: 's:bgImg2' };
function autoUI(mode, n) {
  const b = $('bAuto'), T = { wait: 'Unsaved', save: n || 'Saving…', ok: 'Saved', off: 'Not saved' }[mode]; b.dataset.s = mode; $('autoTxt').textContent = T; if (window.inxpireDesktop && window.inxpireDesktop.saving) window.inxpireDesktop.saving(mode === 'wait' || mode === 'save'); b.title = mode === 'off' ? 'Auto-save is not working: ' + autoFail : 'Auto-save: ' + T.toLowerCase();
  $('autoNote').textContent = mode === 'off' ? `Auto-save can't store your work here (${autoFail}). Save a project file to keep it.` : autoAt ? `Everything, pictures included, was saved in this browser at ${new Date(autoAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.` : 'Your work saves itself in this browser as you go.';
}
function autoSoon() { if (!autoReady) return; if (!autoBusy) autoUI('wait'); clearTimeout(autoT); autoT = setTimeout(autoSave, 900); }
// every picture the project needs now: {key: picture}
function projectPics(full) {
  const P = {}; for (const w in WING) { const d = docOf(w); if (!d) continue; for (const l of [...(d.layers || []), ...(d.merges || []).flatMap(m => m.parts)]) if (l.asset && as.assets[l.asset]) P['a:' + l.asset] = as.assets[l.asset]; for (const a of prePics(d)) if (as.assets[a]) P['a:' + a] = as.assets[a]; const g = w === wing ? as.bgImg : (away[w] || {}).bgImg; if (g) P[BGK[w]] = g; }
  flyers.forEach(f => { if (!f.key) f.key = uid('f'); if (full || !f.src) P['f:' + f.key] = f.blob || f.bmp; });
  if (keepsFile()) P['d:file'] = lastPsd.file; for (const k of SLOTS) if (as[k]) P['s:' + k] = as[k]; for (const k in fontData) P['t:' + k] = fontData[k]; return P;
}
const keepsFile = () => !!(lastPsd && lastPsd.on && lastPsd.file && lastPsd.file.size < (Device.lite ? 4e7 : 2e8) && (lastPsd.psd ? !$('boardsCard').hidden : true));
const projectHead = () => ({ v: 1, at: Date.now(), page: wing, ...(keepsFile() ? { from: { name: lastPsd.file.name, board: lastPsd.board, on: [...lastPsd.on] } } : {}), st: docOf('show') || DEF(), psd: docOf('psd'), flyers: flyers.map(f => ({ key: f.key, name: f.name, demo: !!f.demo, src: f.src })), smLen: $('smLen').value, smStyle: $('smFeel').value, smSeed });
async function autoSave() {
  clearTimeout(autoT); if (!autoReady) return; if (busy) { autoT = setTimeout(autoSave, 2500); return; } // never slow an export down
  if (autoBusy) { autoAgain = true; return; } autoBusy = true; const mine = proj, moved = () => proj !== mine; // a save belongs to one project from start to end
  try {
    const P = projectPics(), todo = Object.keys(P).filter(k => onDisk.get(k) !== P[k]); let n = 0; autoUI('save');
    if (proj && !Projects.get(proj.id)) { await Store.put('project', JSON.parse(JSON.stringify(projectHead()))); proj.name = st.name || ''; proj.page = wing; proj.at = Date.now(); await Projects.put(proj); } // a first save is listed at once, so closing the page halfway loses only the pictures not yet written
    for (let i = 0; i < todo.length; i += 6) { // six pictures per write
      const B = {}, part = todo.slice(i, i + 6); for (const k of part) { if (todo.length > 2) autoUI('save', `Saving ${++n}/${todo.length}`); B[k] = P[k] instanceof Blob ? P[k] : await Store.toBlob(P[k]); await sleep(0); }
      if (moved()) return; await Store.putAll(B); if (moved()) return; part.forEach(k => onDisk.set(k, P[k]));
    }
    if (moved()) return; await Store.put('project', JSON.parse(JSON.stringify(projectHead()))); // the list goes last, so a half-finished save never replaces a good one
    const now = projectPics(), old = (await Store.keys()).filter(k => k !== 'project' && !now[k]); if (old.length) { await Store.del(old); old.forEach(k => onDisk.delete(k)); }
    autoAt = Date.now(); autoFail = ''; autoUI('ok'); await stampProject();
  } catch (e) { console.warn(e); if (moved()) return; autoFail = e && e.name === 'QuotaExceededError' ? 'the browser storage is full' : (e && e.message) || 'storage is off'; autoUI('off'); }
  finally { autoBusy = false; if (autoAgain) { autoAgain = false; autoSoon(); } }
}
// before anything takes a project's place, all of it is written down: closing it halfway would leave it without its pictures
async function settle() {
  if (!proj || !autoReady) { for (let i = 0; i < 1200 && autoBusy; i++) await sleep(50); return; } flush(); if (!autoBusy && $('bAuto').dataset.s === 'ok') return; const T = setTimeout(() => { $('loading').hidden = false; $('empty').hidden = true; $('loadHd').textContent = `Saving ${st.name || 'your project'} first`; $('loadTxt').textContent = ''; }, 350);
  try { flush(); clearTimeout(autoT); for (let n = 0; n < 4; n++) { for (let i = 0; i < 2400 && autoBusy; i++) { if (i % 6 === 5) $('loadTxt').textContent = $('autoTxt').textContent; await sleep(50); } if ($('bAuto').dataset.s === 'ok' || $('bAuto').dataset.s === 'off') break; clearTimeout(autoT); await autoSave(); } } catch (e) { console.warn(e); } finally { clearTimeout(T); $('loading').hidden = true; }
}
// pictures that could not be brought back leave the design
function dropPicsOf(d, gone) { const L = (d.layers || []).filter(l => l.type === 'image' && gone(l)); if (!L.length) return L; const ids = new Set(L.map(l => l.id)); d.layers = d.layers.filter(l => !ids.has(l.id)); d.order = (d.order || []).filter(id => !ids.has(id)); ids.forEach(id => delete d.anim[id]); return L; }
// both pages from saved work, in today's or an older shape
function setDocs(a, b, page) {
  const fmt = d => (Comp.FMT[d.fmt] ? d.fmt : '4x5'); let S = merge(DEF(a ? fmt(a) : '4x5'), a), P = b ? merge(psdDoc(fmt(b)), b) : null; if (!b && a) { let was; [S, was] = partWays(S); if (was) { P = was; page = page || (a.ring && a.ring.on ? 'show' : 'psd'); } }
  for (const [d, q] of [[S, a], [P, b]]) if (d && q) for (const k of ['src', 'art', 'fin']) if (q[k] !== undefined && q[k] !== null) d[k] = q[k]; // kept only when a design was opened
  for (const d of [S, P]) if (d) sanitizeOrder(d); wing = page === 'psd' && P ? 'psd' : 'show'; st = wing === 'psd' ? P : S; away.show = wing === 'psd' ? parked(S) : null; away.psd = wing === 'show' && P ? parked(P) : null; if (!st.order.includes(curL)) curL = st.order[st.order.length - 1] || 'head';
}
async function loadProject(head, read, useSt) {
  if (useSt && head.st) setDocs(head.st, head.psd, head.page);
  const docs = Object.keys(WING).map(docOf).filter(Boolean), total = head.flyers.length + docs.reduce((n, d) => n + (d.layers || []).filter(l => l.asset).length, 0); let n = 0; const tick = () => { $('loadTxt').textContent = `${++n} of ${total}`; };
  for (const k of await read.keys('t:')) { try { const b = await read(k), name = k.slice(2), face = new FontFace(name, await b.arrayBuffer()); await face.load(); document.fonts.add(face); fontData[name] = b; onDisk.set(k, b); if (!customFonts.includes(name)) customFonts.push(name); } catch (e) { /* skip a font that no longer loads */ } }
  for (const k of SLOTS) { const b = await read('s:' + k).catch(() => null); if (!b) { if (k !== 'logo') as[k] = null; continue; } if (k === 'logo') await setLogo(b); else as[k] = await createImageBitmap(b); onDisk.set('s:' + k, as[k]); }
  for (const w in BGK) { const b = await read(BGK[w]).catch(() => null), g = b ? await createImageBitmap(b) : null; if (w === wing) as.bgImg = g; else if (away[w]) away[w].bgImg = g; if (g) onDisk.set(BGK[w], g); }
  const F = []; for (const f of head.flyers) { const b = await read('f:' + f.key).catch(() => null) || (f.src ? await fetchBlob(f.src).catch(() => null) : null); tick(); if (!b) continue; try { F.push(await flyerOf(b, { name: f.name, key: f.key, demo: f.demo, src: f.src })); onDisk.set('f:' + f.key, b); } catch (e) { console.warn(e); } }
  flyers = F; rebuild(); renderList();
  for (const l of docs.flatMap(d => d.layers || [])) if (l.asset && !as.assets[l.asset]) { const b = await read('a:' + l.asset).catch(() => null); tick(); if (b) { as.assets[l.asset] = Device.fitLayer(await Store.toCanvas(b), l.w || 1080); onDisk.set('a:' + l.asset, as.assets[l.asset]); } }
  for (const m of docs.flatMap(d => d.merges || [])) for (const l of m.parts) if (l.asset && !as.assets[l.asset]) { const q = await read('a:' + l.asset).catch(() => null); if (q) { as.assets[l.asset] = Device.fitLayer(await Store.toCanvas(q), l.w || 1080); onDisk.set('a:' + l.asset, as.assets[l.asset]); } }
  for (const a of docs.flatMap(prePics)) if (!as.assets[a]) { const q = await read('a:' + a).catch(() => null); if (q) { as.assets[a] = await Store.toCanvas(q); onDisk.set('a:' + a, as.assets[a]); } }
  for (const d of docs) d.merges = (d.merges || []).filter(m => m.parts.every(l => as.assets[l.asset]));
  // a layer whose picture is gone would only show an empty box
  const lost = docs.flatMap(d => dropPicsOf(d, l => !as.assets[l.asset]));
  if (head.smStyle && ($('smFeel').value = head.smStyle, !$('smFeel').value)) $('smFeel').value = 'auto'; paintFeel(); smSeed = head.smSeed || 0; if (head.smLen) { $('smLen').value = head.smLen; $('vSmLen').textContent = (+head.smLen).toFixed(1) + ' s'; }
  for (const d of docs) sanitizeOrder(d); fontOptions(); paintWing(); buildBack(); rebuild(); renderList(); syncUI(); backRows(); renderLayers(); layerOptions(); renderSmart(); renderBgUI(); loadFont(); dirty = true;
  if (head.from) { const b = await read('d:file').catch(() => null); if (b) backBoards(b, head.from); }
  return lost.length;
}
async function backBoards(b, o) { // the frames of the design it came from, ready to be picked again
  const mine = proj; onDisk.set('d:file', b); $('boardsCard').hidden = true; const file = new File([b], o.name); onDisk.set('d:file', file);
  try { lastPsd = { file, psd: null, board: o.board, pics: null, on: new Set(o.on) }; const psd = await readPSD(file); if (proj !== mine || !lastPsd || lastPsd.file !== file) return; lastPsd.psd = psd; paintBoards(psd, o.board); } catch (e) { console.warn(e); if (lastPsd && lastPsd.file === file) lastPsd = null; }
}
/* ---------- projects: the start screen lists them, each one opens, saves and closes on its own ---------- */
let opening = false, stampAt = 0; async function opened() { for (let i = 0; i < 600 && opening; i++) await sleep(50); }
function emptyProject() { // everything of the last project leaves, its pictures first
  clearTimeout(autoT); autoReady = false; autoAgain = false; setPlaying(false); Snd.stop(); onDisk.clear(); for (const k in as.assets) if (as.assets[k] instanceof HTMLCanvasElement) Device.free(as.assets[k]); as.assets = {}; for (const k of SLOTS) as[k] = null; as.logoWhite = null; as.bgImg = null; for (const w in away) away[w] = null; for (const f of flyers) if (f.url) URL.revokeObjectURL(f.url); flyers = []; lastPsd = null; $('boardsCard').hidden = true; $('boardHint').hidden = true; smMsg(''); for (const k in fontData) delete fontData[k]; customFonts.length = 0;
  hist = []; hi = -1; sel = null; curL = 'head'; selKey = -1; t = 0; ticks.clear(); ordTap = null; if (tlW) tlW.clearPicked();
}
const repaint = () => { fontOptions(); paintWing(); buildBack(); rebuild(); renderList(); syncUI(); backRows(); renderLayers(); layerOptions(); renderSmart(); renderBgUI(); loadFont(); renderStyles(); dirty = true; };
async function openProject(id, first) {
  const p = Projects.get(id); if (!p || opening) return; if (proj && proj.id === id && autoReady) { Home.hide(); setPlaying(true); return; } opening = true;
  try {
    await settle();
    let mine = false; try { mine = !!first && (localStorage.getItem('inxpire-ls') || 'first') === id && !!localStorage.getItem(KEY); } catch (e) { /* storage may be off */ } // the settings kept on every change may be newer than the last full save
    if (Device.safe) { Home.hide(); $('loading').hidden = true; $('empty').hidden = true; $('calm').hidden = false; const go = await new Promise(q => { $('calmGo').onclick = () => q(true); $('calmNew').onclick = () => q(false); }); $('calm').hidden = true; Device.calmDown(); if (!go) { Home.show(); return; } } // it closed twice in ten minutes: ask before loading it again
    if (mine) { const keep = [st, away.show, away.psd, wing]; emptyProject(); st = keep[0]; away.show = keep[1]; away.psd = keep[2]; } else emptyProject();
    Home.hide(); autoUI('ok'); Store.use(p.db); proj = p; Projects.last(id); p.used = Date.now(); Projects.put(p); let head = null; try { head = await Store.get('project'); } catch (e) { autoFail = (e && e.message) || 'storage is off'; autoUI('off'); }
    if (!head || !head.v) { if (mine) { for (const w in WING) { const d = docOf(w); if (d) { d.merges = []; dropPicsOf(d, () => true); } } } else setDocs(DEF(), null, p.page); repaint(); }
    else {
      $('loading').hidden = false; $('empty').hidden = true; $('loadHd').textContent = `Opening ${p.name || 'your project'}`; $('loadTxt').textContent = '';
      try { const all = await Store.keys(), read = k => Store.get(k); read.keys = async q => all.filter(k => k.startsWith(q)); await loadProject(head, read, !mine); autoAt = head.at; } catch (e) { console.warn(e); UI.toast('Some of this project could not be opened'); }
      $('loading').hidden = true; if (p.name && !st.name) { st.name = p.name; } else if (p.renamed) st.name = p.name; delete p.renamed; repaint();
    }
    if (Device.died) { UI.toast('Your phone ran low on memory, so the app opened in a lighter mode. Your work is safe'); Device.died = false; }
    commit(); undoBtns(); showTab(WING[wing][0]); if (mobile()) closeSheet(); if (!autoFail) { autoReady = true; autoUI('ok'); } keepStore(); setPlaying(true);
  } finally { opening = false; }
}
function keepStore() { try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) { /* optional */ } }
async function makeProject(page, o = {}) {
  if (opening) return; opening = true;
  try { await settle(); emptyProject(); const p = Projects.fresh(page); Home.hide(); autoFail = Projects.ok ? '' : 'this browser is not keeping data'; Store.use(p.db); proj = p; setDocs(DEF(), page === 'psd' ? psdDoc('4x5') : null, page); for (const d of [docOf('show'), docOf('psd')]) if (d) Object.assign(d.exp, { res: Prefs.get('res') === 2 ? 2 : 1, fps: Prefs.get('fps') === 60 ? 60 : 30 }); $('smFeel').value = 'auto'; smSeed = 0; paintFeel(); repaint(); if (page === 'show' && !o.bare) await loadDemo(true); commit(); undoBtns(); showTab(WING[wing][0]); if (mobile() && page !== 'psd') closeSheet(); if (!autoFail) { autoReady = true; autoUI('ok'); } else autoUI('off'); keepStore(); setPlaying(true); } finally { opening = false; }
}
async function openFile(f) {
  await opened(); if (busy || opening) return; $('loading').hidden = false; $('empty').hidden = true; $('loadHd').textContent = 'Opening ' + f.name; $('loadTxt').textContent = ''; try { const { head, blobs } = await Store.unpack(f), read = async k => blobs[k]; read.keys = async q => Object.keys(blobs).filter(k => k.startsWith(q)); await makeProject(head.page === 'psd' ? 'psd' : 'show', { bare: true }); $('loading').hidden = false; $('loadHd').textContent = 'Opening ' + f.name; const lost = await loadProject(head, read, true); if (!st.name) st.name = f.name.replace(/\.inxpire$/i, '').slice(0, 60); $('loading').hidden = true; onDisk.clear(); repaint(); hist = []; hi = -1; commit(); undoBtns(); showTab(WING[wing][0]); if (mobile()) closeSheet(); persist(); UI.toast(lost ? `Opened, but ${lost} picture layers were missing` : 'Project opened'); setPlaying(true); }
  catch (er) { console.warn(er); $('loading').hidden = true; UI.toast('That file could not be opened: ' + (er && er.message ? er.message : er)); }
}
async function stampProject(now) { // the list shows its name, when it was saved and a small picture of it
  if (!proj) return; const p = proj, o = docOf(wing === 'psd' ? 'show' : 'psd'); p.name = st.name || (o && o.name) || ''; p.page = wing; if (!now) p.at = Date.now();
  if (now || Date.now() - stampAt > 12000 || !p.pic) try { stampAt = Date.now(); const c = clips(), q = shotOf(420, wing === 'show' && c.length ? (c[0].open + Math.min(0.35, st.hold * 0.4)) % D : D * 0.55); p.pic = await new Promise(ok => q.toBlob(ok, 'image/jpeg', 0.82)); Device.free(q); dirty = true; } catch (e) { console.warn(e); }
  await Projects.put(p);
}
async function goHome() {
  if (busy) { UI.toast('Your video is still being made'); return; } if (Home.on) return; for (let i = 0; i < 200 && opening; i++) await sleep(50); if (opening || Home.on) return; flush(); setPlaying(false); Snd.stop(); UI.close && UI.close();
  const from = proj && proj.id; if (autoReady && proj) { await settle(); if (Projects.get(proj.id)) await stampProject(true); }
  Home.show(from); if (Device.lite && Projects.ok) { emptyProject(); proj = null; setDocs(DEF(), null, 'show'); repaint(); }
}
async function bootProject(hot) {
  autoUI('ok'); $('loading').hidden = true; $('empty').hidden = true; await Projects.init(); const last = Projects.get(Projects.last()) || Projects.list()[0];
  Home.setup({ open: id => openProject(id, booting()), make: p => makeProject(p), file: openFile, tile: k => pvTile(k), dropped: id => { if (proj && proj.id === id) { emptyProject(); proj = null; } },
    rename: async (p, v) => { p.name = v; if (proj && proj.id === p.id) { st.name = v; const d = docOf(wing === 'psd' ? 'show' : 'psd'); if (d) d.name = v; $('pjName').value = v; save(); } else p.renamed = 1; await Projects.put(p); },
    toApp: onSite && !matchMedia('(pointer: coarse)').matches ? p => projToApp(p) : null,
    pack: async p => { try { UI.toast('Packing the project…'); const all = await Store.readAll(p.db), head = all.project; delete all.project; if (!head) throw new Error('it is empty'); await saveBlob(Store.pack(head, all), `${(p.name || 'InXpire project').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').trim() || 'InXpire project'}.inxpire`); } catch (e) { UI.toast('That project could not be packed: ' + e.message); } } });
  if (hot || location.hash === '#go') { const I = $('splash'); if (I) I.remove(); if (last) await openProject(last.id, true); else await makeProject('show'); booted = true; return; }
  if (fromFig) { inbox = true; if ($('splash')) $('splash').remove(); Home.show(); booted = true; figArrive(); return; }
  // a design from Figma is simply there again
  if (last && (Prefs.get('start') === 'last' || last.fig) && !inbox) { if (!Prefs.get('intro')) $('splash').remove(); Home.show(); const go = openProject(last.id, true); booted = true; if ($('splash')) await Home.intro(); await go; return; }
  Home.show(); if (Prefs.get('intro')) await Home.intro(); else if ($('splash')) $('splash').remove();
}
async function projToApp(p) { // from the website into the Windows or Mac app that is open on this computer
  const DOOR = 'http://localhost:47653', no = () => UI.toast('Open the InXpire app on this computer first, then try again', { label: 'Save a file', run: () => $('bProjSave').click() }); UI.toast('Looking for the app…');
  try { const c = new AbortController(), T = setTimeout(() => c.abort(), 20000), r = await fetch(DOOR + '/hello', { signal: c.signal }); clearTimeout(T); if (!r.ok || (await r.json()).app !== 'inxpire') return no(); } catch (e) { return no(); }
  try { if (proj && p && proj.id === p.id) { flush(); await settle(); } const all = await Store.readAll(p.db), head = all.project; delete all.project; if (!head) throw new Error('it is empty'); const r = await fetch(DOOR + '/project?name=' + encodeURIComponent(p.name || 'InXpire project'), { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: Store.pack(head, all) }); if (!r.ok) throw new Error('the app did not take it'); UI.toast('It is open in the app'); } catch (e) { UI.toast('That did not work: ' + e.message); }
}
let inbox = false; // a file is waiting to be opened
const onSite = !!window.INXPIRE_HOSTED && !window.INXPIRE_APP, fromFig = onSite && location.hash === '#figma';
const noted = []; for (const k of ['error', 'unhandledrejection']) addEventListener(k, e => { const r = e.reason || e.error || e; noted.push(`${new Date().toLocaleTimeString()} ${String(r && r.stack || r && r.message || r).slice(0, 400)}`); if (noted.length > 12) noted.shift(); });
Prefs.setup({ easy: () => isEasy(), setEasy: v => { if (isEasy() !== v) setEasy(v); }, canBig: () => canBig && !Vision.weak, big: () => $('smBig').checked, setBig: v => { if ($('smBig').checked !== v) $('smBig').click(); }, settle, projects: () => Projects.list().length, log: () => noted,
  changed: k => { if (k === 'theme') applyTheme(Prefs.theme(), true); if (k === 'quality') { dirty = true; sizePreview(); } if (k === 'calm') { document.querySelectorAll('.pv').forEach(pvStop); Tiles.wake(); } } });
$('bPrefs').addEventListener('click', () => Prefs.show()); $('hPrefs').addEventListener('click', () => Prefs.show());
/* ---------- the graphics card can stop for a moment and drop every picture it was holding. The saved copies are brought back ---------- */
let cardAt = 0; async function cardBack() {
  if (Date.now() - cardAt < 20000 || !proj || Home.on) return; cardAt = Date.now(); noted.push(`${new Date().toLocaleTimeString()} the graphics card stopped`); for (let i = 0; i < 3000 && (busy || opening); i++) await sleep(200); const id = proj && proj.id; if (!id || Home.on) return; await settle(); if (!Projects.get(id) || autoFail) return;
  if (window.INXPIRE_APP === 'desktop') { const k = 'inxpire-card', L = (sessionStorage.getItem(k) || '').split(',').filter(v => v && Date.now() - v < 6e5); if (L.length < 3) { sessionStorage.setItem(k, [...L, Date.now()].join()); location.hash = '#go'; location.reload(); return; } }
  autoReady = false; proj = null; await openProject(id); UI.toast('The graphics card stopped for a moment. Your design is back');
}
pv.addEventListener('contextlost', () => setTimeout(cardBack, 1200));
let booted = false; const booting = () => { const v = !booted; booted = true; return v; };
$('bHome').addEventListener('click', goHome); document.querySelector('.bar .logo').addEventListener('click', goHome);
$('home').addEventListener('dragover', e => { e.preventDefault(); e.stopPropagation(); }); $('home').addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); document.body.classList.remove('dragging'); openAny([...e.dataTransfer.files]); });
async function openAny(F) { if (!F.length || busy) return; if (Packs.on && F.some(Packs.isPack)) { await addPacks(F.filter(Packs.isPack)); return; } const pj = F.find(f => /\.inxpire$/i.test(f.name)), ds = F.find(opensHere); if (pj) return openFile(pj); if (ds) { await makeProject('psd'); if (proj && /\.inxfig$/i.test(ds.name)) proj.fig = 1; await smartOpen(ds); return; } if (F.some(f => /^image\//.test(f.type))) { await makeProject('show'); addFiles(F); } } // whatever arrives on the start screen, or is opened with the app
// ---- pasting: a picture copied anywhere comes in as a layer or a flyer
let leftAt = 0; addEventListener('blur', () => { leftAt = Date.now(); });
/* ---- a design from the Figma plugin that travels on the clipboard: this page takes it by itself, or with Ctrl V ---- */
function figIn(html) { const g = k => { const i = html.indexOf(k + '="'); if (i < 0) return ''; const a = i + k.length + 2, b = html.indexOf('"', a); return b < 0 ? '' : html.slice(a, b); }, data = g('data-inxfig'); if (data.length < 24) return null; let name = 'Figma design'; try { name = decodeURIComponent(g('data-inxname')) || name; } catch (e) { /* keeps the plain name */ } return { data, name, id: g('data-inxid') }; }
async function figOpen(q) { const step = 1 << 20, P = []; for (let i = 0; i < q.data.length; i += step) { const s = atob(q.data.slice(i, i + step)), u = new Uint8Array(s.length); for (let j = 0; j < s.length; j++) u[j] = s.charCodeAt(j); P.push(u); if (P.length % 6 === 0) await sleep(0); } try { localStorage.setItem('inxpire-fig', q.id); } catch (e) { /* only for now */ } for (let i = 0; i < 300 && (opening || $('splash')); i++) await sleep(100); await openAny([new File(P, q.name + '.inxfig')]); }
let figCard = null; const figBye = () => { if (figCard) figCard.remove(); figCard = null; if (location.hash === '#figma') history.replaceState(history.state, '', location.pathname); };
async function figArrive() { // the plugin opened this page
  const c = figCard = document.createElement('div'), mk = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; e.textContent = x; if (t === 'button') e.type = 'button'; return e; }, key = /Mac/i.test(navigator.platform) ? 'Cmd V' : 'Ctrl V'; c.id = 'figIn'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-labelledby', 'figHd');
  const hd = mk('b', '', 'Bringing your design in'), p = mk('p', '', 'If the browser asks to see your clipboard, press Allow.'), go = mk('button', 'btn pri', 'Bring my design in'), no = mk('button', 'btn', 'Close'), row = mk('div', 'duo', ''); hd.id = 'figHd'; p.setAttribute('role', 'status'); row.append(go, no); const box = mk('div', 'glass', ''); box.append(hd, p, row); c.append(box); document.body.append(c); go.hidden = true; no.onclick = figBye;
  const ask = (h, t) => { hd.textContent = h; p.textContent = t; go.hidden = false; go.focus({ preventScroll: true }); };
  const look = async hand => {
    go.hidden = true; hd.textContent = 'Bringing your design in'; p.textContent = 'If the browser asks to see your clipboard, press Allow.';
    try {
      if (!navigator.clipboard || !navigator.clipboard.read) throw new Error('no clipboard'); if (!document.hasFocus()) await Promise.race([new Promise(r => addEventListener('focus', r, { once: true })), sleep(4000)]);
      let L; try { L = await navigator.clipboard.read({ unsanitized: ['text/html'] }); } catch (e) { if (e && e.name === 'NotAllowedError') throw e; L = await navigator.clipboard.read(); }
      let q = null; for (const i of L) if (i.types.includes('text/html')) q = q || figIn(await (await i.getType('text/html')).text()); if (!figCard) return;
      let had = ''; try { had = localStorage.getItem('inxpire-fig') || ''; } catch (e) { /* unknown */ } if (q && !hand && q.id && q.id === had) { figBye(); const l = Projects.get(Projects.last()); if (l) openProject(l.id); return; } // the page was only loaded again
      if (!q) { ask('There is no Figma design on the clipboard', 'Go back to the plugin in Figma, press “Open it on the website”, then come here again.'); return; } figBye(); await figOpen(q);
    } catch (e) { if (figCard) ask('Your design is ready', `Press ${key}, or press the button below and choose Allow.`); }
  };
  go.onclick = () => look(true); look(false);
}
document.addEventListener('paste', e => {
  { const q = e.clipboardData && !busy ? figIn(e.clipboardData.getData('text/html') || '') : null; if (q) { e.preventDefault(); e.stopPropagation(); figBye(); figOpen(q); return; } }
  const a = document.activeElement, typing = a && (a.tagName === 'TEXTAREA' || a.isContentEditable || (a.tagName === 'INPUT' && !/^(range|checkbox|radio|button|color|file)$/.test(a.type))), d = e.clipboardData; if (!d || typing || busy || UI.open) return;
  const F = [...d.files].filter(f => /^image\//.test(f.type)); if (F.length) { e.preventDefault(); if (Home.on) openAny(F); else dropPics(F); return; } if (copied && !Home.on) { e.preventDefault(); pasteLayer(); }
});
// the phone's Back button closes what is on top, then goes to the projects; the app closes only from there
window.inxpireBack = () => { if (backOnce()) return true; if (busy) { UI.toast('Your video is still being made'); return true; } if (Home.on) return false; goHome(); return true; };
if (window.INXPIRE_HOSTED && !window.INXPIRE_APP && window.top === window) { // the website: the browser's Back does the same, and leaves only from the projects
  let set = false; const arm = () => { if (!set && !Home.on) { set = true; history.pushState({ inxpire: 1 }, ''); } }; document.addEventListener('pointerdown', arm, true); addEventListener('popstate', () => { if (!set) return; set = false; if (window.inxpireBack()) { set = true; history.pushState({ inxpire: 1 }, ''); } else history.back(); });
}
if (window.inxpireDesktop && window.inxpireDesktop.onNews) window.inxpireDesktop.onNews(async n => { if (n === 'card') cardBack(); else if (n === 'nogpu') UI.toast('The graphics card kept stopping, so it is switched off', { label: 'Settings', run: () => Prefs.show() }); else if (n === 'prefs') Prefs.show(); else if (n === 'finish') { for (let i = 0; i < 400 && opening; i++) await sleep(50); await settle(); window.inxpireDesktop.finished(); } });
if (window.inxpireDesktop) window.inxpireDesktop.onSaved(s => { flashX(s.ok ? `Saved ${s.name} in ${s.folder}.` : s.stopped ? 'Save cancelled.' : 'The file could not be saved. Try another folder.', !s.ok && !s.stopped); if (s.ok) UI.toast('Saved in ' + s.folder, { label: 'Show it', run: () => window.inxpireDesktop.show() }); });
if (window.inxpireDesktop) window.inxpireDesktop.onFile((name, data) => { inbox = true; const go = async () => { if (opening || busy || document.getElementById('splash')) { setTimeout(go, 200); return; } await openAny([new File([data], name)]); if (Packs.isPack({ name })) return; const D = window.inxpireDesktop; if (!D.kept) return; const mine = proj; for (let i = 0; i < 600 && proj === mine; i++) { await sleep(500); if ($('bAuto').dataset.s === 'ok') { D.kept(); return; } } }; go(); }); // the app holds on to what it was sent until it is safely saved
$('home').addEventListener('keydown', e => e.stopPropagation()); addEventListener('keydown', e => { if (!Home.on) return; if (e.key === 'Escape' && !UI.open && !Prefs.open && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { e.stopPropagation(); Home.back(); return; } if (e.target === document.body) e.stopPropagation(); }, true);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && autoReady) { flush(); autoSave(); } });
window.addEventListener('pagehide', () => { if (autoReady) { flush(); autoSave(); } });
// project file: for another computer, a backup, or a browser that does not keep storage
$('bAuto').addEventListener('click', e => { e.stopPropagation(); const m = $('autoMenu'); m.hidden = !m.hidden; $('bAuto').setAttribute('aria-expanded', String(!m.hidden)); });
document.addEventListener('click', e => { if (!e.target.closest('.autowrap')) { $('autoMenu').hidden = true; $('bAuto').setAttribute('aria-expanded', 'false'); } });
$('bProjSave').addEventListener('click', async () => {
  $('autoMenu').hidden = true; autoUI('save', 'Packing…');
  try { const P = projectPics(true), B = {}; for (const k in P) B[k] = P[k] instanceof Blob ? P[k] : await Store.toBlob(P[k]); const d = new Date(), z = n => String(n).padStart(2, '0'); await saveBlob(Store.pack(projectHead(), B), `InXpire project ${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}${z(d.getMinutes())}.inxpire`); } catch (e) { console.warn(e); flashX('The project file could not be made.', true); }
  autoUI(autoFail ? 'off' : 'ok');
});
if (onSite && !matchMedia('(pointer: coarse)').matches) { $('bToApp').hidden = false; $('bToApp').addEventListener('click', () => { $('autoMenu').hidden = true; if (proj) projToApp(proj); }); }
$('projFile').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; $('autoMenu').hidden = true; if (f) openFile(f); });

function sanitizeOrder(d = st) {
  if (!Styles.LIST[d.style]) d.style = 'ring'; // a style that is no longer in the app
  const want = BUILT.filter(k => !(d.removed || []).includes(k)).concat((d.layers || []).map(l => l.id));
  d.order = (d.order || []).filter((id, i, a) => want.includes(id) && a.indexOf(id) === i);
  for (const id of want) if (!d.order.includes(id)) d.order.push(id);
}
function spanOf(L) { const l = layerById(L); if (!l || l.type !== 'text' || l.anim.in === 'none') return null; const I = TextFX.inOf(l.anim.in), T_ = l.text || '', n = I.unit === 'block' ? 1 : I.unit === 'line' ? T_.split('\n').length : I.unit === 'word' ? T_.split(/\s+/).length : T_.replace(/\s/g, '').length; return [l.anim.start, l.anim.start + l.anim.dur + l.anim.stagger * Moves.last(Math.max(1, n), I.ord), I.label]; }
/* ---------- the easy view: only the steps, in order, with plain words. Nothing is changed or lost by switching ---------- */
let ezKey = '', ezAuto = '';
const wordsOf = el => { const W = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = W.nextNode())) if (n.nodeValue.trim()) return n; return null; };
function ezWords(on) { document.querySelectorAll('[data-ez]').forEach(el => { const n = wordsOf(el); if (!n) return; if (on) { if (el.dataset.was === undefined) el.dataset.was = n.nodeValue; n.nodeValue = el.dataset.ez; } else if (el.dataset.was !== undefined) { n.nodeValue = el.dataset.was; delete el.dataset.was; } }); }
function ezBar() { // what can be done with the layer that is picked, above the preview
  const id = isEasy() && !ordTap && sel && sel !== 'ring' && st.order.includes(sel) ? sel : '', n = chosen().length, l = layerById(id), nm = !id ? '' : n > 1 ? n + ' layers' : Anim.label(st, id), key = id && id + '|' + n + '|' + nm; if (key === ezKey) return; ezKey = key; const B = $('ezBar'); B.hidden = !id; document.body.classList.toggle('ezsel', !!id); if (!id) return;
  const b = (k, ic, label, only) => `<button type="button" class="btn sm${only ? ' io' : ''}" data-e="${k}"${only ? ` title="${label}" aria-label="${label}"` : ''}>${UI.ic(ic, 16)}${only ? '' : `<span>${label}</span>`}</button>`, tx = editable(id);
  B.innerHTML = '<b></b>' + (n > 1 ? '' : tx ? b('words', 'edit', 'Edit words') + b('look', 'type', 'Font and colour') : l ? (l.type === 'image' ? b('pic', 'swap', 'Change picture') : '') : b('brand', 'edit', 'Change it')) + b('del', 'bin', 'Delete', true) + b('done', 'tick', 'Done', true); B.firstChild.textContent = B.firstChild.title = nm;
}
$('ezBar').addEventListener('click', e => { const q = e.target.closest('[data-e]'), id = sel; if (!q || !id) return; const k = q.dataset.e;
  if (k === 'words') editText(id); else if (k === 'look') editLayer(id); else if (k === 'pic') swapImage(id); else if (k === 'brand') showTab('brand'); else if (k === 'done') pick(null);
  else if (chosen().length > 1) deleteMany(chosen()); else { const nm = Anim.label(st, id); deleteLayer(id); pick(null); renderSmart(); after('Deleted ' + nm); } });
function ezPaint() { if (!isEasy()) return; ezBar(); const has = psdLayers().length > 0; if ($('ezDockP').hidden === has) $('ezDockP').hidden = !has; if ($('ezDemo').hidden !== $('bDemo').hidden) $('ezDemo').hidden = $('bDemo').hidden; if (ezAuto !== feelAuto) { ezAuto = feelAuto; renderFeels(); } }
function setEasy(on, quiet) {
  const B = document.body.classList; if (B.contains('easy') === on) return; UI.close(); if (textEd) closeTextEd(true); if (ordTap) endTap(false); const sheet = B.contains('sheet');
  if (on) { pick(null); if (zoom !== 1) setZoom(1); if (ui.make === 'png') setMake('mp4'); } B.toggle('easy', on); ui.easy = on; uiSave(); $('bEasy').setAttribute('aria-checked', String(on)); $('bEasy').title = on ? 'Show every tool again' : 'Easy view: only the steps you need'; ezWords(on); document.querySelectorAll('.pane .fold h3 button').forEach(b => { b.tabIndex = on ? -1 : 0; });
  ezKey = '-'; ezBar(); ezAuto = feelAuto; renderStyles(); renderFeels(); dock(); showTab(tab); if (mobile() && !sheet && !on) closeSheet(); ezPaint(); paintSnd(); foldBtns(); UI.thumbs(); zoomPct(); paintRanges(true); Tiles.wake(); dirty = true;
  if (!quiet) UI.toast(on ? 'Easy view is on. Follow the steps from top to bottom' : 'Every tool is back. Your work is just as you left it');
}
$('bEasy').addEventListener('click', () => setEasy(!isEasy())); setInterval(() => { if (!document.hidden && !busy) ezPaint(); }, 300);
$('ezAdd').addEventListener('click', () => $('fFiles').click()); $('ezDemo').addEventListener('click', () => $('bDemo').click()); $('ezShuf').addEventListener('click', () => $('smShuffle').click());
$('ezMix').addEventListener('click', () => { const L = [...EASY_STY, ...favs.styles, 'helix', 'bento', 'fan', 'bracelet', 'tower', 'drift', 'bloom', 'popup', 'orbit', 'infinity', 'dna', 'studio'].filter(k => Styles.LIST[k] && k !== st.style); st.style = L[Math.floor(Math.random() * L.length)]; renderStyles(); rebuild(); t = 0; setPlaying(true); after(Styles.LIST[st.style].label); });
document.addEventListener('click', e => { const g = e.target.closest('[data-ezgo]'); if (g) { showTab(g.dataset.ezgo); return; } if (e.target.closest('[data-ezmake]') && !busy) { showTab('export'); setMake('mp4'); $('bMp4').click(); } });
$('ezSeek').addEventListener('input', e => { setPlaying(false); t = Math.min(D - 0.001, e.target.value / 1000 * D); dirty = true; });
{ const all = UI.menu, off = /^(Animate|Copy|Paste animation|Rename|Add a keyframe|Start at the playhead|Remove animation|Split into|Merge|Hide|Show only|Lock|Unlock|Edit image|Edit shape|Add as a layer|Show grid)/; UI.menu = (items, ...a) => all(isEasy() ? items.filter(q => !q || q === '-' || !off.test(q.label || '')) : items, ...a); }
function start(saved) {
  try {
    const own = k => JSON.parse(localStorage.getItem(k) || 'null'), raw = saved && saved.show ? saved.show : saved && saved.v ? saved : own(KEY) || own('flyer-ring-animator'), two = saved && saved.show ? saved.psd : own(KEY_PSD);
    if (raw || two) setDocs(raw, two, saved && saved.show ? saved.page : localStorage.getItem(KEY + '-page'));
  } catch (e) {}
  if (!FONTS.includes(st.head.font)) st.head.font = 'Plus Jakarta Sans';
  pkAdders(); fontOptions(); UI.dress(); chips(); bind(); syncUI(); setPlaying(true); undoBtns();
  sanitizeOrder(); paintWing(); renderStyles(); renderFeels(); renderPresetsUI(); renderLayers(); layerOptions(); renderSmart(); renderBgUI(); applyTheme(Prefs.theme(), true); $('smLen').value = st.len || 7; $('vSmLen').textContent = (+$('smLen').value).toFixed(1) + ' s'; setPrompt(localPrompt('a glossy gift box with a lime ribbon'));
  Paper.back = () => { inUse.clear(); for (const f of new Set([...flyers, ...hist.flatMap(h => h.f)])) f.tex = null; backTex = null; try { R = Paper.create(); buildBack(); rebuild(); } catch (e) { console.warn(e); } dirty = true; };
  try { R = Paper.create(); } catch (e) { $('nogl').hidden = false; $('loading').hidden = true; console.error(e); }
  tlW = Widgets.timeline($('tl'), {
    D: () => D, t: () => t, markers, clips, film: () => wing === 'show',
    sounds: () => (st.sfx.on && hasWork() ? cueL : null), quiet: () => !!ui.mute, sound: q => { if (q.id && layerById(q.id)) pick(q.id); t = Math.max(0, q.t - 0.3); dirty = true; if (!mobile()) showTab('sound'); },
    value: (L, tt) => Anim.at(st, L, tt),
    seek: x => { t = x; dirty = true; },
    keys: L => Anim.keys(st, L), sel: () => curL, selKey: () => selKey,
    picks: chosen, choose: (L, e) => chooseRow(L, e, Anim.ids(st)), restack: (ids, before) => restack(ids, before, Anim.ids(st)),
    // a whole layer slides in time: its entrance moves, its exit and a wait at 0 s stay
    slide: ids => ids.flatMap(L => { const ks = Anim.keys(st, L), l = layerById(L), hold = ks.length > 2 && ks[0].t < 0.02 ? 1 : 0, out = ks.filter((k, i) => !k.fo && i >= hold && (i < ks.length - 2 || !(l && l.mo && l.mo.out))).map(k => ({ L, k, t0: k.t })); if (l && l.type === 'text' && l.anim.in !== 'none' && !locked(L)) out.push({ L, a: l.anim, t0: l.anim.start }); return locked(L) ? [] : out; }),
    slideTo: (S, dt) => { for (const q of S) if (q.a) q.a.start = Widgets.snap(q.t0 + dt); else q.k.t = Widgets.snap(q.t0 + dt); for (const L of new Set(S.map(q => q.L))) if (st.anim[L]) Anim.sort(st, L); dirty = true; },
    room: S => { const lo = Math.min(...S.map(q => q.t0)); let hi = D - Math.max(...S.map(q => q.t0)); for (const L of new Set(S.map(q => q.L))) { const mine = S.filter(q => q.L === L && q.k), rest = Anim.keys(st, L).filter(k => !mine.some(q => q.k === k) && k.t > Math.max(...mine.map(q => q.t0))); if (rest.length && mine.length) hi = Math.min(hi, Math.min(...rest.map(k => k.t)) - Math.max(...mine.map(q => q.t0)) - 0.03); } return [-lo, Math.max(0, hi)]; },
    select: (L, i) => { if (curL !== L || sel !== L) pick(L); selKey = i; dirty = true; grW && grW.draw(); },
    moveKey: (L, i, tt) => { const ks = st.anim[L], k = ks[i]; k.t = tt; Anim.sort(st, L); selKey = ks.indexOf(k); dirty = true; return selKey; },
    commit: () => { if (wing === 'psd') { if (st.stepOn) st.steps = readSteps().map(s => s.flat()); renderOrder(); } save(); },
    layers: () => Anim.ids(st), label: L => Anim.label(st, L),
    span: spanOf,
    visible: L => (Anim.built(L) ? st[L] : layerById(L) || {}).on !== false,
    keyAt: L => Anim.keyAt(st, L, t),
    sortKeys: L => { Anim.sort(st, L); dirty = true; },
    reselect: k => { const ks = st.anim[curL] || []; const i = ks.indexOf(k); if (i >= 0) selKey = i; dirty = true; },
    addKey: (L, tt) => { if (playing) setPlaying(false); t = tt; curL = sel = L; selKey = Anim.addKey(st, L, tt); dirty = true; save(); grW && grW.draw(); },
    toggleKey: (L, tt) => { if (playing) setPlaying(false); t = tt; curL = sel = L; const i = Anim.keyAt(st, L, tt); if (i >= 0) { Anim.deleteKey(st, L, i); selKey = -1; } else selKey = Anim.addKey(st, L, tt); dirty = true; save(); grW && grW.draw(); },
    setProp: (L, p, v) => { if (playing) setPlaying(false); const i = Anim.setValue(st, L, Widgets.snap(t), { [p]: v }); if (i >= 0) selKey = i; dirty = true; },
    remove: L => { const nm = Anim.label(st, L); deleteLayer(L); after('Deleted ' + nm); },
    editText: L => editText(L), editable: L => editable(L), locked,
    menu: (q, at) => { if (busy) return; if (q.clip) flyerMenu(q.clip - 1, at); else if (q.key >= 0) keyMenu(q.L, q.key, at); else if (q.L) layerMenu(q.L, at); else emptyMenu(at, null); },
    toggle: L => { const o = Anim.built(L) ? st[L] : layerById(L); if (!o) return; o.on = !(o.on !== false); syncUI(); renderLayers(); dirty = true; save(); },
  });
  grW = Widgets.graph($('graph'), {
    get: graphEase,
    set: (e, final) => { const ks = Anim.keys(st, curL); if (!graphEase()) return; ks[selKey].e = e; delete ks[selKey].sp; dirty = true; if (final) save(); },
  });
  window.addEventListener('resize', () => { dirty = true; grW.draw(); });
  buildBack(); rebuild(); renderList(); loadFont();
  if (document.fonts) document.fonts.ready.then(() => { dirty = true; });
  if (wing === 'psd') showTab('smart'); bootProject(!!saved);
  paintBacks(); if (mobile()) closeSheet(); dock(); zoomPct(); setLib(true); if (ui.easy) setEasy(true, true); paintGrid(); UI.thumbs(); lenNote();
  window.claude?.hot?.snapshot?.(() => ({ v: 4, page: wing, show: docOf('show'), psd: docOf('psd') }));
  setTimeout(downloads, 50);
  initAI();
  requestAnimationFrame(frame);
  if (window.INXPIRE_HOSTED && !window.INXPIRE_APP) warm();
}
// the website: once the page is calm, the readers for PSD and PDF files are saved on this device, so opening a design never waits for the network
async function warm() {
  if (!navigator.serviceWorker || (navigator.connection && navigator.connection.saveData)) return; await navigator.serviceWorker.ready; await sleep(6000); if (!navigator.serviceWorker.controller) return;
  for (const f of ['ag-psd.js', 'pdf.min.js', 'pdf.worker.min.js', 'tf.min.js']) { for (let i = 0; i < 600 && busy; i++) await sleep(500); try { await (await fetch('lib/' + f)).arrayBuffer(); } catch (e) { return; } await sleep(800); }
}
document.addEventListener('keydown', e => { if (e.key === 'Tab') document.documentElement.classList.add('keys'); }, true);
const hot = window.claude?.hot;
const go1 = () => (hot?.ready ? hot.ready(start) : start(hot?.data ?? null)); if (Packs.on) Promise.race([Packs.load(), sleep(2500)]).finally(go1); else go1();
}
