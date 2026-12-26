// Keeps the whole project (settings and every picture) in this browser, and packs it into one file to move elsewhere.
const Store = (() => {
  let DB = 'inxpire-animator'; const S = 'kv'; let dbP = null;
  const open = () => dbP || (dbP = new Promise((res, rej) => {
    let r; try { r = indexedDB.open(DB, 1); } catch (e) { rej(e); return; }
    r.onupgradeneeded = () => r.result.createObjectStore(S); r.onerror = () => rej(r.error || new Error('storage is off'));
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbP = null; }; res(r.result); }; setTimeout(() => rej(new Error('storage did not answer')), 6000);
  }).catch(e => { dbP = null; throw e; }));
  const run = (mode, f) => open().then(db => new Promise((res, rej) => { const tx = db.transaction(S, mode, { durability: 'relaxed' }), q = f(tx.objectStore(S)); tx.oncomplete = () => res(q && q.result); tx.onerror = tx.onabort = () => rej(tx.error || new Error('storage is full')); }));
  const get = k => run('readonly', s => s.get(k)), put = (k, v) => run('readwrite', s => s.put(v, k)), putAll = P => run('readwrite', s => { for (const k in P) s.put(P[k], k); }), keys = () => run('readonly', s => s.getAllKeys()), del = L => run('readwrite', s => { L.forEach(k => s.delete(k)); });
  // any picture to a file without losing quality
  async function toBlob(img) {
    if (img.png instanceof Blob && img.width) { const b = img.png; return b.arrayBuffer().then(d => new Blob([d], { type: 'image/png' })); } // came from a file and was not touched since
    let c = img; if (!(img instanceof HTMLCanvasElement)) { c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); }
    return new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('a picture could not be saved')), 'image/png'));
  }
  async function toCanvas(blob) { const b = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); b.close && b.close(); return c; }
  // project file: "INXPIRE1", header length, header, then the pictures one after another
  function pack(head, blobs) { const list = Object.entries(blobs), h = new TextEncoder().encode(JSON.stringify({ ...head, files: list.map(([k, b]) => [k, b.type, b.size]) })), n = new Uint8Array(4); new DataView(n.buffer).setUint32(0, h.length, true); return new Blob(['INXPIRE1', n, h, ...list.map(x => x[1])], { type: 'application/octet-stream' }); }
  async function unpack(file) {
    if (await file.slice(0, 8).text() !== 'INXPIRE1') throw new Error('that is not an InXpire project file');
    const n = new DataView(await file.slice(8, 12).arrayBuffer()).getUint32(0, true), head = JSON.parse(await file.slice(12, 12 + n).text()), blobs = {}; let o = 12 + n; for (const [k, type, size] of head.files) { blobs[k] = file.slice(o, o + size, type); o += size; } return { head, blobs };
  }
  // each project lives in a database of its own
  function use(name) { if (name === DB) return; const old = dbP; DB = name; dbP = null; if (old) old.then(db => db.close()).catch(() => {}); }
  const openAs = name => new Promise((res, rej) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore(S); r.onerror = () => rej(r.error); r.onsuccess = () => res(r.result); }), each = (db, mode, f) => new Promise((res, rej) => { const tx = db.transaction(S, mode), q = f(tx.objectStore(S)); tx.oncomplete = () => res(q && q.result); tx.onerror = tx.onabort = () => rej(tx.error); });
  async function readAll(name) { const db = await openAs(name); try { const k = await each(db, 'readonly', s => s.getAllKeys()), v = await each(db, 'readonly', s => s.getAll()); return Object.fromEntries(k.map((q, i) => [q, v[i]])); } finally { db.close(); } }
  async function copy(from, to) { const all = await readAll(from), db = await openAs(to); try { await each(db, 'readwrite', s => { for (const k in all) s.put(all[k], k); }); } finally { db.close(); } }
  function wipe(name) { if (name === DB) use('inxpire-none'); return new Promise(res => { let r; try { r = indexedDB.deleteDatabase(name); } catch (e) { res(); return; } r.onsuccess = r.onerror = r.onblocked = () => res(); }); }
  return { get, put, putAll, keys, del, toBlob, toCanvas, pack, unpack, use, copy, wipe, readAll, get name() { return DB; } };
})();

// Finished videos, kept in this browser until they are saved or cleared. Separate from the project store on purpose.
const Vault = (() => {
  const MAX = 24, ROOM = 900e6; let dbP = null, mem = [];
  const open = () => dbP || (dbP = new Promise((res, rej) => { let r; try { r = indexedDB.open('inxpire-videos', 1); } catch (e) { rej(e); return; } r.onupgradeneeded = () => r.result.createObjectStore('v', { keyPath: 'id' }); r.onerror = () => rej(r.error); r.onsuccess = () => res(r.result); setTimeout(() => rej(new Error('storage did not answer')), 6000); }).catch(e => { dbP = null; throw e; }));
  const run = (mode, f) => open().then(db => new Promise((res, rej) => { const tx = db.transaction('v', mode), q = f(tx.objectStore('v')); tx.oncomplete = () => res(q && q.result); tx.onerror = tx.onabort = () => rej(tx.error || new Error('storage is full')); }));
  async function list() { let L = []; try { L = await run('readonly', s => s.getAll()); } catch (e) { /* kept in memory instead */ } const have = new Set(L.map(v => v.id)); return [...L, ...mem.filter(v => !have.has(v.id))].sort((a, b) => b.at - a.at); }
  async function add(v) { mem.unshift(v); try { await run('readwrite', s => s.put(v)); mem = mem.filter(q => q.id !== v.id); v.kept = true; const L = await list(); let sum = 0; for (const [i, q] of L.entries()) { sum += q.blob.size; if (i >= MAX || (sum > ROOM && i)) await del(q.id); } } catch (e) { v.kept = false; } return v; }
  async function del(id) { mem = mem.filter(v => v.id !== id); try { await run('readwrite', s => s.delete(id)); } catch (e) { /* only in memory */ } }
  async function mark(id) { const v = (await list()).find(q => q.id === id); if (v) { v.saved = Date.now(); try { await run('readwrite', s => s.put(v)); } catch (e) { /* fine */ } } }
  return { list, add, del, mark };
})();
