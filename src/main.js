const { app, BrowserWindow, Tray, Menu, globalShortcut, ipcMain, screen, session, desktopCapturer, dialog, powerSaveBlocker, nativeImage } = require('electron');
const { Worker } = require('worker_threads');
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const { findLyrics } = require('./lyrics');
const { PlaybackClock } = require('./clock');
const demo = require('./demo');
const looks = require('./looks');
const { OwnLyrics } = require('./own');
const { flat, personOf } = require('./videos');
const { isMusic } = require('./source');
const { photosFor } = require('./photos');
const desktop = require('./desktop');
const { createMini } = require('./mini');

if (!app.requestSingleInstanceLock()) app.quit();
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion,HardwareMediaKeyHandling,MediaSessionService'); // 재생 키를 이 창의 영상이 가로채지 않게 한다

const LG = global.LG || { ui: () => path.join(__dirname, 'ui'), onReload() {}, ready: () => false, broke() {}, set() {}, check() {}, info: () => ({ status: 'dev', version: '' }) }; // 자동 업데이트 (shell/boot.js)
const DEFAULTS = { update: true, tour: 0, source: 'music', lead: 0, mode: 'screen', plain: 2, fancy: true, words: true, icons: false, glow: true, size: 1, bg: 'auto', art: 'auto', two: true, motion: 'music', thick: 1, spread: 1, custom: false, c1: '#ff4d8d', c2: '#5b6cff', awake: true, display: 0, lang: 'en', y: 0, yo: 0, point: false, clock: true, card: 'on', hook: true, beat: true, reel: true, side: true, lite: 'auto', online: false, mini: true, miniSide: 'right', miniAt: 0.42, miniDisplay: 0, video: 'own', wide: 'full', videos: {}, offsets: {}, scenes: {}, songs: {} };
const file = () => path.join(app.getPath('userData'), 'settings.json');
let settings = { ...DEFAULTS }, win, panel, tour, tray, blocker = null, visible = true, demoTimer = null;
let track = null, lyrics = null, clockState = null, status = '음악을 기다리는 중', token = 0;
const clock = new PlaybackClock(), cache = new Map();

const log = m => { try { fs.appendFileSync(path.join(app.getPath('userData'), 'log.txt'), `${new Date().toISOString()} ${m}\n`); } catch {} };
const save = () => { try { fs.writeFileSync(file(), JSON.stringify(settings)); } catch (e) { log('설정 저장 실패 ' + e.message); } };
let mini = null; // 화면 옆의 작은 창
const send = (ch, d) => { if (win && !win.isDestroyed()) win.webContents.send(ch, d); if (mini && (ch === 'track' || ch === 'clock' || ch === 'settings')) mini.send(ch, d); if ((ch === 'track' || ch === 'settings') && tour && !tour.isDestroyed()) tour.webContents.send(ch, d); };
const sides = () => [panel, tour].filter(w => w && !w.isDestroyed()); // 화면에 딸려 그 위에 떠 있는 창들
const offsetKey = () => track ? `${track.title}|${track.artist}` : '';
const offset = () => settings.offsets[offsetKey()] || 0;
let ownLyrics = null;
const eff = () => looks.effective(settings, offsetKey());
const publicSettings = () => ({ ...eff(), offsets: undefined, scenes: undefined, songs: undefined, videos: undefined, shown: visible, nudged: offset(), videoSet: !!settings.videos[offsetKey()], pinned: !!settings.songs[offsetKey()], own: !!ownLyrics && ownLyrics.has(offsetKey()), song: track && !track.demo ? track.title : '', offset: offset() + (settings.lead || 0), scene: settings.scenes[offsetKey()] || '' });
const pushSettings = () => { const s = publicSettings(); send('settings', s); if (panel && !panel.isDestroyed()) panel.webContents.send('settings', s); };

