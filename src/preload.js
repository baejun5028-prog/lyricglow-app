const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('glow', {
  on: (ch, fn) => ['track', 'lyrics', 'clock', 'settings', 'toast', 'state', 'video', 'cover', 'mini'].includes(ch) && ipcRenderer.on(ch, (_e, d) => fn(d)),
  ready: () => ipcRenderer.send('ready'),
  media: c => ipcRenderer.send('media', c),
  action: a => ipcRenderer.send('action', a),
  update: () => ipcRenderer.invoke('update'),
  updateNow: () => ipcRenderer.send('update'),
  link: t => ipcRenderer.send('link', t),
  set: (k, v) => ipcRenderer.send('set', k, v),
  info: () => ipcRenderer.invoke('info'),
  mini: (what, v) => ipcRenderer.send('mini', what, v),
  miniNow: () => ipcRenderer.invoke('mini-now'),
  exitScreen: () => ipcRenderer.send('exit-screen'),
});
