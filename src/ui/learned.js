// 참고 영상에서 본 곡별 연출. 같은 곡을 틀면 그대로 재현한다. takes가 있으면 틀 때마다 번갈아 나온다.
// 제목은 소문자, 글자와 숫자만. 나머지 곡은 app.js의 chooseScene이 가사를 보고 고른다.
const LEARNED = {
  earrings: { artist: 'malcolmtodd', scene: 'pop', letter: 'rise', art: 'drift', pattern: 0, backdrop: false },
  selflove: { artist: 'metroboomin', scene: 'flow', art: 'glitch', pattern: 0, backdrop: false },
  onemorehour: { artist: 'tameimpala', scene: 'stars', art: 'drift', pattern: 0, backdrop: true },
  sunflower: { artist: 'postmalone', art: 'drift', pattern: 0, backdrop: true, light: ['#d070e0', '#5a35e8'] },
  ifeelitcoming: { artist: 'theweeknd', pattern: 0, backdrop: true, light: ['#ff8a3a', '#ff2a2a'], takes: [{ scene: 'stars', art: 'drift' }, { scene: 'tunnel', art: 'aura' }] },
  '20min': { artist: 'liluzivert', art: 'drift', pattern: 0, light: ['#f4f2ff', '#a9b4d8'], takes: [{ scene: 'chat', backdrop: true }, { scene: 'roller', backdrop: false }] },
  allgirlsarethesame: { artist: 'juicewrld', scene: 'chat', art: 'drift', pattern: 0, backdrop: true, light: ['#eceeff', '#6a5be8'] },
  ghosttown: { artist: 'kanyewest', scene: 'chat', art: 'drift', pattern: 0, backdrop: true, light: ['#eef0d8', '#5a55e0'], route: true },
  nolie: { artist: 'seanpaul', scene: 'chat', art: 'drift', pattern: 0, backdrop: false, cards: true, light: ['#b478ea', '#5a35c8'] },
};
