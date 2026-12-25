// 곡별 꾸미기: 이 곡에 고정한 값만 전체 설정 위에 덮는다
const LOOK = ['bg', 'art', 'reel', 'two', 'thick', 'spread', 'custom', 'c1', 'c2', 'size', 'card'];
const effective = (settings, key) => ({ ...settings, ...(key && settings.songs[key] ? settings.songs[key].look : null) });
// 자동으로 골라진 모습(now)까지 그대로 얼려서 다음에도 똑같이 나오게 한다
function pin(settings, key, now = {}) {
  const look = Object.fromEntries(LOOK.map(k => [k, settings[k]]));
  for (const k of ['art', 'bg']) if (typeof now[k] === 'string') look[k] = now[k];
  settings.songs[key] = { look, scene: settings.scenes[key] || '' };
  if (typeof now.scene === 'string' && now.scene) settings.scenes[key] = now.scene;
}
function unpin(settings, key) {
  const old = settings.songs[key]; if (!old) return;
  delete settings.songs[key];
  if (old.scene) settings.scenes[key] = old.scene; else delete settings.scenes[key];
}
// 고정한 곡에서 바꾼 꾸미기는 그 곡에만 남는다
function put(settings, key, k, v) {
  if (key && settings.songs[key] && LOOK.includes(k)) settings.songs[key].look[k] = v; else settings[k] = v;
}
module.exports = { LOOK, effective, pin, unpin, put };