let behind = false;
// 음악 프로그램이 아닌 곳(유튜브 영상, 영화)에서 소리가 나면 화면에서 물러나 있는다
let away = false;
function setAway(v) {
  if (v === away) return; away = v;
  if (v) sides().forEach(w => w.setParentWindow(null)); // 함께 숨지 않게 먼저 떼어 놓는다
  if (visible) v ? win.hide() : win.showInactive(); applyMode();
}
const held = { key: '', size: null, thumb: '', ok: false, since: 0 };
function allowed(m) {
  if (held.key !== m.key) Object.assign(held, { key: m.key, size: null, thumb: '', ok: false, since: Date.now() });
  if (m.thumb !== undefined) { held.thumb = m.thumb; try { held.size = m.thumb ? nativeImage.createFromBuffer(Buffer.from(m.thumb, 'base64')).getSize() : null; } catch { held.size = null; } }
  if (!held.ok && isMusic(m, held.size)) held.ok = true;
  return settings.source === 'all' || held.ok;
}
function applyMode() {
  const full = settings.mode === 'screen', wall = settings.mode === 'wallpaper';
  if (behind) { try { desktop.detach(win); } catch (e) { log('배경 해제 ' + e.message); } behind = false; }
  win.setBounds((screen.getAllDisplays().find(d => d.id === settings.display) || screen.getPrimaryDisplay()).bounds);
  win.setIgnoreMouseEvents(!full);
  sides().forEach(w => w.setParentWindow(wall || away ? null : win));
  if (wall) { // 바탕화면 아이콘 뒤에 놓는다. 안 되면 원래 전체 화면으로 돌아간다
    win.setAlwaysOnTop(false);
    try { const d = screen.getDisplayMatching(win.getBounds()); desktop.attach(win, screen.dipToScreenRect ? screen.dipToScreenRect(null, d.bounds) : d.bounds); behind = true; }
    catch (e) { log('배경 ' + e.message); settings.mode = 'screen'; save(); say("Couldn't use the desktop background", '이 PC에서는 배경으로 놓지 못했어요'); return applyMode(); }
  } else win.setAlwaysOnTop(true, 'screen-saver');
  globalShortcut.unregister('Escape');
  if (full && visible && !away) globalShortcut.register('Escape', () => setMode('overlay'));
  if (blocker !== null) { powerSaveBlocker.stop(blocker); blocker = null; }
  if (full && visible && !away && settings.awake) blocker = powerSaveBlocker.start('prevent-display-sleep');
  if (mini) mini.raise();
  pushSettings(); buildMenu();
}
function setMode(m) { settings.mode = m; save(); if (!visible) toggleVisible(); else applyMode(); }
function toggleVisible() { visible = !visible; visible && !away ? win.showInactive() : win.hide(); applyMode(); }
let videoWas = 'own';
function toggleVideo() { const off = settings.video === 'off'; if (!off) videoWas = settings.video; set('video', off ? videoWas : 'off'); say(off ? 'Video on' : 'Video off', off ? '영상 켬' : '영상 끔'); }
function toggleWords() { set('words', !settings.words); say(settings.words ? 'Lyrics on' : 'Lyrics off', settings.words ? '가사 켬' : '가사 끔'); }
function toggleMini() { set('mini', !settings.mini); }
function nudge(d) {
  if (!track || track.demo) return;
  settings.offsets[offsetKey()] = Math.round((offset() + d) * 100) / 100;
  save(); pushSettings(); buildMenu();
  const o = offset(); { const n = (o > 0 ? '+' : '') + o.toFixed(2); say(`Lyrics ${n}s`, `가사 타이밍 ${n}초`); };
}
const say = (en, ko) => send('toast', settings.lang === 'ko' ? ko : en);
const cap = x => x[0].toUpperCase() + x.slice(1);
const SCENES = [['', '자동 (이 곡만의 연출)'], ['dir2', '이 곡만의 연출: 물건 자막'], ['dir3', '이 곡만의 연출: 글자 디자인'], ['dir4', '이 곡만의 연출: 장면'], ['pop', '팝: 튀어 오르기'], ['flow', '플로우: 번지며 흐르기'], ['stars', '별자리: 앨범 사진 위에 이어지기'], ['chat', '메신저: 말풍선 대화'], ['punch', '펀치: 한 단어씩 크게'], ['scatter', '스캐터: 자유롭게 흩어지기'], ['whisper', '위스퍼: 고요하게'], ['tunnel', '터널: 멀리서 다가오기'], ['roller', '롤러: 원통처럼 구르기']];
function setScene(id) {
  if (!track) return;
  if (id) { settings.scenes[offsetKey()] = id; settings.fancy = true; } else delete settings.scenes[offsetKey()];
  save(); pushSettings(); buildMenu(); say('Style: ' + cap(id || 'auto'), '이 곡 연출: ' + SCENES.find(x => x[0] === id)[1]);
}
function lift(d) { // 지금 보이는 방식의 가사 높이를 옮긴다
  const k = settings.mode === 'screen' ? 'y' : 'yo', v = Math.max(-14, Math.min(k === 'y' ? 24 : 50, settings[k] + d));
  set(k, v); const n = (v > 0 ? '+' : '') + v; say(`Lyrics position ${n}`, `가사 높이 ${n}`);
}
function nextScene() { const i = SCENES.findIndex(x => x[0] === (settings.scenes[offsetKey()] || '')); setScene(SCENES[(i + 1) % SCENES.length][0]); }
function pin(on, now) { // 지금 보이는 모습을 이 곡에 고정하거나 푼다
  if (!track || track.demo) { pushSettings(); return; }
  on ? looks.pin(settings, offsetKey(), now) : looks.unpin(settings, offsetKey());
  save(); pushSettings(); buildMenu(); say(on ? 'Look saved for this song' : 'Back to auto look', on ? '이 곡의 모습을 고정했어요' : '고정을 풀었어요');
}
const togglePin = on => win.webContents.executeJavaScript('lookNow()').then(n => pin(on, n)).catch(e => log('고정 ' + e.message));
function set(k, v) { looks.put(settings, offsetKey(), k, v); save(); if (k === 'video') { clips.clear(); loadVideo(track); } if (k === 'update') LG.set(v); if (k === 'mini' && mini) v ? mini.show() : mini.hide(); if (k === 'online' && track && !track.demo) loadLyrics(track); if (k === 'display' || k === 'awake' || k === 'mode') applyMode(); else { pushSettings(); buildMenu(); } }
const ARTS = [['auto', '모션 아트워크'], ['drift', '원본'], ['dots', '도트'], ['code', '코드'], ['glitch', '글리치'], ['mirror', '만화경'], ['wave', '물결'], ['aura', '오로라']];
function nextArt() { const i = ARTS.findIndex(x => x[0] === eff().art), n = ARTS[(i + 1) % ARTS.length]; set('art', n[0]); say('Cover: ' + ({ drift: 'Original', wave: 'Wave', mirror: 'Kaleidoscope', aura: 'Aurora' }[n[0]] || cap(n[0])), '앨범 스타일: ' + n[1]); }
// 재생 버튼: 키보드의 미디어 키를 대신 눌러 준다
function mediaKey(cmd) {
  const code = { prev: 177, play: 179, next: 176, quieter: 174, louder: 175 }[cmd], times = code < 176 ? 3 : 1; // 소리는 한 번에 6%씩
  if (!code || process.platform !== 'win32' || demoTimer) return;
  try { return desktop.press(code, times); } catch (e) { log('키 ' + e.message); } // 안 되면 느리지만 확실한 방법으로
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `(New-Object -ComObject WScript.Shell).SendKeys([string][char]${code} * ${times})`], { windowsHide: true, timeout: 8000 }, e => e && log('미디어 키 ' + e.message));
}
function openPanel() {
  if (panel && !panel.isDestroyed()) { panel.show(); panel.focus(); return; }
  const wall = settings.mode === 'wallpaper';
  // 전체 화면 창에 딸린 창으로 만들어 항상 그 위에 보이게 한다
  const area = screen.getDisplayMatching(win.getBounds()).workArea, height = Math.min(900, area.height - 60);
  panel = new BrowserWindow({ parent: wall || away ? undefined : win, width: 400, height, x: area.x + area.width - 430, y: area.y + Math.round((area.height - height) / 2), resizable: false, maximizable: false, minimizable: false, show: false, title: 'LyricGlow 설정',
    icon: path.join(__dirname, 'ui', 'tray.png'), backgroundColor: '#141315', autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.js') } });
  panel.setAlwaysOnTop(true, 'screen-saver');
  panel.loadFile(path.join(LG.ui(), 'settings.html'));
  panel.once('ready-to-show', () => panel.show());
}
// 처음 켰을 때 한 번 나오는 안내. 닫으면 다시 나오지 않는다
function openTour() {
  if (tour && !tour.isDestroyed()) { tour.show(); tour.focus(); return; }
  const area = screen.getDisplayMatching(win.getBounds()).workArea, width = 580, height = Math.min(620, area.height);
  tour = new BrowserWindow({ parent: settings.mode === 'wallpaper' || away || !visible ? undefined : win, width, height, x: area.x + Math.round((area.width - width) / 2), y: area.y + Math.max(0, Math.round((area.height - height) / 2)), frame: false, resizable: false, maximizable: false, minimizable: false, show: false, title: 'LyricGlow 안내',
    icon: path.join(__dirname, 'ui', 'tray.png'), backgroundColor: '#141315', webPreferences: { preload: path.join(__dirname, 'preload.js') } });
  tour.setAlwaysOnTop(true, 'screen-saver'); tour.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); tour.webContents.on('will-navigate', e => e.preventDefault());
  tour.loadFile(path.join(LG.ui(), 'tour.html')); tour.once('ready-to-show', () => { tour.show(); tour.focus(); });
  tour.on('closed', () => { settings.tour = 1; save(); });
}
const isValid = (k, v) => k in DEFAULTS && !/^mini./.test(k) && k !== 'offsets' && k !== 'scenes' && k !== 'songs' && k !== 'videos' && typeof v === typeof DEFAULTS[k];

function buildMenu() {
  if (!tray) return;
  const now = eff(), check = (label, k) => ({ label, type: 'checkbox', checked: now[k], click: () => set(k, !now[k]) });
  const size = (label, v) => ({ label, type: 'radio', checked: now.size === v, click: () => set('size', v) });
  tray.setToolTip('LyricGlow');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: track ? `${track.title} · ${track.artist}`.slice(0, 60) : '재생 중인 음악 없음', enabled: false },
    { label: status, enabled: false }, { type: 'separator' },
    { label: '화면 켜기\tCtrl+Alt+H', type: 'checkbox', checked: visible, click: toggleVisible },
    { label: '영상 켜기\tCtrl+Alt+V', type: 'checkbox', checked: settings.video !== 'off', click: toggleVideo },
    { label: '가사 켜기\tCtrl+Alt+K', type: 'checkbox', checked: settings.words, click: toggleWords },
    { label: '작은 창 띄우기\tCtrl+Alt+M', type: 'checkbox', checked: settings.mini, click: toggleMini }, { type: 'separator' },
    { label: '전체 화면', type: 'radio', checked: settings.mode === 'screen', click: () => setMode('screen') },
    { label: '바탕화면 위에 겹치기', type: 'radio', checked: settings.mode === 'overlay', click: () => setMode('overlay') },
    { label: '바탕화면 배경으로', type: 'radio', checked: settings.mode === 'wallpaper', click: () => setMode('wallpaper') },
    { type: 'separator' },
    { label: `가사 타이밍 (${offset().toFixed(2)}초)`, submenu: [
      { label: '가사 빠르게\tCtrl+Alt+→', click: () => nudge(0.1) }, { label: '가사 느리게\tCtrl+Alt+←', click: () => nudge(-0.1) },
      { label: '초기화', click: () => nudge(-offset()) }] },
    { label: '이 곡 연출\tCtrl+Alt+S', submenu: SCENES.map(([id, label]) => ({ label, type: 'radio', checked: (settings.scenes[offsetKey()] || '') === id, click: () => setScene(id) })) },
    { label: '이 곡의 모습 고정', type: 'checkbox', checked: !!settings.songs[offsetKey()], enabled: !!track && !track.demo, click: i => togglePin(i.checked) },
    { label: '글자 크기', submenu: [size('작게', 0.75), size('보통', 1), size('크게', 1.3)] },
    { label: '가사 높이', submenu: [{ label: '위로\tCtrl+Alt+PageUp', click: () => lift(4) }, { label: '아래로\tCtrl+Alt+PageDown', click: () => lift(-4) }, { label: '초기화', click: () => lift(-settings[settings.mode === 'screen' ? 'y' : 'yo']) }] },
    check('릴스 그대로', 'reel'), check('가사 효과', 'fancy'), check('단어 강조', 'point'), check('후렴에서 터지기', 'hook'), check('비트에 맞춰 튀기', 'beat'), check('단어 아이콘', 'icons'), check('시계', 'clock'),
    { label: '가운데 앨범 카드', submenu: [['on', '노래 시작과 간주에'], ['always', '가사가 나올 때도 위에 작게'], ['off', '끄기']].map(([v, label]) => ({ label, type: 'radio', checked: now.card === v, click: () => set('card', v) })) }, check('테두리 조명', 'glow'),
    { label: '가벼운 모드', submenu: [['auto', '느려지면 자동으로'], ['on', '항상'], ['off', '끄기']].map(([v, label]) => ({ label, type: 'radio', checked: settings.lite === v, click: () => set('lite', v) })) }, check('재생 버튼을 왼쪽에 세로로', 'side'),
    { label: '앨범 스타일', submenu: ARTS.map(([id, label]) => ({ label, type: 'radio', checked: now.art === id, click: () => set('art', id) })) },
    { label: '설정 열기', click: openPanel }, { label: '사용법 다시 보기', click: openTour },
    process.windowsStore ? { label: '윈도우 시작할 때 실행 (윈도우 설정에서 켜기)', click: () => require('electron').shell.openExternal('ms-settings:startupapps') } :
    { label: '윈도우 시작할 때 실행', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: i => app.setLoginItemSettings({ openAtLogin: i.checked }) },
    { type: 'separator' }, { label: '데모 보기', click: startDemo }, { label: '종료', click: () => app.quit() },
  ]));
}

