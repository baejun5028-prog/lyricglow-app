// 동영상\LyricGlow 폴더에 넣어 둔 사진과 짤 찾기: 파일 이름이 곡 제목이나 대표 인물 이름으로 시작하면 쓴다
const fs = require('fs'), path = require('path');
const { flat, personOf } = require('./videos');
const EXT = /\.(jpe?g|png|webp|gif|bmp|avif)$/i;
const KO = {};
function photosFor(t, dir) {
  const who = personOf(t), names = [t.title.replace(/\s*[([].*$/, ''), who && who.name, who && KO[who.name]].map(flat).filter(k => k.length > 1);
  if (!names.length) return [];
  let all; try { all = fs.readdirSync(dir).filter(n => EXT.test(n)); } catch { return []; }
  // "Outside"가 "Outsider"까지 잡지 않게, 이름 뒤에는 숫자만 더 올 수 있다
  const fits = n => { const f = flat(n.replace(EXT, '')); return names.some(k => f.startsWith(k) && /^\d*$/.test(f.slice(k.length))); };
  return all.filter(fits).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).slice(0, 40).map(n => path.join(dir, n));
}
module.exports = { photosFor };
