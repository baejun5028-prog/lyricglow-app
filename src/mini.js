// 화면 옆에 떠 있는 작은 창. 평소에는 앨범 그림 하나이고, 누르면 조작 창으로 펼쳐진다
const CLOSED = 60, WIDTH = 304, GAP = 4;
const clamp = (v, a, b) => Math.max(a, Math.min(Math.max(a, b), v));
// 화면 어느 쪽 끝(side)의 어느 높이(at: 0 위 ~ 1 아래)에 놓을지로 창의 자리를 정한다
function place(area, { side, at }, open, height) {
  const width = open ? WIDTH : CLOSED, h = open ? Math.min(height, area.height - GAP * 2) : CLOSED, top = area.y + GAP + clamp(at, 0, 1) * (area.height - CLOSED - GAP * 2);
  return { x: Math.round(side === 'left' ? area.x + GAP : area.x + area.width - width - GAP), y: Math.round(clamp(top, area.y + GAP, area.y + area.height - h - GAP)), width, height: Math.round(h) };
}
// 끌어다 놓은 자리에서 가까운 쪽 끝과 높이를 고른다
function dock(area, b) {
  return { side: b.x + b.width / 2 < area.x + area.width / 2 ? 'left' : 'right', at: Math.round(clamp((b.y - area.y - GAP) / (area.height - CLOSED - GAP * 2), 0, 1) * 1000) / 1000 };
}

// o: { url, icon, preload, spot() → {side, at, display}, moved(spot), closed(), quiet() }
function createMini(o) {
  const { BrowserWindow, screen } = require('electron');
  let win = null, open = false, height = 380, drag = null, shown = true, seen = 0, last = { x: 0, y: 0 }, watch = null, ending = false;
  const alive = () => win && !win.isDestroyed();
  const area = () => (screen.getAllDisplays().find(d => d.id === o.spot().display) || screen.getPrimaryDisplay()).workArea;
  const settle = () => { if (alive() && !drag) win.setBounds(place(area(), o.spot(), open, height)); };
  const raise = () => { if (alive()) win.moveTop(); };
  const send = (ch, d) => { if (alive()) win.webContents.send(ch, d); };
  const fade = v => { if (!alive() || v === shown) return; shown = v; win.setOpacity(v ? 1 : 0); win.setIgnoreMouseEvents(!v); if (v) raise(); };
  // 전체 화면이거나 영상을 보는 중에는 마우스를 움직일 때만 나타난다
  const look = () => { const p = screen.getCursorScreenPoint(), now = Date.now(); if (Math.abs(p.x - last.x) + Math.abs(p.y - last.y) > 3) seen = now; last = p; fade(!o.quiet() || open || !!drag || now - seen < 2500); };
  function setOpen(v) { if (!alive() || open === v) return; open = v; if (v) { seen = Date.now(); fade(true); } settle(); send('mini', v); raise(); }
  function drop() {
    if (!drag) return; clearInterval(drag.timer); drag = null; if (!alive()) return;
    const b = win.getBounds(), d = screen.getDisplayMatching(b); o.moved({ ...dock(d.workArea, b), display: d.id }); settle();
  }
  function grab() {
    if (drag || !alive()) return; const p = screen.getCursorScreenPoint(), b = win.getBounds(), t0 = Date.now();
    drag = { timer: setInterval(() => { if (!alive() || Date.now() - t0 > 20000) return drop(); const c = screen.getCursorScreenPoint(); win.setBounds({ x: b.x + c.x - p.x, y: b.y + c.y - p.y, width: b.width, height: b.height }); }, 16) };
  }
  function show() {
    if (alive()) return raise();
    open = false; shown = true; seen = Date.now();
    win = new BrowserWindow({ ...place(area(), o.spot(), false, height), frame: false, transparent: true, backgroundColor: '#00000000', hasShadow: false, resizable: false, maximizable: false, minimizable: false, fullscreenable: false, show: false, title: 'LyricGlow', icon: o.icon, webPreferences: { preload: o.preload, backgroundThrottling: false } });
    win.setAlwaysOnTop(true, 'screen-saver');
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', e => e.preventDefault());
    win.once('ready-to-show', () => { if (alive()) { win.showInactive(); settle(); raise(); } });
    win.on('blur', () => { if (!drag) setOpen(false); });
    // 작업 표시줄에서 골랐을 때는 바로 펼친다. 마우스로 직접 누른 것은 화면 쪽에서 처리한다
    win.on('focus', () => { const p = screen.getCursorScreenPoint(), b = win.getBounds(); if (p.x < b.x || p.y < b.y || p.x > b.x + b.width || p.y > b.y + b.height) setOpen(true); });
    win.on('close', () => { if (!ending) o.closed(); });
    win.on('closed', () => { win = null; clearInterval(watch); if (drag) clearInterval(drag.timer); drag = null; });
    load(); clearInterval(watch); watch = setInterval(look, 200);
  }
  const load = () => { if (alive()) win.loadFile(o.url()).catch(() => {}); };
  const hide = () => { if (!alive()) return; ending = true; win.destroy(); ending = false; };
  const on = (what, v) => { if (what === 'open') setOpen(!!v); else if (what === 'grab') grab(); else if (what === 'drop') drop(); else if (what === 'height' && v > 100 && v < 1000) { height = Math.ceil(v); if (open) settle(); } };
  return { show, hide, raise, send, settle, on, load: () => { setOpen(false); load(); }, end: () => { ending = true; }, is: wc => alive() && win.webContents === wc };
}
module.exports = { place, dock, createMini, CLOSED, WIDTH, GAP };