// 화면에도 지금 가사 상태를 알린다: find, none, offline, off, ok
const tell = s => send('state', s);
async function chooseLyrics() { // 이 곡에 내 가사 파일을 넣거나, 넣은 것을 지운다
  const t = track, key = offsetKey(); if (!t || t.demo) return;
  if (ownLyrics.has(key)) { ownLyrics.drop(key); say('Lyrics file removed', '넣은 가사를 지웠어요'); }
  else {
    const o = { title: '가사 파일 고르기', properties: ['openFile'], filters: [{ name: '가사 파일', extensions: ['lrc', 'txt'] }] };
    const r = await dialog.showOpenDialog(panel && !panel.isDestroyed() ? panel : win, o); if (r.canceled || !r.filePaths[0]) return;
    let ok = false; try { ok = ownLyrics.add(key, r.filePaths[0]); } catch (e) { log('가사 파일 ' + e.message); }
    if (!ok) { say('This file has no timed lyrics', '시간 표시가 있는 가사 파일이 아니에요'); return; }
    say('Lyrics added', '가사를 넣었어요');
  }
  pushSettings(); if (track === t) loadLyrics(t);
}
async function loadLyrics(t) {
  const mine = ++token; lyrics = null; status = '가사를 찾는 중'; buildMenu(); tell('find');
  try {
    const own = ownLyrics.read(offsetKey());
    if (own) { lyrics = own; status = '내가 넣은 가사'; send('lyrics', own.lines); tell('ok'); buildMenu(); return; }
    if (!settings.online) { status = '인터넷 가사 찾기 꺼짐'; send('lyrics', null); tell('off'); buildMenu(); return; }
    if (!cache.has(t.key)) { cache.set(t.key, await findLyrics(t)); if (cache.size > 100) cache.delete(cache.keys().next().value); }
    if (mine !== token) return;
    lyrics = cache.get(t.key);
    tell(lyrics ? 'ok' : 'none'); status = !lyrics ? '이 곡의 싱크 가사를 찾지 못함' : lyrics.wordSync ? '단어 단위 싱크 가사' : '줄 단위 싱크 가사';
  } catch (e) {
    if (mine !== token) return;
    tell('offline'); status = '가사 서버에 연결하지 못함'; log('가사 ' + e.message);
    setTimeout(() => { if (mine === token) loadLyrics(t); }, 15000);
  }
  send('lyrics', lyrics ? lyrics.lines : null); buildMenu();
}

