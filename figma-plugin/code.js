// Animate with InXpire: takes the frames you pick apart, layer by layer, and hands them to InXpire Animator.
// Your design is never changed: the plugin works on a copy, which it removes when it is done.
const WIDTH = 2160, MOST = 110, FRAMES = 30;
figma.showUI(__html__, { width: 340, height: 560, themeColors: true });

const BOARD = ['FRAME', 'COMPONENT', 'INSTANCE'], SOLID = ['PASS_THROUGH', 'NORMAL'];
const say = m => figma.ui.postMessage(m), rest = () => new Promise(r => setTimeout(r, 1));
const has = (n, k) => k in n, kids = n => has(n, 'children') ? n.children.filter(c => c.visible !== false) : [];
let stop = false, busy = false;

function boards() { // the frames picked, or every frame on the page that looks like a design
  const up = n => { let q = n; while (q.parent && q.parent.type !== 'PAGE' && q.parent.type !== 'SECTION') q = q.parent; return q; }, picked = [];
  for (const n of figma.currentPage.selection) { const list = n.type === 'SECTION' ? n.children : [BOARD.includes(n.type) ? n : up(n)]; for (const q of list) if (BOARD.includes(q.type) && q.visible !== false && !picked.includes(q)) picked.push(q); }
  if (picked.length) return { list: picked.slice(0, FRAMES), picked: true };
  const all = []; for (const n of figma.currentPage.children) for (const q of n.type === 'SECTION' ? n.children : [n]) if (BOARD.includes(q.type) && q.visible !== false && q.width >= 200 && q.height >= 200 && q.width / q.height < 4 && q.height / q.width < 4) all.push(q);
  return { list: all.slice(0, FRAMES), picked: false };
}
function tell() { if (busy) return; const b = boards(); say({ type: 'frames', picked: b.picked, list: b.list.map(n => ({ name: n.name, w: Math.round(n.width), h: Math.round(n.height) })) }); }
figma.on('selectionchange', tell); figma.on('currentpagechange', tell);

const VEC = ['VECTOR', 'BOOLEAN_OPERATION', 'STAR', 'POLYGON', 'LINE', 'ELLIPSE', 'RECTANGLE'];
const seen = l => Array.isArray(l) && l.some(p => p.visible !== false && (p.opacity === undefined || p.opacity > 0));
const photo = n => has(n, 'fills') && Array.isArray(n.fills) && n.fills.some(p => (p.type === 'IMAGE' || p.type === 'VIDEO') && p.visible !== false);
function inside(n, o) { for (const c of kids(n)) { o.n++; if (c.type === 'TEXT') o.text++; else if (photo(c)) o.pics++; else if (VEC.includes(c.type)) o.vec++; if (has(c, 'children')) inside(c, o); } return o; }
function whole(n, B, groups, deep) { // true when a group is really one thing: a logo, an icon, a button, a masked picture
  if (!['GROUP', 'FRAME'].includes(n.type) || deep > 7) return true;
  const K = kids(n), box = n.absoluteBoundingBox, a = box ? box.width * box.height / (B.width * B.height) : 0;
  if (!K.length || !SOLID.includes(n.blendMode) || K.some(c => c.isMask)) return true;
  if (has(n, 'effects') && n.effects.some(e => e.visible !== false)) return a < 0.6;
  if (n.type === 'FRAME' && n.clipsContent && box && a < 0.9) for (const c of K) { const q = c.absoluteBoundingBox; if (q && (q.x < box.x - 1 || q.y < box.y - 1 || q.x + q.width > box.x + box.width + 1 || q.y + q.height > box.y + box.height + 1)) return true; } // a picture cropped by its frame
  if (a > 0.7) return false; if (groups) return true;
  const m = inside(n, { n: 0, text: 0, pics: 0, vec: 0 });
  if (!m.text && !m.pics) return true; // only shapes: an icon or a logo
  if (a < 0.012) return true;
  if (m.n <= 3 && m.text === 1 && a < 0.1 && (n.type === 'FRAME' ? seen(n.fills) || seen(n.strokes) : m.vec > 0)) return true; // words on a plate: a button or a badge
  return false;
}
const BLEND = b => !b || SOLID.includes(b) ? '' : b.toLowerCase().replace(/_/g, ' ');
const pngSize = b => [b[16] * 16777216 + b[17] * 65536 + b[18] * 256 + b[19], b[20] * 16777216 + b[21] * 65536 + b[22] * 256 + b[23]];

