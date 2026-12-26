// InXpire Animator for Windows and Mac: the same app as the website, with every file inside, so it needs no internet.
const { app, BrowserWindow, Menu, protocol, shell, screen, session, ipcMain, dialog, clipboard } = require('electron'), path = require('node:path'), fs = require('node:fs/promises'), fsSync = require('node:fs'), http = require('node:http');
const ROOT = path.join(__dirname, 'app'), HOME = 'app://inxpire/', OPENS = /\.(inxpire|inxfig|inxpreset|psd|psb|pdf|ai|plp|svg)$/i, mac = process.platform === 'darwin';
const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', webmanifest: 'application/manifest+json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8', bin: 'application/octet-stream', mp4: 'video/mp4', webm: 'video/webm' };
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
app.commandLine.appendSwitch('enable-unsafe-swiftshader'); // an old computer without a graphics chip still draws the 3D styles, only slower
if (process.env.INXPIRE_TEST_DIR) app.setPath('userData', process.env.INXPIRE_TEST_DIR);
// settings that belong to the computer, not to the page
const SET = () => path.join(app.getPath('userData'), 'settings.json'); let own = { gpu: true, ask: true, folder: '', last: '' }; try { own = { ...own, ...JSON.parse(fsSync.readFileSync(SET(), 'utf8')) }; } catch (e) { /* the first start */ }
const keep = () => { try { fsSync.mkdirSync(path.dirname(SET()), { recursive: true }); fsSync.writeFileSync(SET(), JSON.stringify(own)); } catch (e) { note('settings could not be saved: ' + e.message); } };
const LOG = () => path.join(app.getPath('userData'), 'problems.txt'), note = t => { try { fsSync.appendFileSync(LOG(), `${new Date().toISOString()} ${t}\n`); } catch (e) { /* nowhere to write */ } };
if (own.gpu === false) app.disableHardwareAcceleration(); else app.commandLine.appendSwitch('force_high_performance_gpu'); // a laptop with two graphics cards uses the strong one
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion'); // stays awake while Figma or Photoshop is in front of it
let win = null, ready = false, saving = false, leaving = false, quitting = false, falls = [], stops = []; const waiting = [];

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (e, argv) => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } open(argv.slice(1)); });
  app.on('open-file', (e, f) => { e.preventDefault(); open([f]); });
  app.on('before-quit', () => { quitting = true; });
  app.whenReady().then(start); app.on('window-all-closed', () => { if (!mac) app.quit(); }); app.on('activate', () => { if (!win && app.isReady()) make(); });
}
async function open(list) { // a file opened with the app
  const L = list.filter(q => typeof q === 'string' && !q.startsWith('-') && OPENS.test(q)), pre = q => /\.inxpreset$/i.test(q); // one design at a time, but any number of presets
  for (const f of [...L.filter(pre), ...L.filter(q => !pre(q)).slice(0, 1)]) { try { const p = { name: path.basename(f), data: await fs.readFile(f) }; if (win && ready) win.webContents.send('file', p); else { waiting.push(p); if (!win && app.isReady()) make(); } } catch (e) { /* the file is gone */ } }
}
function start() {
  process.on('uncaughtException', e => note(e.stack)); // a small fault never stops the app with an error box
  protocol.handle('app', async req => {
    try {
      const u = new URL(req.url); if (u.host !== 'inxpire') return new Response('', { status: 404 }); const rel = decodeURIComponent(u.pathname).replace(/^\/+/, '') || 'index.html', full = path.normalize(path.join(ROOT, rel)); if (full !== ROOT && !full.startsWith(ROOT + path.sep)) return new Response('', { status: 403 });
      const body = await fs.readFile(full); return new Response(body, { headers: { 'content-type': TYPE[path.extname(full).slice(1).toLowerCase()] || 'application/octet-stream', 'content-length': String(body.length), 'cache-control': 'no-cache' } });
    } catch (e) { return new Response('', { status: 404 }); }
  });
  const okay = new Set(['clipboard-sanitized-write', 'fullscreen', 'persistent-storage']); session.defaultSession.setPermissionRequestHandler((w, p, done) => done(okay.has(p))); session.defaultSession.setPermissionCheckHandler((w, p) => okay.has(p));
  if (mac) app.setAboutPanelOptions({ applicationName: 'InXpire Animator', applicationVersion: '', version: '', copyright: 'InspiredDZN' });
  Menu.setApplicationMenu(mac ? Menu.buildFromTemplate([{ label: 'InXpire Animator', submenu: [{ role: 'about' }, { type: 'separator' }, { label: 'Settings…', accelerator: 'Cmd+,', click: () => { if (win) win.webContents.send('news', 'prefs'); } }, { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' }] }, { label: 'Edit', submenu: [{ role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] }, { role: 'windowMenu' }]) : null);
  // saving: the computer's own Save window, then the page is told how it went
  let last = ''; session.defaultSession.on('will-download', (e, item) => { const name = path.basename(item.getFilename() || 'InXpire video.mp4'); if (process.env.INXPIRE_TEST_DIR) item.setSavePath(path.join(process.env.INXPIRE_TEST_DIR, name)); else if (own.ask === false && own.folder && fsSync.existsSync(own.folder)) { let to = path.join(own.folder, name); const e = path.extname(name), b = path.basename(name, e); for (let i = 2; fsSync.existsSync(to) && i < 999; i++) to = path.join(own.folder, `${b} ${i}${e}`); item.setSavePath(to); } else item.setSaveDialogOptions({ title: 'Save', defaultPath: path.join(own.last && fsSync.existsSync(own.last) ? own.last : app.getPath('downloads'), name) }); item.once('done', (q, state) => { if (state === 'completed') { last = item.getSavePath(); if (own.last !== path.dirname(last)) { own.last = path.dirname(last); keep(); } } if (win) win.webContents.send('saved', { ok: state === 'completed', stopped: state === 'cancelled', name: state === 'completed' ? path.basename(last) : name, folder: last ? path.basename(path.dirname(last)) : '' }); }); });
  ipcMain.on('show', () => { if (last) shell.showItemInFolder(last); });
  // the Settings window
  ipcMain.handle('prefs', () => ({ gpu: own.gpu !== false, ask: own.ask !== false, folder: own.folder })); ipcMain.handle('set', (e, k, v) => { if (['gpu', 'ask'].includes(k) && typeof v === 'boolean') { own[k] = v; keep(); } }); ipcMain.handle('copy', (e, t) => clipboard.writeText(String(t).slice(0, 60000)));
  ipcMain.handle('folder', async () => { const r = await dialog.showOpenDialog(win, { title: 'Save my videos in', defaultPath: own.folder || app.getPath('videos'), properties: ['openDirectory', 'createDirectory'] }); if (r.canceled || !r.filePaths[0]) return ''; own.folder = r.filePaths[0]; own.ask = false; keep(); return own.folder; });
  ipcMain.handle('report', async () => { let g = '', p = ''; try { const i = await app.getGPUInfo('basic'); g = (i.gpuDevice || []).map(d => `${d.active ? '* ' : ''}${d.vendorId}:${d.deviceId} ${d.driverVersion || ''}`).join(' | '); } catch (e) { g = 'unknown'; } try { p = fsSync.readFileSync(LOG(), 'utf8').split('\n').slice(-25).join('\n').replaceAll(app.getPath('home'), '~'); } catch (e) { /* no problems so far */ } return `App on ${process.platform} ${process.arch} ${process.getSystemVersion()}\nGPU ${own.gpu === false ? 'off' : 'on'}: ${g}\n${JSON.stringify(app.getGPUFeatureStatus())}\nRAM ${Math.round(process.getSystemMemoryInfo().total / 1e6)} GB\n${p}`; });
  ipcMain.on('restart', () => { leaving = true; app.relaunch(); app.exit(0); }); ipcMain.on('saving', (e, v) => { saving = !!v; }); ipcMain.on('finished', () => { saving = false; leaving = true; if (quitting) app.quit(); else if (win) win.close(); });
  // the graphics card stopped: the page brings its pictures back. If it keeps happening, the next start goes without it
  app.on('child-process-gone', (e, d) => { if (d.type !== 'GPU' || d.reason === 'clean-exit') return; note(`graphics process ended: ${d.reason} ${d.exitCode}`); const now = Date.now(); stops = stops.filter(t => now - t < 6e5).concat(now); if (stops.length === 3 && own.gpu !== false) { own.gpu = false; keep(); if (win) win.webContents.send('news', 'nogpu'); } setTimeout(() => { if (win && ready) win.webContents.send('news', 'card'); }, 1500); });
  ipcMain.on('kept', letGo); held(); fromFigma(); make(); open(process.argv.slice(1));
}
const hand = p => { if (win && ready) { win.webContents.send('file', p); if (win.isMinimized()) win.restore(); win.show(); win.focus(); if (!mac) win.flashFrame(!win.isFocused()); } else { waiting.push(p); if (!win && app.isReady()) make(); } };
/* ---- Figma: the plugin on this same computer hands designs over here, and the InXpire website hands projects over. Only this computer can reach it, and nobody else may ask ---- */
const SITES = ['https://inxpireanimator.vercel.app', ...(process.env.INXPIRE_TEST_DIR && process.env.INXPIRE_TEST_SITE ? [process.env.INXPIRE_TEST_SITE] : [])];
// what came in stays on the disk until the page has saved it: closing the app early, or a crash, loses nothing
const BOX = () => path.join(app.getPath('userData'), 'arrived.bin'), BOXN = () => path.join(app.getPath('userData'), 'arrived.json');
const hold = p => { try { fsSync.writeFileSync(BOX(), p.data); fsSync.writeFileSync(BOXN(), JSON.stringify({ name: p.name, tries: 0 })); } catch (e) { note('it could not be held: ' + e.message); } };
const letGo = () => { for (const f of [BOX(), BOXN()]) try { fsSync.unlinkSync(f); } catch (e) { /* nothing held */ } };
function held() { try { const h = JSON.parse(fsSync.readFileSync(BOXN(), 'utf8')); if (h.tries >= 2) return letGo(); fsSync.writeFileSync(BOXN(), JSON.stringify({ ...h, tries: h.tries + 1 })); waiting.push({ name: path.basename(String(h.name)), data: fsSync.readFileSync(BOX()) }); } catch (e) { /* nothing held */ } }
const PORT = 47653, tidy = n => (String(n || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').trim() || 'Figma design').slice(0, 80);
function fromFigma() {
  const ears = (q, a) => {
    const from = q.headers.origin, site = SITES.includes(from), okay = site || from === undefined || from === 'null' || /^https:\/\/([a-z0-9-]+\.)*figma\.com$/.test(from), host = /^(localhost|127\.0\.0\.1|\[::1\]):47653$/.test(q.headers.host || ''); if (!okay || !host) { a.writeHead(403); return a.end(); }
    const H = { 'access-control-allow-origin': from || 'null', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET, POST', 'access-control-allow-private-network': 'true', 'cache-control': 'no-store', 'content-type': 'application/json' }, u = new URL(q.url, 'http://localhost'), end = (c, o) => { a.writeHead(c, H); a.end(JSON.stringify(o)); };
    if (q.method === 'OPTIONS') { a.writeHead(204, H); return a.end(); } if (q.method === 'GET' && u.pathname === '/hello') return end(200, { app: 'inxpire', ready: !!(win && ready) });
    const kind = u.pathname === '/design' && !site ? ['INXFIG01', '.inxfig'] : u.pathname === '/project' && site ? ['INXPIRE1', '.inxpire'] : null; if (q.method !== 'POST' || !kind) return end(404, {}); const P = []; let size = 0;
    q.on('data', b => { size += b.length; if (size > 6e8) { q.destroy(); return; } P.push(b); }); q.on('end', () => { const data = Buffer.concat(P); if (data.subarray(0, 8).toString('latin1') !== kind[0]) return end(400, {}); const p = { name: tidy(u.searchParams.get('name')) + kind[1], data }; hold(p); hand(p); end(200, { ok: true }); });
  };
  for (const h of ['127.0.0.1', '::1']) { const s = http.createServer(ears); s.on('error', () => { /* another program holds the door: the plugin keeps asking */ }); s.listen(PORT, h); }
}
const PLACE = () => path.join(app.getPath('userData'), 'window.json');
function make() {
  let b = {}; try { b = JSON.parse(fsSync.readFileSync(PLACE(), 'utf8')); const d = screen.getDisplayMatching(b).workArea; if (b.x < d.x - 40 || b.y < d.y - 40 || b.x > d.x + d.width - 200 || b.y > d.y + d.height - 120) { delete b.x; delete b.y; } } catch (e) { b = {}; }
  const a = screen.getPrimaryDisplay().workAreaSize; win = new BrowserWindow({ x: b.x, y: b.y, width: b.width || Math.min(1480, a.width - 40), height: b.height || Math.min(940, a.height - 40), minWidth: 420, minHeight: 560, backgroundColor: '#0b0c0a', show: false, title: 'InXpire Animator', icon: mac ? undefined : path.join(__dirname, 'icon.png'), autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, backgroundThrottling: false } });
  if (b.max) win.maximize(); win.once('ready-to-show', () => win.show()); ready = false;
  win.webContents.on('did-finish-load', () => { ready = true; for (const p of waiting.splice(0)) win.webContents.send('file', p); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//i.test(url)) shell.openExternal(url); return { action: 'deny' }; }); win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(HOME)) { e.preventDefault(); if (/^https:\/\//i.test(url)) shell.openExternal(url); } });
  win.webContents.on('render-process-gone', (e, d) => { if (d.reason === 'clean-exit' || !win) return; note(`the page ended: ${d.reason} ${d.exitCode}`); const now = Date.now(); falls = falls.filter(t => now - t < 3e5).concat(now); ready = false; saving = false; win.loadURL(HOME + 'index.html' + (falls.length < 3 ? '#go' : '')); }); // opens the same project again, unless that is what makes it fall
  win.on('close', e => { if (!leaving && ready) { e.preventDefault(); win.webContents.send('news', 'finish'); const go = () => { leaving = true; if (quitting) app.quit(); else if (win) win.close(); }, look = n => { if (!win || leaving) return; if (n >= (saving ? 90 : 4)) go(); else setTimeout(() => look(n + 1), 1000); }; if (!win.asked) { win.asked = true; look(0); } return; } // the last changes are written down first
    try { fsSync.writeFileSync(PLACE(), JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized() })); } catch (e) { /* only the window's place */ } }); win.on('closed', () => { win = null; ready = false; leaving = false; });
  win.loadURL(HOME + 'index.html');
}