// ── 영상 ──
const clips = new Map(); let lastVideo = null, videoToken = 0;
const showVideo = v => { lastVideo = v; send('video', v); };
const EXT = /\.(mp4|webm|m4v|mov)$/i, fileUrl = p => ({ type: 'file', url: require('url').pathToFileURL(p).href });
const clipDir = () => path.join(app.getPath('videos'), 'LyricGlow');
function clipFor(t) { // 동영상\LyricGlow 폴더에 곡 제목으로 넣어 둔 영상
  const key = flat(t.title.replace(/\s*[([].*$/, '')); if (key.length < 2) return null;
  try { const hit = fs.readdirSync(clipDir()).filter(n => EXT.test(n)).find(n => { const f = flat(n.replace(EXT, '')); return f === key || f.includes(key) && f.includes(flat(t.artist).slice(0, 12)) && flat(t.artist); }); return hit ? path.join(clipDir(), hit) : null; } catch { return null; }
}
async function loadVideo(t) {
  const mine = ++videoToken; showVideo(null); if (!t || t.demo || settings.video === 'off') return;
  const own = settings.videos[offsetKey()];
  if (own && own.file && fs.existsSync(own.file)) return showVideo(fileUrl(own.file));
  const f = clipFor(t); if (f) return showVideo(fileUrl(f));
  const shots = photosFor(t, clipDir()); if (shots.length) return showVideo({ type: 'photos', urls: shots.map(p => fileUrl(p).url), name: (personOf(t) || {}).name });
}
async function chooseVideo() {
  const t = track, key = offsetKey(); if (!t || t.demo) return;
  if (settings.videos[key]) delete settings.videos[key];
  else {
    const r = await dialog.showOpenDialog(panel && !panel.isDestroyed() ? panel : win, { title: '영상 고르기', properties: ['openFile'], filters: [{ name: '영상', extensions: ['mp4', 'webm', 'm4v', 'mov'] }] });
    if (r.canceled || !r.filePaths[0] || !EXT.test(r.filePaths[0])) return; settings.videos[key] = { file: r.filePaths[0] };
  }
  save(); pushSettings(); if (track === t) loadVideo(t);
}
function openClips() { fs.mkdirSync(clipDir(), { recursive: true }); require('electron').shell.openPath(clipDir()); }

function onMedia(m) {
  if (demoTimer) return;
  if (m.error) { log('미디어 ' + m.error); status = '윈도우 재생 정보를 읽지 못함'; buildMenu(); return; }
  const other = !m.none && !allowed(m);
  if (other && Date.now() - held.since < 1200) return; // 앨범 이름과 표지는 조금 늦게 오기도 한다
  setAway(other);
  if (m.none || other) {
    const s = other ? '음악 프로그램이 아니라 쉬는 중' : '음악을 기다리는 중'; if (!track && status !== s) { status = s; buildMenu(); }
    if (track) { token++; track = lyrics = clockState = null; status = s; send('track', null); send('lyrics', null); loadVideo(null); pushSettings(); buildMenu(); }
    return;
  }
  const now = Date.now();
  clockState = clock.update(m, now);
  if (!track || track.key !== m.key) {
    track = { key: m.key, title: m.title, artist: m.artist, album: m.album || '', duration: m.duration, thumb: m.thumb || held.thumb };
    pushSettings(); send('track', track); send('lyrics', null);
    // 곡 길이가 조금 늦게 들어오는 플레이어가 있어 잠깐 기다린다
    const t = track; token++; loadVideo(t);
    setTimeout(() => { if (track === t) loadLyrics(t); }, 500);
  } else {
    if (m.duration > 0) track.duration = m.duration;
    if (m.thumb !== undefined && m.thumb !== track.thumb) { track.thumb = m.thumb; send('track', track); }
  }
  send('clock', clockState);
}

function startDemo() {
  setAway(false);
  if (demoTimer) clearInterval(demoTimer);
  token++;
  track = { key: 'demo', title: demo.title, artist: demo.artist, duration: demo.duration, thumb: '', demo: true };
  tell('ok'); loadVideo(null); lyrics = { lines: demo.lines }; status = '데모 재생 중';
  pushSettings(); send('track', track); send('lyrics', demo.lines); buildMenu();
  const t0 = Date.now();
  const tick = () => {
    const position = (Date.now() - t0) / 1000;
    if (position > demo.duration) { clearInterval(demoTimer); demoTimer = null; onMedia({ none: true }); return; }
    clockState = { position, at: Date.now(), playing: true }; send('clock', clockState);
  };
  demoTimer = setInterval(tick, 250); tick();
}

app.whenReady().then(() => {
  try { const old = JSON.parse(fs.readFileSync(file(), 'utf8')); if (!old.plain) { delete old.point; delete old.icons; } if (!(old.plain >= 2)) delete old.wide; settings = { ...DEFAULTS, ...old, plain: 2 }; } catch {} // 단어 강조는 이제 기본이 꺼짐
  ownLyrics = new OwnLyrics(path.join(app.getPath('userData'), 'lyrics'));
  // 조명 반응용: 컴퓨터에서 나는 소리 크기만 실시간으로 쓰고 저장하지 않는다
  session.defaultSession.setDisplayMediaRequestHandler((_r, cb) => {
    desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } })
      .then(s => cb({ video: s[0], audio: 'loopback' })).catch(() => cb({}));
  });
  win = new BrowserWindow({
    ...screen.getPrimaryDisplay().bounds, frame: false, transparent: true, resizable: false, movable: false, skipTaskbar: true,
    focusable: false, hasShadow: false, show: false, backgroundColor: '#00000000', title: 'LyricGlow',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', e => e.preventDefault());
  const lateError = (_e, level, m) => { const t = _e.message || m || '', l = _e.level || level; if (/Uncaught/.test(t) && (l === 'error' || l === 3)) LG.broke(t.slice(0, 200)); };
  win.webContents.on('console-message', lateError); win.webContents.on('render-process-gone', () => LG.broke('화면이 멈춤'));
  const open = () => win.loadFile(path.join(LG.ui(), 'index.html')).catch(e => log('화면 ' + e.message));
  LG.onReload(() => { open(); if (panel && !panel.isDestroyed()) panel.loadFile(path.join(LG.ui(), 'settings.html')); if (mini) mini.load(); });
  LG.set(settings.update); open();
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'ui', 'tray.png')));
  tray.on('click', openPanel);
  mini = createMini({
    url: () => path.join(LG.ui(), 'mini.html'), icon: path.join(__dirname, 'ui', 'tray.png'), preload: path.join(__dirname, 'preload.js'),
    spot: () => ({ side: settings.miniSide, at: settings.miniAt, display: settings.miniDisplay }),
    moved: p => { settings.miniSide = p.side; settings.miniAt = p.at; settings.miniDisplay = p.display; save(); pushSettings(); },
    closed: () => { settings.mini = false; save(); pushSettings(); buildMenu(); },
    quiet: () => away || visible && settings.mode === 'screen',
  });
  ipcMain.on('mini', (_e, what, v) => mini.on(what, v));
  ipcMain.handle('mini-now', () => ({ settings: publicSettings(), track, clock: clockState }));
  if (settings.mini) mini.show();
  ipcMain.on('exit-screen', () => setMode('overlay'));
  ipcMain.on('media', (_e, c) => mediaKey(c));
  ipcMain.on('action', (_e, a) => ({ words: toggleWords, clip: toggleVideo, screen: () => setMode('screen'), overlay: () => setMode('overlay'), wallpaper: () => setMode('wallpaper'), slower: () => nudge(-0.1), faster: () => nudge(0.1), lower: () => lift(-4), higher: () => lift(4), quit: () => app.quit(), settings: openPanel, tour: openTour, power: toggleVisible, scene: nextScene, art: nextArt, demo: startDemo, lyrics: chooseLyrics, video: chooseVideo, clips: openClips, pin: () => togglePin(!settings.songs[offsetKey()]) })[a]?.());
  ipcMain.on('set', (_e, k, v) => { if (isValid(k, v)) set(k, v); });
  ipcMain.handle('info', () => ({ settings: publicSettings(), displays: screen.getAllDisplays().map((d, i) => ({ id: d.id, label: `${i + 1}번 화면 (${d.size.width}×${d.size.height})`, primary: d.id === screen.getPrimaryDisplay().id })) }));
  ipcMain.handle('update', () => LG.info());
  ipcMain.on('update', () => { if (LG.info().status === 'login') setMode('overlay'); LG.check(); }); // 로그인 창이 가려지지 않게 화면을 비킨다
  setTimeout(() => { const u = LG.info().status; if (u === 'login') say('Sign in to update', '설정의 업데이트에서 지금 확인을 눌러 GitHub에 로그인해 주세요'); if (u === 'nogit') say('Git needed', '자동 업데이트에는 Git이 필요합니다'); }, 20000);
  ipcMain.on('ready', () => {
    if (LG.ready()) setTimeout(() => say('Updated', '새 버전으로 바뀌었어요'), 900);
    if (!away) win.showInactive(); applyMode();
    send('track', track); send('lyrics', lyrics ? lyrics.lines : null); if (clockState) send('clock', clockState); send('video', lastVideo);
    if (process.platform === 'win32') win.webContents.executeJavaScript('startBeat()', true).catch(e => log('소리 반응 ' + e.message));
    if (process.argv.includes('--demo')) startDemo(); else if (!settings.tour) openTour();
  });
  globalShortcut.register('CommandOrControl+Alt+L', () => setMode(settings.mode === 'screen' ? 'overlay' : 'screen'));
  globalShortcut.register('CommandOrControl+Alt+S', nextScene);
  globalShortcut.register('CommandOrControl+Alt+H', toggleVisible);
  globalShortcut.register('CommandOrControl+Alt+V', toggleVideo);
  globalShortcut.register('CommandOrControl+Alt+K', toggleWords);
  globalShortcut.register('CommandOrControl+Alt+M', toggleMini);
  globalShortcut.register('CommandOrControl+Alt+Right', () => nudge(0.1));
  globalShortcut.register('CommandOrControl+Alt+Left', () => nudge(-0.1));
  globalShortcut.register('CommandOrControl+Alt+PageUp', () => lift(4));
  globalShortcut.register('CommandOrControl+Alt+PageDown', () => lift(-4));
  screen.on('display-metrics-changed', () => { applyMode(); mini.settle(); });
  screen.on('display-removed', () => mini.settle());
  if (process.platform === 'win32') {
    const start = () => {
      const w = new Worker(path.join(__dirname, 'media-worker.js'));
      w.on('message', onMedia);
      w.on('error', e => { log('워커 ' + e.message); setTimeout(start, 5000); });
    };
    start();
  }
});
app.on('second-instance', () => { if (!visible) toggleVisible(); setMode('screen'); if (!settings.mini) toggleMini(); });
app.on('before-quit', () => { if (mini) mini.end(); });
app.on('window-all-closed', () => app.quit());
