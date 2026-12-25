// 윈도우 미디어 컨트롤에서 지금 재생 중인 곡을 읽는다 (별도 스레드에서만 안전)
const { parentPort } = require('worker_threads');
// 업데이트로 받은 코드는 다른 폴더에 있어서, 프로그램에 함께 든 부품을 직접 가리킨다 (워커에서는 NODE_PATH가 통하지 않는다)
const part = process.env.LG_HOME ? require('module').createRequire(require('path').join(process.env.LG_HOME, 'package.json')) : require;
const { SMTCMonitor } = part('@coooookies/windows-smtc-monitor');
const { choose } = require('./source');
let last = '', thumbLen = -1, failed = false;
function poll() {
  try {
    const all = SMTCMonitor.getMediaSessions() || [];
    const cur = SMTCMonitor.getCurrentMediaSession();
    const playing = s => s && s.playback.playbackStatus === 4;
    const s = choose(all, cur, playing);
    failed = false;
    if (!s || !s.media.title) { last = ''; parentPort.postMessage({ none: true }); return; }
    const key = [s.sourceAppId, s.media.title, s.media.artist].join('\u0001');
    const len = s.media.thumbnail ? s.media.thumbnail.length : 0;
    const msg = {
      key, app: s.sourceAppId, title: s.media.title, album: s.media.albumTitle || '', artist: s.media.artist || s.media.albumArtist || '',
      position: s.timeline.position, duration: s.timeline.duration, playing: playing(s), lastUpdated: s.lastUpdatedTime,
    };
    if (key !== last || len !== thumbLen) { msg.thumb = len ? Buffer.from(s.media.thumbnail).toString('base64') : ''; last = key; thumbLen = len; }
    parentPort.postMessage(msg);
  } catch (e) {
    if (!failed) parentPort.postMessage({ error: String(e && e.message || e) });
    failed = true;
  }
}
setInterval(poll, 250); poll();
