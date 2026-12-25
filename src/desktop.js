// 창을 바탕화면 아이콘 뒤에 놓는다 (윈도우 전용)
let api;
function load() {
  if (api) return api; const k = require('koffi'), u = k.load('user32.dll');
  return api = {
    find: u.func('intptr_t __stdcall FindWindowExW(intptr_t p, intptr_t after, str16 cls, str16 name)'),
    ask: u.func('intptr_t __stdcall SendMessageTimeoutW(intptr_t h, uint32_t m, uintptr_t w, intptr_t l, uint32_t f, uint32_t t, _Out_ uintptr_t *r)'),
    parent: u.func('intptr_t __stdcall SetParent(intptr_t c, intptr_t p)'),
    pos: u.func('bool __stdcall SetWindowPos(intptr_t h, intptr_t after, int x, int y, int w, int hh, uint32_t f)'),
    metric: u.func('int __stdcall GetSystemMetrics(int i)'),
  };
}
const handle = win => Number(win.getNativeWindowHandle().readBigInt64LE());
function attach(win, rect) { // rect: 실제 픽셀 기준 화면 위치
  const a = load(), h = handle(win), prog = a.find(0, 0, 'Progman', null); if (!prog) throw new Error('바탕화면을 찾지 못함');
  a.ask(prog, 0x052C, 0xD, 1, 0, 1000, [0]); // 배경 전용 창을 만들어 달라고 한다
  const x = rect.x - a.metric(76), y = rect.y - a.metric(77), icons = a.find(prog, 0, 'SHELLDLL_DefView', null);
  if (icons && a.find(prog, 0, 'WorkerW', null)) { // 윈도우 11 24H2부터
    if (!a.parent(h, prog)) throw new Error('붙이기 실패'); a.pos(h, icons, x, y, rect.width, rect.height, 0x50); return;
  }
  let top = 0, host = 0;
  while ((top = a.find(0, top, 'WorkerW', null))) if (a.find(top, 0, 'SHELLDLL_DefView', null)) { host = a.find(0, top, 'WorkerW', null); break; }
  if (!host) throw new Error('배경 창을 찾지 못함');
  if (!a.parent(h, host)) throw new Error('붙이기 실패'); a.pos(h, 0, x, y, rect.width, rect.height, 0x54);
}
function detach(win) { load().parent(handle(win), 0); }
let keys;
function press(code, times = 1) { // 키보드의 재생, 소리 키를 누른 것과 같다
  if (!keys) keys = require('koffi').load('user32.dll').func('void __stdcall keybd_event(uint8_t vk, uint8_t scan, uint32_t flags, uintptr_t extra)');
  for (let i = 0; i < times; i++) { keys(code, 0, 1, 0); keys(code, 0, 3, 0); }
}
module.exports = { attach, detach, press };
