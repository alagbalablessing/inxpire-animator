// The page may do a few extra things: receive a file that was opened with the app or sent by Figma, hear how a save went, show the
// saved file, and read or change the settings that belong to this computer.
const { contextBridge, ipcRenderer } = require('electron');
let go = null; const early = []; ipcRenderer.on('file', (e, f) => { if (go) go(f.name, f.data); else early.push(f); });
contextBridge.exposeInMainWorld('inxpireDesktop', {
  onFile: f => { go = f; for (const q of early.splice(0)) f(q.name, q.data); }, onSaved: f => ipcRenderer.on('saved', (e, s) => f(s)), onNews: f => ipcRenderer.on('news', (e, n) => f(n)), show: () => ipcRenderer.send('show'),
  prefs: () => ipcRenderer.invoke('prefs'), set: (k, v) => ipcRenderer.invoke('set', k, v), folder: () => ipcRenderer.invoke('folder'), report: () => ipcRenderer.invoke('report'), copy: t => ipcRenderer.invoke('copy', t), restart: () => ipcRenderer.send('restart'), saving: v => ipcRenderer.send('saving', v), finished: () => ipcRenderer.send('finished'), kept: () => ipcRenderer.send('kept') });
