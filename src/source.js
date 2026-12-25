// 지금 소리가 나는 곳이 음악 프로그램인지 가린다. 유튜브 영상이나 영화에는 가사를 띄우지 않기 위해서다
// 이름만으로 음악 프로그램이라고 알 수 있는 것 (cinhimbn: 크롬이나 엣지에 설치한 유튜브 뮤직)
const APPS = /spotify|music|itunes|melon|genie|soundcloud|tidal|deezer|qobuz|foobar|winamp|aimp|cider|ytmdesktop|cinhimbn|pandora|napster|kkbox|joox|anghami|audiomack|plexamp|roon|bandcamp|mediamonkey|clementine|strawberry|dopamine|harmonoid|feishin|nuclear|saavn|gaana|(^|[^a-z])(flo|vibe|bugs|awa)([^a-z]|$)/i;
// 영상을 보는 곳. 윈도우 미디어 플레이어(ZuneMusic)는 영상도 틀어서 이름만 믿지 않는다
const WATCH = /youtube|netflix|disney|tving|wavve|watcha|coupang|laftel|twitch|chzzk|soop|afreeca|primevideo|zunevideo|vlc|potplayer|kmplayer|gom|mpc-|mpv|plex(?!amp)|kodi|stremio/i;
const BROWSER = /chrome|msedge|edge|firefox|308046b0af4a39cb|whale|brave|opera|vivaldi|(^|[^a-z])(arc|zen|comet)([^a-z]|$)|chromium|thorium|librewolf|waterfox|duckduckgo|iexplore|browser/i;
const ytMusic = /youtube[-_. ]?music|music\.youtube|cinhimbn/i;
const isApp = m => { const a = m.app || ''; return ytMusic.test(a) || !/zune/i.test(a) && !WATCH.test(a) && APPS.test(a); };
// 브라우저에서는 사이트 주소를 알 수 없다. 음악 사이트만 앨범 이름이나 정사각형 표지를 알려 준다 (유튜브 영상은 가로로 긴 그림)
const isDomain = s => /^[\w-]+(\.[\w-]+)+$/.test((s || '').trim());
const isMusic = (m, size) => {
  if (isApp(m)) return true; if (!m.artist || isDomain(m.artist)) return false;
  if (m.album) return true; const a = m.app || '';
  if (!BROWSER.test(a) && !WATCH.test(a)) return true; // 처음 보는 프로그램도 가수 이름을 알려 주면 음악으로 본다
  return BROWSER.test(a) && !!(size && size.width > 0 && Math.abs(size.width / size.height - 1) < .03);
};
// 여러 곳에서 소리가 나면 음악 프로그램을 먼저 고른다
function choose(all, cur, playing) {
  const app = s => isApp({ app: s.sourceAppId }), album = s => !!s.media.albumTitle, on = all.filter(playing);
  return on.find(app) || on.find(album) || (playing(cur) ? cur : on[0]) || all.find(app) || cur || all[0];
}
module.exports = { isApp, isMusic, choose };