/* ---- the plugin's own memory: which frames went out last, and the finished design itself until it has arrived. Closing the plugin or Figma loses nothing ---- */
const mem = figma.clientStorage, get = k => mem.getAsync(k).catch(() => null), put = (k, v) => mem.setAsync(k, v).catch(() => {}), del = k => mem.deleteAsync(k).catch(() => {});
async function framesOf(it) { const L = []; for (const q of (it && it.frames) || []) { let n = null; try { n = await figma.getNodeByIdAsync(q.id); } catch (e) { /* another file */ } if (n && !n.removed && BOARD.includes(n.type) && n.name === q.name) L.push(n); } return L; }
async function recall() { const it = await get('last'); if (!it) return; const bytes = (await get('designAt')) === it.at ? await get('design') : null, L = await framesOf(it); say({ type: 'kept', name: it.name, sum: it.sum, at: it.at, sent: it.sent || '', here: L.length === it.frames.length, bytes: bytes && bytes.length ? bytes : null }); }

async function save(groups, again) {
  const old = again ? await get('last') : null, list = again ? await framesOf(old) : boards().list; if (old) groups = old.groups; if (!list.length) return say({ type: 'fail', text: again ? 'Those frames are not in this file any more. Select a frame to send it.' : 'Select a frame first, then press the button again.' });
  busy = true; stop = false; const pics = [], out = [], lost = []; let glass = 0;
  const send = bytes => { say({ type: 'pic', i: pics.length, bytes }); pics.push(bytes.length); return pics.length - 1; };
  for (let f = 0; f < list.length && !stop; f++) {
    const src = list[f], k = Math.max(0.1, Math.min(4, WIDTH / src.width, 4200 / src.height)), made = []; let copy = null, count = 0;
    const png = n => n.exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: k } });
    say({ type: 'step', f, of: list.length, name: src.name, n: 0 });
    try {
      const flat = send(await png(src));
      copy = src.clone(); figma.currentPage.appendChild(copy); if (copy.type === 'INSTANCE') copy = copy.detachInstance();
      copy.x = src.absoluteBoundingBox.x + src.width + 12000; copy.y = src.absoluteBoundingBox.y; copy.name = 'InXpire is working on this copy'; if (copy.rotation) copy.rotation = 0;
      const free = n => { try { if (has(n, 'layoutMode') && n.layoutMode !== 'NONE') { const w = n.width, h = n.height; n.layoutMode = 'NONE'; if (Math.abs(n.width - w) > 0.01 || Math.abs(n.height - h) > 0.01) n.resizeWithoutConstraints(w, h); } if (has(n, 'clipsContent')) n.clipsContent = false; } catch (e) { /* stays as it is */ } }; // nothing may shift or be cut while the parts are taken out
      const O = copy.absoluteBoundingBox, B = { x: O.x, y: O.y, width: O.width, height: O.height };
      const take = async (n, name, more) => { // one picture, without its see-through or its blend mode: the app puts those back
        let o = 1, b = ''; const box = n.absoluteRenderBounds || n.absoluteBoundingBox; if (!box || box.width < 0.5 || box.height < 0.5) return null;
        if (has(n, 'effects') && n.effects.some(e => e.type === 'BACKGROUND_BLUR' && e.visible !== false)) glass++;
        try { if (has(n, 'blendMode')) b = BLEND(n.blendMode); if (has(n, 'opacity') && n.opacity < 1) { o = n.opacity; n.opacity = 1; } } catch (e) { o = 1; }
        const r = n.absoluteRenderBounds || box, bytes = await png(n), [pw, ph] = pngSize(bytes); if (!pw || !ph) return null;
        const near = q => q && Math.abs(q.width * k - pw) < 2.5 && Math.abs(q.height * k - ph) < 2.5, at = near(r) ? r : near(n.absoluteBoundingBox) ? n.absoluteBoundingBox : { x: r.x + r.width / 2 - pw / k / 2, y: r.y + r.height / 2 - ph / k / 2 };
        count++; say({ type: 'step', f, of: list.length, name: src.name, n: count, layer: name }); await rest();
        return Object.assign({ n: name, i: send(bytes), x: at.x - B.x, y: at.y - B.y, o, b }, more || {});
      };
      const ground = async (n, name) => { // the frame's own colour or picture, without what sits on it
        if (!(seen(n.fills) || seen(n.strokes) || (has(n, 'effects') && n.effects.length))) return null; const K = n.children.filter(c => c.visible !== false); K.forEach(c => { c.visible = false; }); try { return await take(n, name, { v: !photo(n) }); } finally { K.forEach(c => { c.visible = true; }); } };
      const walk = async (n, rev, deep) => {
        const m = n.children.findIndex(c => c.isMask && c.visible !== false); if (m >= 0) { const M = n.children.slice(m), said = (M.find(c => !c.isMask) || M[0]).name; figma.group(M, n, m).name = said; } // a mask cuts everything above it, so they travel together
        const L = []; for (const c of rev ? [...n.children].reverse() : [...n.children]) {
          if (stop) return L; if (c.visible === false || (has(c, 'opacity') && c.opacity < 0.004)) continue;
          try {
            if (has(c, 'children') && count < MOST && !whole(c, B, groups, deep)) {
              const rev = c.itemReverseZIndex, o = has(c, 'opacity') ? c.opacity : 1; if (o < 1) c.opacity = 1; free(c); const g = c.type === 'FRAME' ? await ground(c, c.name + ' background') : null, K = await walk(c, rev, deep + 1); L.push({ n: c.name, o, kids: (g ? [g] : []).concat(K) }); continue;
            }
            const t = c.type === 'TEXT' ? { t: c.characters.slice(0, 400), z: typeof c.fontSize === 'number' ? c.fontSize : c.height * 0.8 } : { v: VEC.includes(c.type) && !photo(c) }; const p = await take(c, c.name || 'Layer', t); if (p) L.push(p);
          } catch (e) { lost.push(c.name); }
        } return L; };
      const rev = copy.itemReverseZIndex; free(copy); const g = await ground(copy, 'Background'), L = await walk(copy, rev, 0);
      out.push({ name: src.name, w: B.width, h: B.height, k, pic: flat, layers: (g ? [g] : []).concat(L) });
    } catch (e) { lost.push(src.name + (e && e.message ? ' (' + e.message + ')' : '')); }
    finally { try { if (copy && !copy.removed) copy.remove(); } catch (e) { /* gone already */ } }
  }
  busy = false; if (stop) { say({ type: 'stopped' }); return tell(); }
  if (!out.length) return say({ type: 'fail', text: 'Nothing could be saved. ' + lost.join(', ') });
  const note = glass ? `${glass} layer${glass > 1 ? 's use' : ' uses'} a glass blur in Figma. The blur of what is behind ${glass > 1 ? 'them' : 'it'} can't come along, so add Blur in Effects if you need it.` : '';
  const at = Date.now(), name = list.length === 1 ? list[0].name : figma.root.name, n = pics.length - out.length; await del('design'); await put('last', { at, name, sum: `${n} layers from ${name}.`, groups, sent: '', frames: list.map(q => ({ id: q.id, name: q.name })) });
  say({ type: 'done', at, name, head: { v: 1, app: 'Figma', scale: 1, name: figma.root.name, boards: out, pics, note }, lost, layers: pics.length - out.length });
}
figma.ui.onmessage = async m => {
  if (m.type === 'store') { await put('design', m.bytes); await put('designAt', m.at); return; } if (m.type === 'sent') { const it = await get('last'); if (it && it.at === m.at) { it.sent = m.to; await put('last', it); } return; }
  if (m.type === 'open') return figma.openExternal(m.url);
  if (m.type === 'save' && !busy) save(m.groups, m.again).catch(e => { busy = false; say({ type: 'fail', text: String(e && e.message || e) }); }); if (m.type === 'stop') stop = true; if (m.type === 'ready') { tell(); recall().catch(() => {}); } if (m.type === 'close') figma.closePlugin(); };
